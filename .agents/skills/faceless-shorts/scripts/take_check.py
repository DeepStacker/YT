#!/usr/bin/env python3
"""Hears voice takes for voice.py's emotion engine (which runs in a venv without Whisper).
Runs as a long-lived helper in the main venv: one JSON request per stdin line, {"wav": path, "lang": "en"},
one JSON reply per stdout line: [[word, start_s, end_s], ...]."""
import json, sys
from faster_whisper import WhisperModel

models = {}
for line in sys.stdin:
    req = json.loads(line)
    lang = req.get('lang', 'en')
    name = req.get('model') or ('small.en' if lang == 'en' else 'small')   # voice.py asks for a stronger model to place cuts
    if name not in models: models[name] = WhisperModel(name, device='cpu', compute_type='int8')
    segs, _ = models[name].transcribe(req['wav'], language=lang, word_timestamps=True, vad_filter=False, beam_size=5)
    print(json.dumps([[w.word.strip(), round(w.start, 3), round(w.end, 3)] for s in segs for w in s.words]), flush=True)
