# From a Fiverr order to a delivered video

The pipeline is the channel's own (`.agents/skills/faceless-shorts/SKILL.md`; read it and the style's `STYLE.md` before each order). A client order is a normal video project with one difference: it is not a channel video, so it must never reach the channel's records or upload scripts.

## Rules for client work

- Folder: `videos/client-<order-id>/` (scaffold with `new_video.sh <style> client-<order-id> --dir videos`). Never overwrite an existing project. Do not run `youtube.py`, `meta.py` or `blog.py`, and do not add the order to `channel/published.json`, `docs/video-metrics.csv` or `channel/reposts.json`. Client files stay out of git (add the folder to the local exclude list), and the folder is deleted after the order closes, with the delivered MP4 kept in `~/PeelTheStack-clients/<order-id>/` for revisions (the buyer's usage rights are for the final video only).
- Assets: use only CC0 models and images, or ones the client supplied. Do not use CC BY assets in client work unless the credit line is passed to the buyer in the delivery message; prefer CC0 always. Never use copyrighted footage, film or game clips, or music from anywhere but our own synthesis (`tools/mix.py`). Stock clips only from free-licence libraries, noted in the delivery message.
- Voice: Kokoro AI voice, always declared. A client's own recording may replace it (`words.py --audio`).
- Facts: every number the video shows must have a source the buyer gave or we found; record them in `script.json` `"sources"`.
- Not allowed: real people's faces or named people unless the client supplies licensed images; medical, legal, adult, hateful topics.

## Steps

1. **Intake (day 0).** Read the order form. If anything is missing, send the follow-up (`replies.md` 2). The clock in the package starts when details are complete.
2. **Scaffold.** `new_video.sh studio-3d client-<id> --dir videos` for 3D or animated product scenes, or `inside-out` for chart or text-led explainers. Shorts: `"format"` short, 9:16. Explainers: choose 9:16 or 16:9 (`"format": "wide"`).
3. **Script.** Write `script.json` with spoken-out numbers, cut lines with `caps`, and `"sources"`. For studio-3d, each line gets `"act"` and `"cam"`. Send the script text to the buyer for approval (`replies.md`); no voice until approved.
4. **Gates.** `scripts/py SKILL/scripts/engage.py <proj> --estimate`. The gates are designed for the channel (series, strategy, income links, look-alike checks), so for client videos only the ones that make a video good apply (hook, scene variety, relevant pictures). Decision for the coordinator: add a `"client": true` switch to `engage.py` that skips the channel-only checks, or run it in a scratch copy with a placeholder series.
5. **Voice.** `voice.py`, `words.py`, then `qa_voice.py .` must print VOICE OK.
6. **Shots.** Build the shots, then `node SKILL/tools/capture.mjs check` (CHECK OK), `cues`, `mix.py`.
7. **Preview.** `capture.mjs sheet` for `review/all.jpg` and `frames` for key full-size frames; look at them line by line (relevance, cut-off text, overlaps).
8. **Render.** `build.py videos/client-<id>` (or `capture.mjs video`); `qa_render.py` must print RENDER OK. For two formats (Standard/Premium explainers), build the 16:9 and 9:16 versions separately (two projects, translated shots through `keys`) and check each.
9. **Delivery files.** MP4, `.srt` from `deliver.py` (the Fiverr copy: use the master or the under-50 MB copy; Fiverr allows large files up to 1 GB via delivery, but check). Write the delivery note (`replies.md` 3) with the credits line, if any.
10. **Revisions.** Re-speak only changed sentences (`voice.py` reuses unchanged lines); re-render; re-run the checks.
11. **Close.** Request the review once. Archive the MP4 and `script.json`, delete the project folder.

## Realistic turnaround (what the package days assume)

| Work | Owner/agent time | Machine time |
|---|---|---|
| Short 30-45 s | script 30 min, checks 20 min | voice 1-2 min, render 1-2 min |
| Short 60-90 s | script 45 min, checks 30 min | voice 3 min, render 3-4 min |
| Explainer 45-60 s, two formats | script 1 h, scene building 2-4 h, checks 40 min | render 5-10 min per format |
| 3D product scene with client model | model check 30 min, scene 3-6 h | render 3-6 min |

The days in the packages include a buffer for the buyer's script approval (about a day) and for one revision.

## Turnaround checklist (tick before delivering)

- [ ] Script approved by the buyer in writing; numbers and sources match.
- [ ] VOICE OK printed; every line listened to, or checked against the transcript.
- [ ] CHECK OK and RENDER OK printed.
- [ ] Contact sheet and key frames inspected: no cut-off text, nothing overlaps, every picture matches its line.
- [ ] Captions readable on mute; the length is within the package limit.
- [ ] Assets are CC0, supplied by the buyer or credited; credit line written in the delivery note.
- [ ] No copyrighted footage or music; no channel watermark unless the buyer asked for theirs (replace the Peel the Stack watermark with the buyer's logo or none; confirm the engine setting before the render).
- [ ] File opens and plays from a fresh download; resolution and duration as promised.
- [ ] Delivery message states that the voice is AI and the usage rights.
- [ ] The client folder is excluded from git and the channel records are untouched.
