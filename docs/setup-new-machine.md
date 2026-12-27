# Setting up the workspace on another computer

Any terminal coding agent works: Claude Code, OpenCode, Codex, Gemini CLI, Antigravity. They all read `AGENTS.md`
(Gemini CLI and Antigravity through the `GEMINI.md` link that bootstrap makes). The skill and its gates
(`build.py` stops at the first failing check) keep the rules the same whatever the agent or model. A weaker free model
makes more first-try mistakes; the gates catch them, but expect more rebuilds.

## Windows, for someone who is not a developer
1. The owner copies two things onto a USB stick: the folder `scripts/windows/` (or just `install.cmd` and `install.ps1`),
   and the private file made by `bash scripts/private-pack.sh` (see below).
2. On the Windows laptop, put both in one folder and double-click `install.cmd`. Allow each install Windows asks about.
   If a GitHub window opens, sign in with the account the owner added to the repo. When asked, type the passphrase the
   owner gave in person. It takes 20-40 minutes.
3. Two Desktop shortcuts appear:
   - **Channel Studio** gets the latest workspace and opens the free coding agent (OpenCode; `STUDIO_AGENT=gemini` for
     Gemini CLI). On first start, the agent asks you to pick a free model or sign in; that is your own account.
   - **Channel Dashboard** opens the stats, board and to-dos in Chrome.
4. In Channel Studio, type plain requests, for example "Run today's routines" or "Make the next Hindi Short from the plan".

What a normal laptop can and cannot do:
- Research, scripts, comments, analytics, reposts and uploads are light and fine on any laptop.
- 3D renders without a graphics card are slow (AGENTS.md machine notes: `SOFTWARE_GL=1`, lower resolution).
- The Hindi voice (IndicF5) needs about 20 GB of memory. On a laptop with 8-16 GB, make the voice on the owner's Mac
  and copy the video folder over.

## Mac or Linux: two commands
```
git clone https://github.com/DeepStacker/YT.git ~/WorkSpace/YT && cd ~/WorkSpace/YT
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
