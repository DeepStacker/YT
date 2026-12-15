# Fiverr intro video

Fiverr's rule (help centre, "Creating your Fiverr intro video", checked 2026-11-30): 20-60 seconds, at least 1280x720, English or English subtitles, and **the seller must appear on camera and introduce themselves**. A fully animated or AI-voiced intro is rejected, so the owner records the middle part; Claude builds the rest.

## What the owner records (about 35 s)

Landscape (horizontal) phone video, face and shoulders, window light in front, quiet room, phone at eye level. Read it naturally; small mistakes are fine.

> Hi, I'm Shivam, and I make animated videos that explain how things work.
> I run a YouTube channel called Peel the Stack, where every video is built with my own animation engine: 3D scenes, maps, charts and captions.
> I can make the same for you: faceless Shorts for your channel, or a 30 to 60 second explainer for your product.
> I write the script, add a clear AI voiceover, check every frame and deliver on time.
> Send me a message with your idea, and I'll tell you which package fits.

Drop the file in `channel/fiverr/samples/` (any name). Claude then edits it.

## What Claude adds

- 3 s open: the Peel the Stack logo animation.
- Burned-in English captions for the whole clip.
- Cutaways while the owner names the work: 2-3 s each of the Statue of Liberty, tunnel and undersea-cable samples.
- 3 s close: "Peel the Stack Studio" with the two gig names.
- Final length 45-55 s, 1920x1080, under 50 MB; uploaded on the profile page (Intro video > Add intro video). Fiverr reviews it within about a week.

Source: https://help.fiverr.com/hc/en-us/articles/13703724418961-Creating-your-Fiverr-intro-video

## The animated reel (2026-11-30)

`samples/studio-intro.mp4` (48 s, 1920x1080, under 50 MB; `studio-intro.small.mp4` under 10 MB for the Chrome upload
tool) is a fully animated studio reel with no person on camera and an AI voiceover that says it is AI. Use it as the
**gig video** on both gigs (Fiverr's gig-video rules allow an animated video; no Fiverr logos, badges or levels are in
it). As a **profile intro** it does not meet the on-camera rule above, so expect Fiverr to refuse it there; the
recorded version stays the plan for the profile. Poster frame: `images/studio-intro-poster.jpg`. Source and rebuild
steps: `intro-reel/README.md`.
