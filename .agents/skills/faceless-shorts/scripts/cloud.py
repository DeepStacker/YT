"""Spot GPU workers on Google Cloud, one job at a time (wraps the gcloud CLI; Python stdlib).

  scripts/py scripts/cloud.py price  [--gpu l4|a100] [--region R] [--ondemand]   ₹/hour now (Cloud Billing catalog)
  scripts/py scripts/cloud.py start  NAME [--gpu l4|a100] [--region R] [--hours 3] [--disk 200] [--machine TYPE]
                                     [--data NAME[:GB]] [--ondemand] [--keep [--disk-type pd-standard]]
  scripts/py scripts/cloud.py run    NAME [--bg] -- COMMAND...        run on the worker (--bg: detached, log in ~/job.log)
  scripts/py scripts/cloud.py log    NAME [--lines 40]                tail a --bg job's log
  scripts/py scripts/cloud.py push   NAME LOCAL [REMOTE]              copy files to the worker (scp)
  scripts/py scripts/cloud.py fetch  NAME REMOTE LOCAL                copy results back to the Mac (scp)
  scripts/py scripts/cloud.py stop   NAME                             delete the worker and its boot disk (a --keep worker: stop it)
  scripts/py scripts/cloud.py resume NAME                             start a stopped --keep worker again
  scripts/py scripts/cloud.py delete NAME                             delete any worker, --keep ones included
  scripts/py scripts/cloud.py status                                  workers and disks that exist now, and the spend
  scripts/py scripts/cloud.py cleanup [--all]                         delete every worker and leftover boot disk (--all: data disks too)
  scripts/py scripts/cloud.py render VIDEO [--qs Q] [--env K=V] [--ondemand] [--reuse]   render one of our videos on an L4
  scripts/py scripts/cloud.py drop-disk NAME                          delete a data disk made by start --data

--region takes a comma list (spot GPUs run out by zone and region; the first with capacity wins). start --data
NAME[:GB] attaches a persistent disk at /data that survives preemption (model weights, venvs, finished clips);
it bills by the hour until drop-disk, so delete it when the job is done.
--ondemand: a standard (non-spot) VM, about 1.5x the price, never preempted; use it when spot capacity is gone (only
the L4 has on-demand quota). --keep: a worker for a model we adopted, which STOPS instead of being deleted (on
preemption and at --hours), so the next job skips the install and the download; idle cost is its boot disk only
(status prints it per month). Disk speed scales with size (pd-standard reads 0.12 MiB/s per GiB, pd-balanced 0.28
per GiB + 140): a small pd-standard disk is cheap but slow to load big weights from (docs/architecture.md).

Safety is built in, not optional: every worker is a Spot VM (preemptible price) that Google deletes after --hours
(at most 3: --max-run-duration with --instance-termination-action=DELETE), its boot disk is deleted with it, it gets
only the SSH key the skill keeps in ~/.faceless-shorts/cloud_ssh (project-wide keys are blocked) and opens no ports
(the default network admits SSH only; nothing on the worker listens elsewhere). Only the project in PROJECT is
touched; the Google account's other projects belong to another business. Large results can go to the private bucket
(the worker has storage read/write scope): `gsutil cp out.mp4 gs://peelthestack-studio-masters/...`.
Spend: start and stop are logged to ~/.faceless-shorts/cloud-log.csv with the hourly price, and `status` sums it
(a worker Google deleted at its deadline counts the full --hours).
GPU quota (2026-11-24): one GPU in all regions; spot L4 x3 in us-central1, spot A100 80GB x1 in us-central1 and
asia-southeast1. Run models whose licence excludes the US (MiniMax H3) only with --region asia-southeast1.
"""
import argparse, csv, json, os, re, shlex, subprocess, sys, time, urllib.error, urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

PROJECT = 'peelthestack-studio'
LABEL = 'pts-worker'                       # every worker carries labels role=pts-worker
DATA = 'pts-data'                          # data disks (model weights that must survive a spot preemption)
IMAGE = ('deeplearning-platform-release', 'common-cu129-ubuntu-2204-nvidia-580')   # CUDA 12.9 + driver baked in
GPUS = {   # profile: default machine, GPU SKU name in the price catalog, zones per region with spot capacity
    'l4':   {'machine': 'g2-standard-8',  'family': 'G2', 'sku': 'Nvidia L4 GPU',
             'zones': {'us-central1': 'abc', 'asia-south1': 'abc', 'asia-southeast1': 'abc'}},
    'a100': {'machine': 'a2-ultragpu-1g', 'family': 'A2', 'sku': 'Nvidia Tesla A100 80GB GPU',
             'zones': {'us-central1': 'ac', 'asia-southeast1': 'c'}},
}
MAX_HOURS = 3
HOME = Path(os.environ.get('FACELESS_HOME', Path.home() / '.faceless-shorts'))
KEY = HOME / 'cloud_ssh'
LOG = HOME / 'cloud-log.csv'
PRICES = HOME / 'cloud-prices-v2.json'


def gcloud(*args, capture=True, check=True):
    cmd = ['gcloud', *args, f'--project={PROJECT}', '--quiet']
    r = subprocess.run(cmd, capture_output=capture, text=True)
    if check and r.returncode:
        sys.exit(f"gcloud {' '.join(args[:3])} failed:\n{(r.stderr or '').strip()[-1500:]}")
    return r.stdout if capture else ''


def gjson(*args):
    return json.loads(gcloud(*args, '--format=json') or '[]')


# ---------- prices (Cloud Billing catalog, cached for a week) ----------
def catalog():
    if PRICES.exists() and time.time() - PRICES.stat().st_mtime < 7 * 86400:
        return json.loads(PRICES.read_text())
    tok = subprocess.check_output(['gcloud', 'auth', 'print-access-token'], text=True).strip()
    url = 'https://cloudbilling.googleapis.com/v1/services/6F81-5844-456A/skus?currencyCode=INR&pageSize=5000'
    keep, page = [], ''
    delay = 5
    while True:
        req = urllib.request.Request(url + (f'&pageToken={page}' if page else ''),
                                     headers={'Authorization': f'Bearer {tok}', 'x-goog-user-project': PROJECT})
        try: d = json.load(urllib.request.urlopen(req, timeout=120))
        except urllib.error.HTTPError as e:   # the catalog API rate-limits (429): back off and retry
            if e.code != 429 or delay > 320: raise
            time.sleep(delay); delay *= 2; continue
        for s in d.get('skus', []):
            desc = s['description']
            if re.search(r'^(Spot Preemptible )?(G2|A2) Instance (Core|Ram) running|^Nvidia (L4|Tesla A100 80GB) GPU (attached to Spot|running)'
                         r'|^(Balanced|Storage) PD Capacity|^SSD backed Local Storage', desc):
                u = s['pricingInfo'][0]['pricingExpression']['tieredRates'][-1]['unitPrice']
                keep.append({'d': desc, 'r': s.get('serviceRegions', []), 'inr': int(u.get('units', 0)) + u.get('nanos', 0) / 1e9})
        page = d.get('nextPageToken')
        if not page: break
    PRICES.parent.mkdir(parents=True, exist_ok=True); PRICES.write_text(json.dumps(keep))
    return keep


def unit(skus, region, pattern):
    hits = [s['inr'] for s in skus if region in s['r'] and re.search(pattern, s['d'])]
    if not hits: sys.exit(f'no catalog price for {pattern!r} in {region}')
    return hits[0]


DISK_SKU = {'pd-balanced': r'^Balanced PD Capacity', 'pd-standard': r'^Storage PD Capacity'}


def disk_month(region, gb, kind='pd-balanced'):
    """₹ per month of a persistent disk."""
    return gb * unit(catalog(), region, DISK_SKU[kind])


def hourly(gpu, region, machine, disk_gb, ondemand=False, disk_type='pd-balanced'):
    """₹ per hour of a running worker: GPU + vCPUs + RAM + its boot disk (+ the local SSD an A2 Ultra carries)."""
    skus, p = catalog(), GPUS[gpu]
    zone = f"{region}-{p['zones'][region][0]}"
    mt = gjson('compute', 'machine-types', 'describe', machine, f'--zone={zone}')
    cpus, ram = mt['guestCpus'], mt['memoryMb'] / 1024
    spot = '' if ondemand else 'Spot Preemptible '
    parts = {'gpu': unit(skus, region, '^' + p['sku'] + (' running' if ondemand else ' attached to Spot')),
             'cpu': cpus * unit(skus, region, f"^{spot}{p['family']} Instance Core running"),
             'ram': ram * unit(skus, region, f"^{spot}{p['family']} Instance Ram running"),
             'disk': disk_month(region, disk_gb, disk_type) / 730}
    if machine.startswith('a2-ultragpu'):   # 375 GB local SSD per GPU comes with the machine and is billed
        parts['local-ssd'] = 375 * int(machine.split('-')[-1][0]) * unit(skus, region, '^SSD backed Local Storage' + ('' if ondemand else ' attached to Spot')) / 730
    return sum(parts.values()), parts, f'{cpus} vCPU, {ram:.0f} GB RAM'


# ---------- spend log ----------
def log_row(when=None, **row):
    new = not LOG.exists()
    with LOG.open('a', newline='') as f:
        w = csv.DictWriter(f, ['time', 'event', 'name', 'zone', 'machine', 'inr_per_h', 'max_hours'])
        if new: w.writeheader()
        w.writerow({'time': (when or datetime.now(timezone.utc)).isoformat(timespec='seconds'), **row})


def reconcile(alive):
    """A worker Google removed (spot preemption, or its deadline) has no stop row: take the end time from the
    project's operation log so the spend counts what really ran."""
    if not LOG.exists(): return
    rows = list(csv.DictReader(LOG.open()))
    for r in rows:
        if r['event'] != 'start' or r['name'] in alive: continue
        if any(x['event'] in ('stop', 'start') and x['name'] == r['name'] and x['time'] > r['time'] for x in rows if x is not r) \
           and any(x['event'] == 'stop' and x['name'] == r['name'] and x['time'] >= r['time'] for x in rows): continue
        ops = gjson('compute', 'operations', 'list', f"--filter=targetLink~instances/{r['name']}$ AND insertTime>={r['time']}")
        ends = sorted(o['insertTime'] for o in ops if not o['operationType'].endswith('insert'))
        if ends:
            log_row(when=datetime.fromisoformat(ends[0]).astimezone(timezone.utc), event='stop', name=r['name'], zone=r['zone'],
                    machine='ended by Google: ' + next(o['operationType'] for o in ops if o['insertTime'] == ends[0]), inr_per_h='', max_hours='')


def spend():
    """₹ spent per worker from the log: stop - start, or the full max_hours when Google deleted it at the deadline."""
    if not LOG.exists(): return {}
    runs, now = {}, datetime.now(timezone.utc)
    for r in csv.DictReader(LOG.open()):
        t = datetime.fromisoformat(r['time'])
        if r['event'] == 'start':
            runs[(r['name'], r['time'])] = {'name': r['name'], 'start': t, 'end': None, 'rate': float(r['inr_per_h']), 'max': float(r['max_hours'])}
        else:
            for k in sorted((k for k in runs if k[0] == r['name'] and runs[k]['end'] is None), key=lambda k: k[1])[-1:]:
                runs[k]['end'] = t
    out = {}
    for run in runs.values():
        end = run['end'] or min(now, run['start'] + timedelta(hours=run['max']))
        out[(run['name'], run['start'].isoformat())] = ((end - run['start']).total_seconds() / 3600, run['rate'])
    return out


# ---------- workers ----------
def find(name):
    for i in gjson('compute', 'instances', 'list', f'--filter=name={name} AND labels.role={LABEL}'):
        return i['name'], i['zone'].rsplit('/', 1)[-1]
    sys.exit(f'no worker named {name} (cloud.py status lists them)')


def ssh_key():
    if not KEY.exists():
        KEY.parent.mkdir(parents=True, exist_ok=True)
        subprocess.run(['ssh-keygen', '-t', 'ed25519', '-N', '', '-q', '-C', 'pts-worker', '-f', str(KEY)], check=True)
    return KEY.with_suffix('.pub').read_text().strip()


def ssh_args(zone):
    return [f'--zone={zone}', f'--ssh-key-file={KEY}', '--strict-host-key-checking=no']


def start(a):
    """--region takes a comma list (e.g. us-central1,asia-south1): spot GPUs run out by zone and region, so the
    first region with capacity wins. Exits if none has any."""
    for region in a.region.split(','):
        if start_in(argparse.Namespace(**{**vars(a), 'region': region.strip()})): return
    sys.exit(f"no worker started: no {'on-demand' if getattr(a, 'ondemand', False) else 'spot'} capacity in {a.region}")


def start_in(a):
    p = GPUS[a.gpu]
    if a.region not in p['zones']: sys.exit(f"{a.gpu} workers run in {', '.join(p['zones'])}")
    hours = min(a.hours, MAX_HOURS)
    machine = a.machine or p['machine']
    ondemand, keep = getattr(a, 'ondemand', False), getattr(a, 'keep', False)
    dtype = getattr(a, 'disk_type', None) or ('pd-standard' if keep else 'pd-balanced')
    rate, parts, spec = hourly(a.gpu, a.region, machine, a.disk, ondemand, dtype)
    print(f"{machine} ({spec}) {'on-demand' if ondemand else 'spot'} in {a.region}: ₹{rate:.0f}/h "
          f"({', '.join(f'{k} ₹{v:.1f}' for k, v in parts.items())}); at most {hours} h = ₹{rate * hours:.0f}")
    user = os.environ.get('USER', 'worker')
    data = getattr(a, 'data', None); dname, dsize = (data.split(':') + ['200'])[:2] if data else (None, 0)
    have = {d['name']: d['zone'].rsplit('/', 1)[-1] for d in gjson('compute', 'disks', 'list', f'--filter=labels.role={DATA}')} if data else {}
    for z in p['zones'][a.region]:     # spot capacity varies by zone: try each
        zone = f'{a.region}-{z}'
        attach = []
        if data:   # a data disk is zonal: the worker must start in the disk's zone
            if dname in have and have[dname] != zone: continue
            if dname not in have:
                gcloud('compute', 'disks', 'create', dname, f'--zone={zone}', f'--size={dsize}GB', '--type=pd-balanced', f'--labels=role={DATA}')
                drate = int(dsize) * unit(catalog(), a.region, r'^Balanced PD Capacity') / 730
                log_row(event='start', name='disk:' + dname, zone=zone, machine=f'{dsize} GB data disk', inr_per_h=f'{drate:.2f}', max_hours=720)
                print(f'created data disk {dname} ({dsize} GB, ₹{drate:.1f}/h until cloud.py drop-disk {dname})'); have[dname] = zone
            attach = [f'--disk=name={dname},device-name=data,mode=rw,auto-delete=no']
        r = subprocess.run(['gcloud', 'compute', 'instances', 'create', a.name, f'--project={PROJECT}', f'--zone={zone}', *attach,
            f'--machine-type={machine}', f"--provisioning-model={'STANDARD' if ondemand else 'SPOT'}",
            f"--instance-termination-action={'STOP' if keep else 'DELETE'}",
            f'--max-run-duration={hours * 3600:.0f}s', '--maintenance-policy=TERMINATE',
            f'--image-project={IMAGE[0]}', f'--image-family={IMAGE[1]}',
            f'--boot-disk-size={a.disk}GB', f'--boot-disk-type={dtype}', '--boot-disk-auto-delete',
            f"--labels=role={LABEL}{',keep=yes' if keep else ''}", '--scopes=storage-rw',
            f'--metadata=block-project-ssh-keys=true,ssh-keys={user}:{ssh_key()}', '--quiet'],
            capture_output=True, text=True)
        if r.returncode == 0:
            log_row(event='start', name=a.name, zone=zone, machine=machine + (' on-demand' if ondemand else ''), inr_per_h=f'{rate:.2f}', max_hours=hours)
            print(f"started {a.name} in {zone}; Google {'stops' if keep else 'deletes'} it by itself after {hours} h")
            if wait_ssh(a.name, zone, data): return True
            continue
        err = r.stderr.strip().splitlines()
        print(f'{zone}: {err[-1] if err else "failed"}')
        if not re.search(r'ZONE_RESOURCE_POOL_EXHAUSTED|STOCKOUT|enough resources|unavailable', r.stderr):
            sys.exit('no worker started: ' + (err[-1] if err else 'gcloud failed'))
    return False


def wait_ssh(name, zone, data=None):
    """Wait until the worker answers SSH; False if it was preempted first. Prints the boot time (setup overhead)."""
    t0 = time.time()
    for _ in range(30):   # wait for SSH (a spot VM can be preempted before it answers)
        if not gjson('compute', 'instances', 'list', f'--filter=name={name} AND status=RUNNING'):
            print(f'{name} was preempted before it answered; trying elsewhere'); return False
        if subprocess.run(['gcloud', 'compute', 'ssh', name, f'--project={PROJECT}', *ssh_args(zone), '--command=true', '--quiet'],
                          capture_output=True).returncode == 0:
            print(f'ssh ready ({time.time() - t0:.0f} s after create)')
            if data:   # format on first use, then mount at /data (survives the worker)
                remote(name, 'sudo mkdir -p /data && (sudo blkid /dev/disk/by-id/google-data >/dev/null || sudo mkfs.ext4 -q -F /dev/disk/by-id/google-data) '
                               '&& sudo mount /dev/disk/by-id/google-data /data && sudo chown $USER /data && df -h /data | tail -1')
            return True
        time.sleep(10)
    print('worker started but SSH is not answering yet; try cloud.py run in a minute'); return True


def remote(name, cmd, bg=False):
    n, zone = find(name)
    if bg: cmd = f"nohup bash -lc {shlex.quote(cmd)} > ~/job.log 2>&1 & echo started; echo $! > ~/job.pid"
    return subprocess.run(['gcloud', 'compute', 'ssh', n, f'--project={PROJECT}', *ssh_args(zone), f'--command={cmd}', '--quiet']).returncode


def scp(name, src, dst, up):
    n, zone = find(name)
    a, b = (src, f'{n}:{dst}') if up else (f'{n}:{src}', dst)
    return subprocess.run(['gcloud', 'compute', 'scp', '--recurse', f'--project={PROJECT}', *ssh_args(zone), a, b, '--quiet']).returncode


def is_keep(name):
    i = gjson('compute', 'instances', 'list', f'--filter=name={name} AND labels.role={LABEL}')
    return bool(i) and (i[0].get('labels') or {}).get('keep') == 'yes'


def stop(name, delete=False):
    """Delete a worker and its boot disk (data disks stay). A --keep worker is stopped instead, unless delete."""
    n, zone = find(name)
    if is_keep(n) and not delete:
        gcloud('compute', 'instances', 'stop', n, f'--zone={zone}', capture=False)
        log_row(event='stop', name=n, zone=zone, machine='stopped (disk kept)', inr_per_h='', max_hours='')
        print(f'stopped {n}; its disk stays (cloud.py resume {n}; status shows the monthly cost)'); return
    gcloud('compute', 'instances', 'delete', n, f'--zone={zone}', '--delete-disks=boot', capture=False)
    log_row(event='stop', name=n, zone=zone, machine='', inr_per_h='', max_hours='')
    print(f'deleted {n} and its boot disk')


def resume(name):
    n, zone = find(name)
    i = gjson('compute', 'instances', 'describe', n, f'--zone={zone}')
    region, machine = zone.rsplit('-', 1)[0], i['machineType'].rsplit('/', 1)[-1]
    gpu = next(g for g, p in GPUS.items() if p['machine'].split('-')[0] == machine.split('-')[0])
    disk = sum(int(d.get('diskSizeGb', 0)) for d in i['disks'] if d.get('boot'))
    dtype = 'pd-standard' if any('pd-standard' in (d.get('type') or '') for d in gjson('compute', 'disks', 'list', f'--filter=name={n}')) else 'pd-balanced'
    rate = hourly(gpu, region, machine, disk, i['scheduling'].get('provisioningModel') == 'STANDARD', dtype)[0]
    hours = int(i['scheduling'].get('maxRunDuration', {}).get('seconds', MAX_HOURS * 3600)) / 3600
    r = subprocess.run(['gcloud', 'compute', 'instances', 'start', n, f'--zone={zone}', f'--project={PROJECT}', '--quiet'], capture_output=True, text=True)
    if r.returncode: sys.exit(f"resume failed (spot capacity?): {r.stderr.strip().splitlines()[-1] if r.stderr.strip() else ''}")
    log_row(event='start', name=n, zone=zone, machine=machine + ' resumed', inr_per_h=f'{rate:.2f}', max_hours=hours)
    wait_ssh(n, zone, None)


def drop_disk(name):
    d = gjson('compute', 'disks', 'list', f'--filter=name={name} AND labels.role={DATA}')
    if not d: sys.exit(f'no data disk named {name}')
    gcloud('compute', 'disks', 'delete', name, f"--zone={d[0]['zone'].rsplit('/', 1)[-1]}", capture=False)
    log_row(event='stop', name='disk:' + name, zone='', machine='', inr_per_h='', max_hours='')
    print(f'deleted data disk {name}')


def status(clean=False, all_disks=False):
    vms = gjson('compute', 'instances', 'list')
    disks = gjson('compute', 'disks', 'list')
    workers = {n for n, _ in spend()} | {i['name'] for i in vms if (i.get('labels') or {}).get('role') == LABEL}
    for i in vms:
        lab = i.get('labels') or {}; mine, keep = lab.get('role') == LABEL, lab.get('keep') == 'yes'
        print(f"VM   {i['name']:<24} {i['zone'].rsplit('/', 1)[-1]:<18} {i['status']:<11} "
              f"{('kept worker' if keep else 'worker') if mine else 'NOT a worker: left alone'}")
        if keep:
            region = i['zone'].rsplit('/', 1)[-1].rsplit('-', 1)[0]
            month = sum(disk_month(region, int(d['sizeGb']), d['type'].rsplit('/', 1)[-1]) for d in disks if d['name'] == i['name'])
            print(f"     {'stopped: ' if i['status'] == 'TERMINATED' else ''}its disk costs ₹{month:.0f}/month while kept")
        if clean and mine and keep and not all_disks:
            if i['status'] == 'RUNNING': stop(i['name'])
            continue
        if clean and mine:
            gcloud('compute', 'instances', 'delete', i['name'], f"--zone={i['zone'].rsplit('/', 1)[-1]}", '--delete-disks=boot', capture=False)
            log_row(event='stop', name=i['name'], zone='', machine='', inr_per_h='', max_hours='')
    for d in disks:
        loose = not d.get('users')
        print(f"DISK {d['name']:<24} {d['zone'].rsplit('/', 1)[-1]:<18} {d['sizeGb']} GB {'unattached' if loose else 'in use'}")
        if (d.get('labels') or {}).get('role') == DATA:
            print(f"     data disk: kept until `cloud.py drop-disk {d['name']}` (or cleanup --all)")
            if clean and all_disks and loose: drop_disk(d['name'])
        elif clean and loose and d['name'] in workers:   # a boot disk is named after its worker
            gcloud('compute', 'disks', 'delete', d['name'], f"--zone={d['zone'].rsplit('/', 1)[-1]}", capture=False)
    if not vms and not disks: print('nothing running, no disks')
    reconcile({i['name'] for i in vms if i['status'] != 'TERMINATED'} | {'disk:' + d['name'] for d in disks})
    total = 0
    for (n, t), (h, rate) in sorted(spend().items(), key=lambda kv: kv[0][1]):
        total += h * rate
        print(f'  spend {t[:16]} {n:<20} {h * 60:5.0f} min x ₹{rate:.0f}/h = ₹{h * rate:.0f}')
    if total: print(f'  total logged spend ₹{total:.0f} (estimate: runtime x catalog price; kept disks not included)')


# ---------- render one of our videos on a spot L4 ----------
# Installs what capture.mjs needs (once per worker) and picks the Chrome flags that put WebGL on the NVIDIA GPU:
# a headless Linux server has no display, so Chrome must reach the GPU through ANGLE over Vulkan or EGL. The probe
# prints the WebGL renderer; without an NVIDIA one the render still works on SwiftShader (CPU), only slower.
WORKER_SETUP = r"""set -e
export DEBIAN_FRONTEND=noninteractive
if ! command -v google-chrome >/dev/null || ! command -v ffmpeg >/dev/null; then
  curl -fsSLo /tmp/chrome.deb https://dl.google.com/linux/direct/google-chrome-stable_current_amd64.deb
  sudo apt-get -o DPkg::Lock::Timeout=600 update -qq
  sudo apt-get -o DPkg::Lock::Timeout=600 install -y -qq /tmp/chrome.deb ffmpeg libvulkan1 >/dev/null
fi
if ! node -v 2>/dev/null | grep -q '^v2[2-9]'; then
  f=$(curl -fsSL https://nodejs.org/dist/latest-v22.x/SHASUMS256.txt | grep -o 'node-v22[^ ]*-linux-x64.tar.xz' | head -1)
  curl -fsSL "https://nodejs.org/dist/latest-v22.x/$f" | sudo tar -xJ -C /usr/local --strip-components=1
fi
echo "node $(node -v), $(google-chrome --version), $(ffmpeg -version | head -1 | cut -d' ' -f1-3)"
cat > ~/probe.html <<'H'
<html><body><script>const g=document.createElement('canvas').getContext('webgl2'),e=g&&g.getExtension('WEBGL_debug_renderer_info');document.body.textContent='RENDERER='+(g?g.getParameter(e?e.UNMASKED_RENDERER_WEBGL:g.RENDERER):'none');</script></body></html>
H
for flags in "--use-angle=vulkan --enable-features=Vulkan,DefaultANGLEVulkan,VulkanFromANGLE" "--use-gl=angle --use-angle=gl-egl" "--use-gl=egl"; do
  r=$(timeout 60 google-chrome --headless=new --ignore-gpu-blocklist $flags --dump-dom "file://$HOME/probe.html" 2>/dev/null | grep -o 'RENDERER=[^<]*' || true)
  echo "probe [$flags]: $r"
  if echo "$r" | grep -qi nvidia; then printf '#!/bin/sh\nexec /usr/bin/google-chrome %s "$@"\n' "$flags" > ~/chrome-gpu; chmod +x ~/chrome-gpu; echo "WEBGL ON GPU: $r"; exit 0; fi
done
printf '#!/bin/sh\nexec /usr/bin/google-chrome "$@"\n' > ~/chrome-gpu; chmod +x ~/chrome-gpu; echo "WEBGL ON CPU (SwiftShader): no NVIDIA renderer found"
"""


def models_used(*folders):
    """Library models a video can ask for: every model whose folder name appears in the video's or engine's code."""
    if not (HOME / 'models').is_dir(): return []
    text = ''.join(f.read_text(errors='ignore') for d in folders for f in d.rglob('*') if f.suffix in ('.js', '.json') and 'voice-cache' not in f.parts)
    return sorted(m.name for m in (HOME / 'models').iterdir() if m.is_dir() and re.search(rf"['\"/]{re.escape(m.name)}['\"/]", text))


def render(a):
    import tarfile, tempfile
    v = Path(a.video).resolve(); skill = Path(__file__).resolve().parent.parent
    style = json.loads((v / 'script.json').read_text()).get('style')
    if not style: sys.exit('script.json has no "style": cloud renders need the shared engine')
    models = models_used(v, skill / 'styles' / style / 'example')
    skip = lambda t: None if re.search(r'(voice-cache|__pycache__|\.DS_Store)', t.name) else t
    tmp = Path(tempfile.mkdtemp()); job = tmp / 'job.tgz'
    with tarfile.open(job, 'w:gz') as t:
        for rel in ('tools', 'shared', f'styles/{style}/example'): t.add(skill / rel, f'w/skill/{rel}', filter=skip)
        for rel in ('script.json', 'src', 'data'):
            if (v / rel).exists(): t.add(v / rel, f'w/video/{v.name}/{rel}', filter=skip)
        for m in models: t.add(HOME / 'models' / m, f'w/models/{m}', filter=skip)
    print(f'job {job.stat().st_size / 1e6:.0f} MB ({style} engine, models: {", ".join(models) or "none"})')
    clock = {}; t0 = time.time()
    if gjson('compute', 'instances', 'list', f'--filter=name={a.worker} AND labels.role={LABEL}'):
        print(f'reusing worker {a.worker} (left by --keep)')
    else: start(argparse.Namespace(name=a.worker, gpu='l4', region=a.region, hours=a.hours, disk=60, machine=a.machine, ondemand=a.ondemand))
    clock['start'] = time.time() - t0
    try:
        t = time.time()
        if scp(a.worker, str(job), '~/job.tgz', True): sys.exit('upload failed')
        (tmp / 'setup.sh').write_text(WORKER_SETUP)
        if scp(a.worker, str(tmp / 'setup.sh'), '~/setup.sh', True) or remote(a.worker, 'bash ~/setup.sh'): sys.exit('worker setup failed')
        clock['upload+setup'] = time.time() - t; t = time.time()
        env = ' '.join(shlex.quote(e) for e in (a.env or []) + ([f'QS={a.qs}'] if a.qs else []))
        cmd = (f'rm -rf ~/w && tar -xzf ~/job.tgz -C ~ && cd ~/w/video/{v.name} && '
               f'FACELESS_HOME=~/w CHROME=~/chrome-gpu {env} node ~/w/skill/tools/capture.mjs video renders/video.mp4')
        if remote(a.worker, cmd): sys.exit('render failed on the worker')
        clock['render'] = time.time() - t; t = time.time()
        out = Path(a.out).resolve() if a.out else v / 'renders' / 'video.mp4'; out.parent.mkdir(parents=True, exist_ok=True)
        if scp(a.worker, f'~/w/video/{v.name}/renders/video.mp4', str(out), False): sys.exit('download failed')
        clock['fetch'] = time.time() - t
        print(f'{out}  ' + ', '.join(f'{k} {s:.0f} s' for k, s in clock.items()))
    finally:
        if not a.reuse: stop(a.worker)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest='cmd', required=True)
    for c in ('price', 'start'):
        s = sub.add_parser(c)
        if c == 'start': s.add_argument('name')
        s.add_argument('--gpu', choices=GPUS, default='l4'); s.add_argument('--region', default='us-central1', help='one region, or a comma list tried in order')
        s.add_argument('--hours', type=float, default=MAX_HOURS); s.add_argument('--disk', type=int, default=200)
        s.add_argument('--machine')
        s.add_argument('--ondemand', action='store_true', help='standard VM instead of spot (L4 only: no on-demand A100 quota)')
        s.add_argument('--disk-type', choices=list(DISK_SKU))
        if c == 'start':
            s.add_argument('--data', help='NAME[:GB] persistent data disk at /data (kept after the worker; drop-disk deletes it)')
            s.add_argument('--keep', action='store_true', help='stop instead of delete (adopted models: idle cost is the disk only)')
    s = sub.add_parser('run'); s.add_argument('name'); s.add_argument('--bg', action='store_true'); s.add_argument('command', nargs=argparse.REMAINDER)
    s = sub.add_parser('log'); s.add_argument('name'); s.add_argument('--lines', type=int, default=40)
    s = sub.add_parser('push'); s.add_argument('name'); s.add_argument('local'); s.add_argument('remote', nargs='?', default='~/')
    s = sub.add_parser('fetch'); s.add_argument('name'); s.add_argument('remote'); s.add_argument('local')
    for c in ('stop', 'resume', 'delete'): s = sub.add_parser(c); s.add_argument('name')
    sub.add_parser('status'); s = sub.add_parser('cleanup'); s.add_argument('--all', action='store_true', help='data disks too')
    s = sub.add_parser('drop-disk'); s.add_argument('name')
    s = sub.add_parser('render'); s.add_argument('video'); s.add_argument('--qs', help="capture.mjs QS, e.g. '&res=1.5&shadow=4096'")
    s.add_argument('--env', action='append', help='KEY=VALUE for capture.mjs, e.g. MASTER=1 or JOBS=6 (repeatable)')
    s.add_argument('--out', help='where the MP4 lands (default <video>/renders/video.mp4, as a local render)')
    s.add_argument('--worker', default='pts-render'); s.add_argument('--region', default='us-central1,asia-south1,asia-southeast1')
    s.add_argument('--machine', default='g2-standard-8'); s.add_argument('--hours', type=float, default=1)
    s.add_argument('--ondemand', action='store_true', help='standard L4 when spot capacity is gone (~1.5x price)')
    s.add_argument('--reuse', action='store_true', help='leave the worker running for another render (it still dies at --hours)')
    a = ap.parse_args()
    if a.cmd == 'price':
        rate, parts, spec = hourly(a.gpu, a.region.split(',')[0], a.machine or GPUS[a.gpu]['machine'], a.disk, a.ondemand, a.disk_type or 'pd-balanced')
        print(f"{a.gpu} {a.region} ({spec}): ₹{rate:.1f}/h  " + ', '.join(f'{k} ₹{v:.1f}' for k, v in parts.items()))
    elif a.cmd == 'start': start(a)
    elif a.cmd == 'run':
        words = list(a.command)   # REMAINDER also swallows a --bg given after NAME
        while words[:1] in (['--bg'], ['--']):
            a.bg |= words.pop(0) == '--bg'
        sys.exit(remote(a.name, ' '.join(words), a.bg))
    elif a.cmd == 'log': sys.exit(remote(a.name, f'tail -n {a.lines} ~/job.log; pgrep -F ~/job.pid >/dev/null && echo "[running]" || echo "[finished]"'))
    elif a.cmd == 'push': sys.exit(scp(a.name, a.local, a.remote, True))
    elif a.cmd == 'fetch': sys.exit(scp(a.name, a.remote, a.local, False))
    elif a.cmd == 'render': render(a)
    elif a.cmd == 'stop': stop(a.name)
    elif a.cmd == 'delete': stop(a.name, delete=True)
    elif a.cmd == 'resume': resume(a.name)
    elif a.cmd == 'drop-disk': drop_disk(a.name)
    else: status(clean=a.cmd == 'cleanup', all_disks=getattr(a, 'all', False))


if __name__ == '__main__':
    main()
