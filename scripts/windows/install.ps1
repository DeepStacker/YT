# Windows installer for the channel workspace, for a non-developer. Run by double-clicking install.cmd next to it.
# Safe to re-run. Installs the free tools with winget, gets the workspace from GitHub, builds the video engine,
# unpacks the owner's private file if it sits next to this script, installs the free coding agents and puts two
# shortcuts on the Desktop. Steps in words: docs/setup-new-machine.md.
$ErrorActionPreference = 'Stop'
$Repo = 'https://github.com/DeepStacker/YT.git'
$Dest = Join-Path $HOME 'YT'
$Here = Split-Path -Parent $MyInvocation.MyCommand.Path
function Step($t) { Write-Host "`n== $t" -ForegroundColor Cyan }
function Refresh-Path {
  $env:Path = [Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [Environment]::GetEnvironmentVariable('Path', 'User')
}

Step 'Free tools (Git, Node.js, Python, ffmpeg, Chrome, uv): a few minutes, Windows may ask to allow each'
if (-not (Get-Command winget -ErrorAction SilentlyContinue)) {
  Write-Host 'winget is missing: install "App Installer" from the Microsoft Store, then run install.cmd again.'; exit 1
}
foreach ($id in 'Git.Git', 'OpenJS.NodeJS.LTS', 'Python.Python.3.11', 'Gyan.FFmpeg', 'Google.Chrome', 'astral-sh.uv') {
  winget list --id $id -e --accept-source-agreements *> $null
  if ($LASTEXITCODE -ne 0) { winget install --id $id -e --silent --accept-package-agreements --accept-source-agreements }
}
Refresh-Path
$Bash = 'C:\Program Files\Git\bin\bash.exe'
if (-not (Test-Path $Bash)) { Write-Host 'Git did not install; restart the computer and run install.cmd again.'; exit 1 }

Step "Workspace into $Dest (a GitHub sign-in window may open)"
if (Test-Path (Join-Path $Dest '.git')) { git -C $Dest pull --ff-only } else { git clone $Repo $Dest }

$Pack = Get-ChildItem $Here -Filter 'faceless-private-*.enc' -ErrorAction SilentlyContinue | Select-Object -First 1
if ($Pack) {
  Step 'Owner''s private file: type the passphrase the owner told you'
  & $Bash -lc "cd '$($Dest -replace '\\','/')' && bash scripts/private-pack.sh --unpack '$($Pack.FullName -replace '\\','/')'"
}

Step 'Video engine (Python env, voice and Whisper models, about 1 GB; 2.5 GB more with the Hindi voice)'
& $Bash -lc "cd '$($Dest -replace '\\','/')' && bash scripts/bootstrap.sh"

Step 'Coding agents (free): OpenCode and Gemini CLI'
npm install -g opencode-ai @google/gemini-cli

Step 'Desktop shortcuts'
$Shell = New-Object -ComObject WScript.Shell
$Desk = [Environment]::GetFolderPath('Desktop')
$s = $Shell.CreateShortcut((Join-Path $Desk 'Channel Studio.lnk'))
$s.TargetPath = $Bash; $s.Arguments = '-l scripts/windows/start.sh'; $s.WorkingDirectory = $Dest; $s.Save()
$d = $Shell.CreateShortcut((Join-Path $Desk 'Channel Dashboard.lnk'))
$d.TargetPath = $Bash; $d.Arguments = '-l scripts/windows/start.sh --dashboard'; $d.WorkingDirectory = $Dest; $d.Save()

Write-Host "`nDone. Double-click 'Channel Studio' on the Desktop to start." -ForegroundColor Green
