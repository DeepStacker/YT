#!/bin/bash
# One-time setup. Safe to re-run. Prints "All set" when everything works (~0.9 GB of downloads, all free).
#   checks Node.js 22+, ffmpeg, Chrome · builds the private Python env in ~/.faceless-shorts/venv
#   (numpy, scipy, kokoro-onnx, faster-whisper; on Apple Silicon the MLX forced aligner) · downloads the Kokoro voice (~340 MB) and Whisper small.en (~0.5 GB)
#   bash setup.sh --emotion   also installs the optional emotion voice engine (Chatterbox) in ~/.faceless-shorts/venv-emotion
#   bash setup.sh --clone     also installs the voice clone (owner's voice) and the premium voice finish
#   bash setup.sh --indic     also installs the Hindi voice engine (AI4Bharat IndicF5, the owner's voice) in ~/.faceless-shorts/venv-indicf5
#   bash setup.sh --youtube   also installs the YouTube API client (scripts/youtube.py: full-quality upload, scheduling, stats)
set -u
ok=1; say() { printf '%-12s %s\n' "$1" "$2"; }
export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
SKILL="$(cd "$(dirname "$0")/.." && pwd)"; FH="${FACELESS_HOME:-$HOME/.faceless-shorts}"; VENV="$FH/venv"
NODE_V=$(node -v 2>/dev/null | sed 's/v//' | cut -d. -f1)
if [ -n "$NODE_V" ] && [ "$NODE_V" -ge 22 ]; then say node "ok ($(node -v))"; else say node "MISSING or too old: need Node.js 22+ (nodejs.org, or: brew install node)"; ok=0; fi
if command -v ffmpeg >/dev/null && command -v ffprobe >/dev/null; then say ffmpeg ok; else say ffmpeg "MISSING (brew install ffmpeg · winget install ffmpeg · sudo apt install ffmpeg)"; ok=0; fi
CH=""; for p in "${CHROME:-}" "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" "/Applications/Chromium.app/Contents/MacOS/Chromium" "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge" /usr/bin/google-chrome /usr/bin/google-chrome-stable /usr/bin/chromium /usr/bin/chromium-browser /snap/bin/chromium "/c/Program Files/Google/Chrome/Application/chrome.exe"; do [ -n "$p" ] && [ -x "$p" ] && CH="$p" && break; done
if [ -n "$CH" ]; then say chrome ok; else say chrome "MISSING (install Google Chrome from google.com/chrome, or set CHROME=/path/to/chrome)"; ok=0; fi
PYBIN=""; for p in python3.12 python3.11 python3.10 python3 python "py -3"; do $p -c "import sys; assert sys.version_info >= (3, 10)" >/dev/null 2>&1 && PYBIN=$p && break; done   # Windows: python / py -3
mkdir -p "$FH"
if [ ! -x "$VENV/bin/python" ] && [ ! -x "$VENV/Scripts/python.exe" ]; then
  echo "building the Python env in $VENV (a few minutes)..."
  if command -v uv >/dev/null; then uv venv --python 3.11 "$VENV" >/dev/null 2>&1 || uv venv "$VENV" >/dev/null 2>&1
  elif [ -n "$PYBIN" ]; then $PYBIN -m venv "$VENV"; fi
fi
PY="$VENV/bin/python"; [ -x "$PY" ] || PY="$VENV/Scripts/python.exe"
CHECK="import numpy, scipy, kokoro_onnx, faster_whisper"
if [ -x "$PY" ]; then
  if ! "$PY" -c "$CHECK" 2>/dev/null; then
    if command -v uv >/dev/null; then uv pip install --python "$PY" -q numpy scipy kokoro-onnx faster-whisper >/dev/null 2>&1
    else "$PY" -m pip install -q --upgrade pip >/dev/null 2>&1; "$PY" -m pip install -q numpy scipy kokoro-onnx faster-whisper >/dev/null 2>&1; fi
  fi
  if "$PY" -c "$CHECK" 2>/dev/null; then say python-env "ok ($VENV)"; else say python-env "BROKEN: run  $PY -m pip install numpy scipy kokoro-onnx faster-whisper"; ok=0; fi
  if "$PY" "$SKILL/scripts/voice.py" --download >/dev/null 2>&1; then say voice "ok (Kokoro, $FH/kokoro)"; else say voice "model download FAILED (check the internet connection, re-run)"; ok=0; fi
  if "$PY" -c "from faster_whisper import WhisperModel; WhisperModel('small.en', device='cpu', compute_type='int8')" >/dev/null 2>&1; then say whisper "ok (small.en)"; else say whisper "model download FAILED (re-run setup.sh)"; ok=0; fi
  # Forced aligner (Apple Silicon only, ~1.8 GB model on first use): words.py re-times each line with it; without it Whisper's times stand
  if [ "$(uname -m)" = "arm64" ] && [ "$(uname -s)" = "Darwin" ]; then
    "$PY" -c "import mlx_qwen3_asr" 2>/dev/null || { if command -v uv >/dev/null; then uv pip install --python "$PY" -q "mlx-qwen3-asr[aligner]==0.4.4" >/dev/null 2>&1; else "$PY" -m pip install -q "mlx-qwen3-asr[aligner]==0.4.4" >/dev/null 2>&1; fi; }
    "$PY" -c "import mlx_qwen3_asr" 2>/dev/null && say aligner "ok (Qwen3-ForcedAligner, MLX)" || say aligner "not installed (optional: word times fall back to Whisper)"
  fi
else say python-env "MISSING: install Python 3.10+ (python.org) or uv (docs.astral.sh/uv)"; ok=0; fi
# Optional emotion engine (Chatterbox, MIT): its own env so torch never disturbs the Kokoro env. ~3 GB with models.
if [ "${1:-}" = "--youtube" ] && [ -x "${PY:-}" ]; then
  if command -v uv >/dev/null; then uv pip install --python "$PY" -q google-api-python-client google-auth-oauthlib >/dev/null 2>&1
  else "$PY" -m pip install -q google-api-python-client google-auth-oauthlib >/dev/null 2>&1; fi
  "$PY" -c "import googleapiclient, google_auth_oauthlib" 2>/dev/null && say youtube-api "ok (next: scripts/py scripts/youtube.py auth)" || { say youtube-api "FAILED"; ok=0; }
fi
# Optional voice clone (Qwen3-TTS Base on MLX, Apache-2.0) + premium finish (Resemble Enhance, MIT): voice.py "engine": "clone",
# "voice_fx": "premium". Two own environments; the enhancer model (~690 MB) comes from Hugging Face. Apple Silicon only.
if [ "${1:-}" = "--clone" ] && command -v uv >/dev/null; then
  uv venv -q --python 3.12 "$FH/venv-clone" >/dev/null 2>&1; uv pip install --python "$FH/venv-clone/bin/python" -q "mlx-audio==0.6.7" scipy >/dev/null 2>&1
  uv venv -q --python 3.11 "$FH/venv-enhance" >/dev/null 2>&1; uv pip install --python "$FH/venv-enhance/bin/python" -q resemble-enhance >/dev/null 2>&1
  M="$FH/resemble-enhance"; for f in enhancer_stage2/ds/G/default/mp_rank_00_model_states.pt enhancer_stage2/ds/G/latest enhancer_stage2/hparams.yaml; do
    [ -s "$M/$f" ] || { mkdir -p "$M/$(dirname "$f")"; curl -sL -o "$M/$f" "https://huggingface.co/ResembleAI/resemble-enhance/resolve/main/$f"; }; done
  "$FH/venv-clone/bin/python" -c "import mlx_audio" 2>/dev/null && "$FH/venv-enhance/bin/python" -c "import resemble_enhance" 2>/dev/null \
    && say clone "ok (voice profiles: $FH/voices/<name>/ref.wav + profile.json)" || { say clone "FAILED"; ok=0; }
fi
# Optional Hindi voice (AI4Bharat IndicF5, MIT; voice.py "engine": "indic"). The model (1.4 GB) is gated on Hugging Face: the
# account must accept access at huggingface.co/ai4bharat/IndicF5 first. Its remote code needs transformers 4.49 (the meta-device
# loader of 5.x breaks it) and datasets 3.x (4+ needs a newer huggingface_hub); torchcodec lets torchaudio read the clips.
if [ "${1:-}" = "--indic" ] && command -v uv >/dev/null; then
  uv venv -q --python 3.10 "$FH/venv-indicf5" >/dev/null 2>&1
  IPY="$FH/venv-indicf5/bin/python"; [ -x "$IPY" ] || IPY="$FH/venv-indicf5/Scripts/python.exe"   # Windows
  uv pip install --python "$IPY" -q "git+https://github.com/ai4bharat/IndicF5.git" "transformers==4.49.0" "datasets==3.3.2" torchcodec soundfile scipy >/dev/null 2>&1
  "$IPY" -c "import f5_tts, transformers, torchcodec" 2>/dev/null \
    && say indic "ok (voice: $FH/voices/owner/hi with refs.json)" || { say indic "FAILED"; ok=0; }
fi
if [ "${1:-}" = "--emotion" ]; then
  EV="$FH/venv-emotion"
  if [ ! -x "$EV/bin/python" ]; then if command -v uv >/dev/null; then uv venv --python 3.11 "$EV" >/dev/null 2>&1; elif [ -n "$PYBIN" ]; then $PYBIN -m venv "$EV"; fi; fi
  if ! "$EV/bin/python" -c "import chatterbox, kokoro_onnx" 2>/dev/null; then
    if command -v uv >/dev/null; then uv pip install --python "$EV/bin/python" -q chatterbox-tts kokoro-onnx "setuptools<81" >/dev/null 2>&1
    else "$EV/bin/python" -m pip install -q chatterbox-tts kokoro-onnx "setuptools<81" >/dev/null 2>&1; fi
  fi
  if "$EV/bin/python" -c "import chatterbox, kokoro_onnx" 2>/dev/null; then say emotion "ok ($EV; models download on first use, ~2 GB)"; else say emotion "install FAILED: $EV/bin/python -m pip install chatterbox-tts kokoro-onnx"; ok=0; fi
fi
chmod +x "$SKILL"/scripts/*.sh "$SKILL"/scripts/py 2>/dev/null
[ $ok = 1 ] && echo "All set" || { echo "Fix the MISSING items above, then run setup.sh again."; exit 1; }
