# Operations dashboard (local, version 1)

One page to see the channel and to approve YouTube uploads yourself. It never publishes on its own: the only action is
the **Upload** button, and it works only when you press it and confirm.

## Start

    python3 channel/dashboard/server.py            # then open http://127.0.0.1:8765/
    python3 channel/dashboard/server.py --port 9000
    python3 channel/dashboard/server.py --dry-run-uploads   # every Upload runs `youtube.py upload ... --dry-run`: nothing is sent

Python standard library only; no install, no build step. Stop it with Ctrl+C. It listens on 127.0.0.1 only.

## What each section shows

| Section | Source (read-only) |
|---|---|
| **Overview**: views, Shorts vs long views, subscribers gained, watch hours vs 4,000, best and worst videos | `youtube-stats.json` (from `youtube.py stats`), `docs/video-metrics.csv`. Subscriber total and watch hours are not in those files, so the page says "run analytics" instead of guessing. The stats file has no 7-day split. |
| **Videos** board: Building, Ready, Scheduled, Published, Held | `videos/*/script.json`, `renders/`, `review/all.jpg`, QA result from `docs/build-times.csv` (`qa_render` step), recorded YouTube id and publish time from `docs/video-metrics.csv` (written by `youtube.py upload`), held from `~/.faceless-shorts/jobs/held-*/<name>-<date>.sh` or a `videos/<name>/held.txt` marker file |
| **Your to-dos** | `~/.faceless-shorts/jobs/pending-checks.md` (rendered) plus a derived list: finished videos waiting for you, and notes that mention the owner |
| **Income** | `channel/store/*/listing.md` (Gumroad), `channel/fiverr/gigs.md`, `channel/series.json` kdp text and `books/*/listing.md` |

Column rules: **Held** if a held job or `held.txt` exists; else **Scheduled/Published** if the CSV has an upload row (a
future `publishAt` or PRIVATE means Scheduled); else **Ready** when the render, thumbnail and description exist and the
recorded render QA did not fail; else **Building**. Uploaded videos whose folder was cleaned away still appear as Published.
To hold a video yourself, create `videos/<name>/held.txt`; delete it to release.

## Uploading (only the owner)

On a Ready card pick a slot (UTC and India time shown; Shorts 18:30, 23:00, 01:00 UTC, long videos 20:00 UTC; Hindi channel
14:00, 14:30, 16:00 UTC, long 14:30), press **Upload to YouTube...**, and confirm. The server then runs
`youtube.py [--channel hi] upload videos/<name> --at <slot>` as an argument list, shows the log, the video id, or the error with the
`youtube.py finish ...` resume command. One upload at a time. Only slots from the lists above, in the future and within 30 days,
are accepted (`SLOTS` in `actions.py`); only videos in the Ready column can be uploaded.

## Security

- Bound to 127.0.0.1; every request needs a `Host` of 127.0.0.1/localhost with the server's port (stops DNS rebinding).
- Actions are POST only, need a random per-run token (printed once on the console, embedded in the page; it dies with the server) and a same-origin `Origin` header. No CORS headers are sent.
- Files are served read-only, only `videos/<name>/renders` and `videos/<name>/review`, with an extension allowlist and real-path checks (no `..`, no symlink escape).
- Page text is inserted with `textContent` only; a strict Content-Security-Policy is set. Subprocess output is scrubbed of token-like strings; nothing from `~/.faceless-shorts` is read except `jobs/`.

## Tests

    python3 -m unittest discover channel/dashboard/tests

Covers the board logic, path validation, slot and argument builders, the one-at-a-time runner and the HTTP security checks (no YouTube calls).

## Not done yet (v1)

Reschedule/unpublish buttons, thumbnail and metadata re-push, Facebook/Instagram reposts, comment replies, live Shorts-vs-long watch hours (needs the Analytics API), editing the to-dos, and the Held button (use `held.txt`).
