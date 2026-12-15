"""Read-only file serving limited to videos/<name>/renders and videos/<name>/review (path traversal safe)."""
import mimetypes
import re
from pathlib import Path

ALLOWED_DIRS = ('renders', 'review')
ALLOWED_EXT = {'.mp4', '.jpg', '.jpeg', '.png', '.txt', '.srt', '.vtt'}
_PART_RE = re.compile(r'^[A-Za-z0-9][A-Za-z0-9._ -]{0,160}$')


def resolve_public_file(videos_dir, url_path):
    """/files/<video>/<renders|review>/<file> -> real Path, or None when it is not allowed.
    Rejects dots-only parts, separators, odd extensions, and anything whose real path leaves the allowed folder."""
    if url_path.endswith('/'):
        return None
    parts = url_path.strip('/').split('/')
    if len(parts) < 4 or parts[0] != 'files' or parts[2] not in ALLOWED_DIRS:
        return None
    name, sub, rest = parts[1], parts[2], parts[3:]
    if not all(_PART_RE.match(p) and not p.startswith('..') for p in [name, *rest]):
        return None
    base = (Path(videos_dir) / name / sub)
    try:
        target = base.joinpath(*rest).resolve(strict=True)
        base_real = base.resolve(strict=True)
        videos_real = Path(videos_dir).resolve(strict=True)
    except (OSError, RuntimeError):
        return None
    if base_real.parent.parent != videos_real or base_real not in target.parents:
        return None
    if not target.is_file() or target.suffix.lower() not in ALLOWED_EXT:
        return None
    return target


def content_type(path):
    return mimetypes.guess_type(str(path))[0] or 'application/octet-stream'
