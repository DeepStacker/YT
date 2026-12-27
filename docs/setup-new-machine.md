# Setting up the workspace on another computer

Any terminal coding agent works: Claude Code, OpenCode, Codex, Gemini CLI, Antigravity. They all read `AGENTS.md`
(Gemini CLI and Antigravity through the `GEMINI.md` link that bootstrap makes). The skill and its gates
(`build.py` stops at the first failing check) keep the rules the same whatever the agent or model. A weaker free model
makes more first-try mistakes; the gates catch them, but expect more rebuilds.

## Two commands
```
git clone https://github.com/Syxd09/YT.git ~/WorkSpace/YT && cd ~/WorkSpace/YT
bash scripts/bootstrap.sh            # add --hindi for the Hindi voice engine (IndicF5, ~1.4 GB)
```
Bootstrap installs git, Node 22+, ffmpeg, uv and Chrome (Homebrew on a Mac, apt on Linux; Windows uses Git Bash).
It then builds the Python env and downloads the free voice and Whisper models (about 1 GB). Finally it runs the
self-test and lists the private files that are still missing.

## Private files (never in git)
These live in `~/.faceless-shorts`: stock-footage keys, Hugging Face token, channel sign-ins, the owner's voice.
- On the owner's Mac: `bash scripts/private-pack.sh` (keys only). Add `--channels` for the YouTube/Meta/blog sign-ins
  and `--voice` for the cloned voice. It writes one passphrase-encrypted file to the Desktop.
- Carry the file by hand (USB, AirDrop). On the new computer, run `bash scripts/private-pack.sh --unpack <file>`.
- Channel sign-ins give full control of the channels (upload, reply, delete). Keep them on the owner's machine unless
  the other person is fully trusted; a production-only laptop needs just the keys. Its finished videos go to the owner
  for upload.
- Sound-effect packs (`~/.faceless-shorts/sfx`, 7 GB) are licensed to the owner; check the pack licence before copying.

## One machine runs the routines
Comments, uploads, pins and reposts must run from one computer at a time, or replies and uploads are doubled. The
other machine produces videos only, until the owner moves the routines.
