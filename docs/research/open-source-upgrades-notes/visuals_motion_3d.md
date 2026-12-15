# Open-source programmatic video, motion graphics, 3D tools and free asset sources for a faceless explainer pipeline (state as of 2026-11-22)

Method note: facts come from GitHub pages, official docs and licence texts fetched on 2026-11-22, plus search snippets. GitHub release/commit dates were often not visible in the fetched pages; where I could not confirm a date it is listed under Gaps. Vendor blogs (autoae.online, etc.) are flagged as such. This is not legal advice; read the licence file of the exact version you install.

---

## 1. Programmatic video frameworks (Remotion, Motion Canvas, Revideo, Manim, Theatre.js, Diffusion Studio, newer 2025-2026 entrants)

### Takeaway
Our engine already does what the newest, fastest-growing framework (HeyGen HyperFrames: HTML + headless Chrome seek-per-frame + ffmpeg, Apache-2.0) does, so a full switch buys little. The useful gains are (a) borrowing HyperFrames' ~450-item component registry and its GSAP/Lottie/three.js frame adapters, or (b) using Remotion only if we want its React ecosystem, which is free for us (company of up to 3 people) but source-available, not open source.

### Cited Findings
**Remotion**
- Source-available, "special license"; a company licence is needed "in some cases"; repo has 74.8k stars, 6.4k forks, 153 open issues; positions itself as agentic / interactive / programmatic, with Node.js, Lambda, Vercel and client-side rendering, Agent Skills, templates and an Editor Starter — [GitHub remotion-dev/remotion](https://github.com/remotion-dev/remotion)
- Free License: individuals and companies of up to 3 people, all features, unlimited commercial use "subject to the Terms". Company licence otherwise: "Automators" $0.01 per render in blocks of 1,000 ($10) with $100/month minimum; "Creators" $25/seat/month; Enterprise from $500/month — [Remotion pricing](https://www.remotion.dev/docs/license/pricing)
- Eligibility depends on total company headcount, not only the number of people using Remotion (a 20-person company where one person uses it still needs a licence) — [Remotion License FAQ via search summary](https://www.remotion.dev/docs/license/faq)
- Remotion 5.0 is not yet released per the official migration page (incomplete list of planned breaking changes); the 4.0.49x-4.0.50x releases are preparing for it. In 5.x, ANGLE becomes the default GL renderer with automatic SwiftShader fallback — [Remotion v5.0 migration](https://www.remotion.dev/docs/5-0-migration), [GL options](https://www.remotion.dev/docs/gl-options), [release 4.0.503 notes](https://newreleases.io/project/github/remotion-dev/remotion/release/v4.0.503)
- For WebGL/three.js on desktop, Remotion advises `--gl=angle`; `npx remotion benchmark` to find best concurrency; too high concurrency makes Chrome throttle; older GPU guide warned of a Chrome memory leak on long GPU renders and recommends rendering in parts. `ThreeWebGPUCanvas` is experimental and `--gl=angle` does not force three's WebGL fallback — [Remotion GPU/GL docs](https://www.remotion.dev/docs/gpu), [three-webgpu-canvas](https://www.remotion.dev/docs/three-webgpu-canvas), [performance](https://www.remotion.dev/docs/performance)

**Motion Canvas**
- MIT, 20.1k stars; focused on informative vector animation and voice-over sync — [GitHub motion-canvas](https://github.com/motion-canvas/motion-canvas), [autoae.online (vendor blog, checked Sep 2026)](https://autoae.online/blog/open-source-remotion-alternatives-2026)
- Latest stable shown on the releases page is v3.17.2 (Dec 2024) with only a v3.18.0-alpha.0 (Feb 2025) after it; no 2026 release visible — [Motion Canvas releases](https://github.com/motion-canvas/motion-canvas/releases). Appears largely stalled.

**Revideo**
- MIT fork of Motion Canvas adding headless rendering, audio and a library-first API; 4.2k stars. Releases page: 0.11.0 on 2026-07-10 (previous 0.10.4 on 2025-02-24); commits through 2026-07-15 — so maintained but slow cadence — [GitHub revideo](https://github.com/redotvideo/revideo), [commits](https://github.com/redotvideo/revideo/commits/main)

**Manim Community**
- MIT (double-licensed with 3Blue1Brown LLC), 42.8k stars; latest v0.22.1 on 27 Oct (year not shown on page, sequence v0.21.0 Aug -> v0.22.0 Oct -> v0.22.1 Oct implies 2026), minor releases every 2-5 months — [GitHub Manim](https://github.com/ManimCommunity/manim), [releases](https://github.com/ManimCommunity/manim/releases). Strong for math/diagram animation; not a general explainer renderer.

**Theatre.js**
- 13.1k stars; `@theatre/core` Apache-2.0, `@theatre/studio` AGPL-3.0 (editor only, not shipped in the bundle); a maintainer note says 1.0 development moved to a private repo temporarily — [GitHub theatre-js](https://github.com/theatre-js/theatre). Useful as a camera/timeline authoring tool for three.js, status uncertain.

**HyperFrames (HeyGen), April 2026**
- Apache-2.0, 87.9k stars (very high for a project this young; treat as hype-inflated until proven), plain HTML with data attributes, no build step; headless Chrome seeks each frame and FFmpeg encodes ("deterministic"); supports GSAP, CSS, Lottie, Three.js, Anime.js, WAAPI and custom frame adapters; CLI (scaffold, preview, lint, render), browser Studio and a desktop app for macOS/Windows/Linux; AWS Lambda distributed rendering; registry of about 450 blocks (transitions, overlays, captions, charts, maps, effects) installed as editable source via `npx hyperframes add <name>`; Node 22+ and FFmpeg required — [GitHub heygen-com/hyperframes](https://github.com/heygen-com/hyperframes), [DEV review](https://dev.to/andrew-ooo/hyperframes-review-heygens-html-to-video-for-ai-agents-170i)
- Other newcomers (Rendiv Apache-2.0, MotionForge MIT, VideoFlow JSON-first, Rendervid) are described by a vendor blog as new and unproven — [autoae.online](https://autoae.online/blog/open-source-remotion-alternatives-2026), [Product Hunt VideoFlow](https://www.producthunt.com/p/videoflow/videoflow)

**Diffusion Studio Core**
- Browser/WebCodecs 2D motion-graphics engine; licensing conflicting: v1 was MPL-2.0, later versions dual (non-commercial + commercial; free only with a "Made with Diffusion Studio" watermark, or non-monetised use); docs now at v3.0. Not suitable for a monetised channel without a paid key or re-checking the licence — [npm @diffusionstudio/core-v2 README](https://cdn.jsdelivr.net/npm/@diffusionstudio/core-v2@2.0.1/README.md), [search summary](https://npmjs.com/package/%40diffusionstudio%2Fcore)

### Inferences
- Our Canvas+three.js pipeline (headless Chrome, frame by frame, ffmpeg) is architecturally the same as HyperFrames; Remotion differs mainly by React components and its own renderer (Remotion uses Chrome too). Switching would not fix "looks dated" 3D, which is an art/lighting/assets problem, not a framework one.
- Remotion is legal for us free (owner plus up to 2 more people; the channel is run by Claude, the owner is the only "person"). If the team grows past 3, $25/seat or per-render fees start. Because Remotion is not OSI open source, a future relicence is a lock-in risk.
- Most valuable cheap move: mine HyperFrames' registry (Apache-2.0, editable source) for transitions/caption/chart blocks and port ideas into `core/` rather than adopting the whole framework. Verify each block's licence individually.
- Motion Canvas looks stalled; Revideo is alive but small. Neither beats our engine for charts/3D. Manim only for equation/graph scenes.
- WebGPU/Remotion's ANGLE default in 5.x is relevant: our Chrome-on-Metal path is the same idea (ANGLE -> Metal).

### Gaps
- Could not confirm Remotion's current latest release number/date (GitHub releases page rendered empty); only that 5.0 is unreleased and 4.0.5xx is current.
- No render-speed benchmarks on M4 Pro found for any framework; no independent comparison of Remotion vs HyperFrames render times.
- HyperFrames latest release date and real adoption not verifiable (empty releases section; star count unusually high).
- Revideo/Motion Canvas star counts and activity from GitHub snapshots only; Motion Canvas "stalled" is inferred from the visible releases page.
- Remotion's official package list (transitions, captions, shapes, paths, three, lottie, rive, skia) could not be fetched (docs index URL 404); verify on remotion.dev.

---

## 2. Component, animation and chart libraries (D3, Lottie/dotLottie, Rive, GSAP, templates)

### Takeaway
GSAP is now free for commercial use (all plugins, since April 2025, with a restriction on building competing no-code animation tools), which is the single best licence change for us. Lottie free files and Rive runtimes are commercially usable with caveats; D3 and chart components need no new tooling because we render Canvas ourselves.

### Cited Findings
- GSAP "No Charge" licence effective 2025-04-30 covers commercial projects, including formerly paid plugins (SplitText, MorphSVG); the standard `gsap` npm package now ships the bonus plugins and `gsap-trial` is deprecated. Restriction: explicit written permission from Webflow needed for using GSAP in tools that let users create visual animations without code (competing no-code tools). A Pinegrow post claiming it is still paid is outdated — [Webflow announcement](https://webflow.com/blog/gsap-becomes-free), [GSAP licence page](https://gsap.com/community/standard-license/), [gsap-trial deprecation](https://npmjs.com/package/gsap-trial)
- Rive runtimes are MIT, no royalties or runtime fees; but exporting Rive assets from the editor requires a paid plan — [Rive runtimes](https://rive.app/runtimes), [search summary](https://ics.media/en/entry/241206/)
- LottieFiles public free animations fall under the Lottie Simple License: commercial use allowed, no attribution required (encouraged), edits are derivatives distributed under the same licence. Using LottieFiles' tools commercially needs a Team/Enterprise plan — [LottieFiles licence](https://lottiefiles.com/free-animations/licence), [Commercial Use Policies](https://help.lottiefiles.com/commercial-use-guide)
- HyperFrames and Remotion both render Lottie and three.js frames deterministically (see section 1).
- Manim for mathematical scenes (see section 1).

### Inferences
- GSAP (timelines, easing, SplitText, MorphSVG) could drive DOM/SVG overlays (lower thirds, kinetic text, SVG diagrams) inside our headless-Chrome frames, set by `timeline.time(t)` per frame, which keeps "shots are pure functions of time". Our Canvas 2D scenes can stay as they are.
- Lottie is good for stock icons/spot animations (checkmarks, money, arrows); keep a per-file licence record. Rive needs paid export, so skip.
- D3 (BSD-style, widely used) for data scales/layouts feeding our Canvas charts if we don't already; I did not research D3's current licence and release state (ISC licence from background knowledge, unverified here).

### Gaps
- dotLottie and lottie-web licence text not confirmed (no result). Background knowledge says MIT; verify before use.
- D3 and Remotion template-gallery licensing not researched.
- Whether our GSAP use is inside a "competing no-code tool" is clearly no, but the clause text itself was only read via secondary sources, not the licence page.

---

## 3. 3D in the browser and beyond (three.js ecosystem, path tracing, WebGPU/TSL, Babylon, PlayCanvas, splats, Blender)

### Takeaway
For "movie-grade" stills and camera moves the realistic upgrade is offline progressive path tracing (three-gpu-pathtracer, MIT) or Blender Cycles on Metal, plus good HDRI lighting and PBR models, not a framework swap. Gaussian splats (Spark 2.0, MIT, WebGL2) are the only plausible route to photoreal real places, with licence caveats per scene.

### Cited Findings
**three.js / pmndrs**
- Official docs present `WebGPURenderer` and TSL as the next-generation renderer; automatic WebGL2 fallback; 2026 blogs call it production-ready (Safari support), cautious sources say APIs still shift; latest confirmed release r183 (Feb 2026), where `PostProcessing` was renamed `RenderPipeline` — [three.js manual](https://threejs.org/manual/en/webgpurenderer), [Utsubo guide Jan 2026](https://www.utsubo.com/blog/webgpu-threejs-migration-guide), [SourceForge r183](https://sourceforge.net/projects/three-js.mirror/files/r183). Our pinned r170 is old; r180+ is required by Spark 2.0.
- `pmndrs/postprocessing`: 3.0k stars, Zlib licence; Bloom, Depth of Field, God Rays, SSAO, antialiasing — [GitHub postprocessing](https://github.com/pmndrs/postprocessing). I did not verify its WebGPU/TSL status (the repo page doesn't mention it).
- react-three-fiber / drei: I found no usable 2026 data (search returned nothing).

**three-gpu-pathtracer (Garrett Johnson)**
- MIT, 2.1k stars; progressive GPU path tracer on three-mesh-bvh; physically based materials, area/spot lights, depth of field, HDR environments, denoising/upscaling, an animation rendering tool; supports only MeshStandardMaterial/MeshPhysicalMaterial. README states the WebGPU path tracer is "not yet stable"; the established WebGL2 version is the mature one (npm 0.0.23/0.0.24 seen) — [GitHub three-gpu-pathtracer](https://github.com/gkjohnson/three-gpu-pathtracer), [npm](https://npmjs.com/package/three-gpu-pathtracer)

**Gaussian splats**
- Spark 2.0 (World Labs, released 2026-04-14), MIT, WebGL2, three.js r180+, streaming level-of-detail with a `.RAD` format, >100M splat scenes; formats PLY/SPZ/SPLAT/KSPLAT/SOG; mixes splats with three.js meshes; v2.2/2.3 later — [World Labs Spark 2.0](https://worldlabs.ai/blog/spark-2.0), [GitHub sparkjsdev/spark](https://github.com/sparkjsdev/spark)
- SuperSplat editor/viewer MIT (PlayCanvas); creators attach one of six CC 4.0 licences (including NC and SA variants) to downloadable splats — verify per scene — [PlayCanvas blog](https://blog.playcanvas.com/new-in-supersplat-downloadable-splats-licenses-and-social-links)
- Example free real-place capture: downtown Lublin, Poland, shared for free with COLMAP and PLY (licence not shown in snippet) — [80.lv](https://80.lv/articles/browser-ready-3dgs-reconstruction-of-downtown-lublin-poland)

**Babylon.js / PlayCanvas**
- Babylon.js 9.0 released 2026-03-26: Frame Graph, expanded Gaussian splat support, OpenPBR (alpha), physically based atmosphere, geospatial camera. No built-in path tracer (only community forum work) — [Windows Developer Blog](https://blogs.windows.com/windowsdeveloper/2026/03/26/announcing-babylon-js-9-0), [Part 3](https://blogs.windows.com/windowsdeveloper/2026/04/02/part-3-babylon-js-9-0-openpbr-and-additional-engine-updates/)
- PlayCanvas engine and SuperSplat are MIT — [PlayCanvas blog](https://blog.playcanvas.com/supersplat-3dgs-viewer-is-now-open-source)

**Blender**
- Blender 5.0 shipped 2025-11-18; Apple Silicon only on macOS (Intel dropped); Cycles on Metal with NanoVDB volumes on all GPU backends; EEVEE engine id renamed `BLENDER_EEVEE` (script-breaking); ACES/HDR colour management; Python API compatibility is a migration risk (sources conflict on scale of changes) — [Phoronix](https://www.phoronix.com/news/Blender-5.0-Released?=0), [Blender 5.0 EEVEE notes](https://developer.blender.org/docs/release_notes/5.0/eevee/), [Cycles notes](https://developer.blender.org/docs/release_notes/5.0/cycles/), [CGChannel](https://www.cgchannel.com/?p=171940)

### Inferences
- Why the old look read "80s": likely flat/unlit PBR without proper IBL, no ambient occlusion, no soft shadows or filmic tone mapping, low-detail models. Cheap, high-impact fixes inside our stack: HDRI image-based lighting (Poly Haven), ACES/AgX tone mapping, real PBR textures, SSAO + bloom + subtle DoF via pmndrs/postprocessing, soft contact shadows, and upgrading three r170 -> r18x (r183 renamed post-processing, so budget migration time).
- For "hero" shots (a product, a data-centre close-up, a chip), render a still sequence with three-gpu-pathtracer (progressive samples, denoise) and slow camera moves; ~tens-of-seconds per frame is plausible on M4 Pro but I found no benchmark, so test before committing a 9-minute video.
- Blender Cycles/EEVEE on Metal is genuinely stronger for physically accurate lighting, glass, volumetrics, and Geometry Nodes; the owner's doubt is reasonable because it breaks the "everything is JS frames in Chrome" pipeline and the scripts need Python bridging. It makes sense as an optional "hero shot" renderer taking glTF + camera path from the same scene JSON.
- Splats: realistic for real places, but only where a captured scene with a compatible licence exists; offline frame capture from Spark in headless Chrome is plausible (it is a three.js object) but not documented.

### Gaps
- No benchmark for Chrome-headless three.js / path tracer on M4 Pro.
- react-three-fiber/drei 2026 state not found; whether pmndrs/postprocessing supports WebGPURenderer/TSL unconfirmed.
- three-gpu-pathtracer latest release date and its offline-frame-export workflow not verified.
- Blender headless (`-b`) details for 5.0 not confirmed; Python API change scale conflicting.
- Whether the Lublin splat's licence permits commercial use unknown; no catalogue of CC-licensed city splats found.
- Babylon.js/PlayCanvas not benchmarked against three.js; no reason found to move.

---

## 4. Open-weights 3D generation from text/image (TRELLIS.2, Hunyuan3D, TripoSR, SF3D/SPAR3D, SAM 3D, others)

### Takeaway
On a 24 GB M4 Pro only TRELLIS.2 (via a community MPS port, ~5 min per asset, MIT model but gated non-commercial dependency in the port) and the older, lower-quality TripoSR/Stable Fast 3D are realistically local; Hunyuan3D has territory exclusions and CUDA-oriented requirements. Use these only for generic props (not named real people, companies or places), and expect modest quality, so curated CC0 libraries remain the safer base.

### Cited Findings
- TRELLIS.2 (Microsoft, ~4B params, MIT per model card): official path needs NVIDIA GPU with at least 24 GB, tested on A100/H100, Linux only; outputs mesh with PBR materials (opacity supported), exports GLB; resolutions 512^3 to 1536^3 (H100: ~3 s / 17 s / 60 s); raw meshes may have small holes; paper dated 2025-12-16 — [HF microsoft/TRELLIS.2-4B](https://huggingface.co/microsoft/TRELLIS.2-4B)
- Mac port `trellis-mac` (community, MIT, 514 stars): Apple Silicon, 24 GB+ recommended, ~18 GB peak, ~15 GB weights; M4 Pro 24 GB: cold run ~5 min 13 s (generation/baking ~3 min 20 s); severe thermal throttling reported (3.5 min -> 36 min once); holes not filled; mesh decimated to ~200K faces before texturing; sparse attention not fused. Gated dependencies: DINOv3 (Meta custom licence, review before commercial use) and RMBG-2.0 (CC BY-NC 4.0, commercial use needs BRIA licence) — [GitHub trellis-mac](https://github.com/shivampkumar/trellis-mac). A separate MLX port is incomplete (mesh decoder pending) — [trellis2mlx](https://github.com/lyonsno/trellis2mlx). Sparse convolutions reportedly ~10x slower than CUDA kernels — [lilting.ch](https://lilting.ch/articles/trellis2-apple-silicon-mps-cuda-free)
- Hunyuan3D 2.1 (Tencent, June 2025): PBR pipeline; VRAM ~10 GB shape, ~21 GB texture, ~29 GB both; install uses CUDA PyTorch (cu124), no MPS guidance — [GitHub Hunyuan3D-2.1](https://github.com/Tencent-Hunyuan/Hunyuan3D-2.1)
- Hunyuan3D 2.1 licence: territory is worldwide excluding the EU, UK and South Korea (use outside territory unlicensed); if MAU of your products exceeds 1M you must request a licence from Tencent (grant at its discretion); must not use outputs to improve other AI models; AUP requires clearly identifying machine-generated content when published — [HF Hunyuan3D-2.1 LICENSE](https://huggingface.co/tencent/Hunyuan3D-2.1/blob/main/LICENSE). Same EU/UK/KR exclusion on other Tencent models — [search summary](https://open.windriver.com/info/uni-license-list/licenses/tencent-hunyuan-3d-2.0-cla.html)
- Hunyuan 3D 3.0 (Sept 2025) is a hosted service (daily free cap), not open weights; Tencent said it plans to open-source "Omni" — [Pandaily](https://pandaily.com/tencent-unveils-hunyuan-3d-3-0-ai-model-tripling-modeling-accuracy-with-free-access), [Notebookcheck](https://www.notebookcheck.net/Tencent-s-new-Hunyuan-3D-3-0-brings-realistic-AI-model-generation-to-developers-and-creators.1116964.0.html)
- TripoSR: MIT, 7.4k stars, ~6 GB VRAM, <0.5 s on A100, CUDA recommended, MPS not mentioned — [GitHub TripoSR](https://github.com/VAST-AI-Research/TripoSR)
- Stable Fast 3D / SPAR3D (Stability): UV-unwrapped textured mesh from one image (512x512 input), delighting, roughness/metallic prediction; Stability Community Licence: free for research and non-commercial, commercial free under US$1M annual revenue, above that an Enterprise licence; outputs/derivatives covered by same threshold; MPS "experimental", requires `PYTORCH_ENABLE_MPS_FALLBACK=1`, higher memory — [HF SPAR3D card](https://huggingface.co/stabilityai/stable-point-aware-3d), [GitHub stable-fast-3d](https://github.com/Stability-AI/stable-fast-3d)
- Meta SAM 3D Objects (Nov 2025): open weights under Meta's custom SAM Licence (royalty-free, commercial use allowed, gated download, termination if you sue Meta); output format not confirmed by my sources — [Meta announcement](https://about.fb.com/news/2025/11/new-sam-models-detect-objects-create-3d-reconstructions/), [Roboflow licence note](https://roboflow.com/model-licenses/segment-anything-3)

### Inferences
- Revenue: if the channel's annual revenue exceeded US$1M, SF3D/SPAR3D would need an Enterprise licence; today that is not a constraint but should be tracked.
- Hunyuan3D: our producers/owner are in India (IST audience window), so the exclusion does not apply to our location, but it makes the model a poor long-term dependency; it also needs CUDA, so it would require cloud GPU (not local-free). Not recommended.
- TRELLIS.2 is the quality leader that runs locally, but 5 minutes per prop at 24 GB peak 18 GB would crowd the machine and conflicts with the renderer; use it as an overnight batch for generic props (generic server, coin stack, drone, shipping crate), and swap RMBG-2.0 for a clean, pre-cut input (or an MIT-licensed matting model) to avoid the NC dependency. Verify DINOv3 licence terms before commercial reliance.
- All AI-generated meshes must be treated as "illustrations": never use for a named real person, company logo/product, or place (owner's rule), and label reconstructions on screen. Prefer real photos/CC0 models for named things.
- Do not claim these meshes are "photoreal"; raw output has holes and baked-lighting artifacts (TRELLIS card notes holes; SF3D does delighting).

### Gaps
- No quality comparison images/benchmarks vs Sketchfab-class models; judgement of "good enough for movie-grade" is unmeasured.
- Hunyuan3D 2.1 on MPS unverified; no results for community Mac ports.
- InstantMesh, Step1X-3D, Direct3D-S2 and other 2025-26 open models not researched (time budget).
- TRELLIS.2 repo's own LICENSE file for third-party components (e.g. nvdiffrast, DINOv3) not read.
- Exact SAM 3D Objects output format and Mac feasibility not found.

---

## 5. Free sources of 3D models, HDRIs and textures (beyond Sketchfab)

### Takeaway
Poly Haven (CC0) and ambientCG are the safe core for HDRIs/PBR textures/models; Smithsonian 3D (CC0, ~2,200-3,600 items) and NASA 3D are best for real-world objects; Kenney and Quaternius give stylised CC0 sets; BlenderKit and Objaverse need per-asset licence filtering.

### Cited Findings
- Poly Haven: all HDRIs, textures and 3D models CC0, commercial use allowed, no attribution required; site text, logos and example renders are not CC0; scraping prohibited without permission; public API at api.polyhaven.com under separate API terms — [Poly Haven licence](https://polyhaven.com/license)
- ambientCG: I could not fetch the licence page (redirected to docs.ambientcg.com); widely known as CC0 but not confirmed here.
- Smithsonian Open Access 3D: CC0, glTF/GLB/OBJ plus Voyager scenes; 2020 launch cited 2,200+ models, a later 3d.si.edu CC0 filter listed 3,589 items; CC0 covers copyright only, some third-party permissions may still apply — [3d.si.edu CC0](https://3d.si.edu/cc0), [CGChannel](https://www.cgchannel.com/2020/03/get-2000-free-3d-models-from-the-smithsonian-collection/), [Smithsonian FAQ](https://dashboard.si.edu/openaccess/faq)
- NASA 3D Resources: free to download and use, GLB/STL/textures, GitHub mirror; still subject to NASA media usage guidelines — [NASA 3D Resources](https://nasa3d.arc.nasa.gov/model), [GitHub nasa/NASA-3D-Resources](https://github.com/nasa/NASA-3D-Resources)
- Kenney: public domain CC0, commercial OK, attribution not required; Quaternius CC0 per secondary guides (a "no reselling the assets" note is not standard CC0, verify); BlenderKit has two licences, Royalty-Free (no reselling raw assets) and CC0 — filter to CC0 — [Kenney support](https://kenney.nl/support), [cinevva guide](https://app.cinevva.com/guides/game-asset-licenses.html)
- Objaverse(-XL): dataset licensed ODC-By; each object has its own licence; Objaverse 1.0 is mostly CC BY with some CC0; Sketchfab CC BY-NC objects are non-commercial; Objaverse was criticised for poor creator credit — [HF objaverse-xl](https://huggingface.co/datasets/allenai/objaverse-xl), [Flipped Normals critique](https://blog.flippednormals.com/objaverse-raises-concerns-about-ethics-of-scraping-3d-content/)

### Inferences
- Objaverse is a licensing minefield for a monetised channel (attribution per model, NC filtering); prefer Poly Haven/Smithsonian/NASA/Kenney/Quaternius and keep Sketchfab CC0/CC BY with a credits file.
- Poly Haven API terms differ from CC0 asset terms: don't bulk-scrape; download only the assets we use, via the documented API.

### Gaps
- ambientCG licence page and asset counts, Poly Haven asset counts, Quaternius's own licence page, BlenderKit's licence page not fetched.
- NASA: whether NASA 3D models carry any logo/insignia restriction (the NASA meatball/worm are not public domain) must be checked per asset.

---

## 6. Free real imagery beyond Wikimedia Commons (people, companies, places)

### Takeaway
Copyright-free is not the same as cleared for a monetised video: US government sources (NASA, Library of Congress, Smithsonian) are strong, but privacy/publicity and trademark rules still apply to named real people and brands; always keep per-image credit and licence records.

### Cited Findings
- NASA media may generally be used editorially; commercial uses must not imply NASA endorsement; identifiable people in NASA media may have privacy/publicity rights; current astronauts/employees' names/likenesses can't be used on commercial products, ads or promotional material; NASA logos (Meatball, Worm) are not public domain; some images are third-party copyrighted and marked — [NASA images and media guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/)
- Library of Congress: "no known restrictions" is a collection-level statement and covers copyright only; privacy and publicity rights may still apply; the Library does not grant or deny permission; many LOC images also on Flickr Commons and Wikimedia Commons — [LOC Detroit Publishing rights page](https://www.loc.gov/collections/detroit-publishing-company/about-this-collection/rights-and-access/), [LOC Flickr FAQ](https://wwws.loc.gov/rr/print/flickr_pilot_faq.html), [Flickr Commons usage](https://flickr.com/commons/usage/)
- Smithsonian Open Access: CC0, ~2.8 million public-domain images per a general roundup (not primary) — [Digital Trends](https://www.digitaltrends.com/photography/where-to-download-public-domain-images/); the si.edu Open Access page returned 403, so use [Smithsonian FAQ](https://dashboard.si.edu/openaccess/faq)
- Aggregators and CC0 stock: Flickr Commons, NYPL, British Library, Snappygoat, StockSnap (CC0), Pexels — [Digital Trends](https://www.digitaltrends.com/photography/where-to-download-public-domain-images/), [Wikimedia Meta list](https://meta.wikimedia.org/wiki/Free_image_resources)
- Unsplash: its own Unsplash licence (not CC0) since 2017: commercial use allowed, no attribution required, bars building competing services; one unverified claim of 2026 AI-image rules — [Unsplash terms](https://unsplash.com/terms), [licenseorg](https://licenseorg.com/blog/unsplash-license-attribution-required)

### Inferences
- For named people in a business/tech explainer, editorial fair use of a Commons or government photo with on-screen credit is the pattern we already follow; extend it with LOC/Smithsonian/NASA/US-government (DoD/DVIDS-type) imagery, but keep the story editorial (not implying endorsement).
- Company logos/products: treat as trademarked; use only descriptively; use official press-kit images when the company's terms allow, and record the terms. I found no source on this and have not verified any press-kit licences.
- Stock sites (Pexels/Unsplash/Pixabay) are for generic scenes only (already used by Real Footage style), never as the subject of a claim.

### Gaps
- US federal "works of the US government" rule, DVIDS and Openverse (CC search) not confirmed by a primary source in this session.
- Press-kit/brand-asset policies for specific companies not researched.
- Right-of-publicity limits for identifiable people in monetised commentary not researched; ask a lawyer for any gray case.

---

## Summary recommendations (for the report writer)

1. Keep our headless-Chrome frame pipeline; add GSAP (now free) for DOM/SVG kinetic text and transitions, Lottie for stock icons, and port selected HyperFrames registry blocks (Apache-2.0) after per-block licence check. Remotion is free for us (up to 3 people) but source-available; not worth switching.
2. For the "modern, movie-grade" 3D look: upgrade three.js to r18x, use HDRI + PBR from Poly Haven/ambientCG, ACES/AgX, SSAO/bloom/DoF, and optionally render hero shots with three-gpu-pathtracer (MIT). Blender 5 Cycles/Metal is the quality ceiling as an optional hero-shot renderer.
3. Models: Smithsonian 3D, NASA 3D, Poly Haven, Kenney, Quaternius first; Sketchfab CC0/CC BY with credits; TRELLIS.2 via the Mac port only for generic props and only after removing the CC BY-NC RMBG-2.0 dependency; avoid Hunyuan3D (EU/UK/KR exclusion, CUDA) and avoid Objaverse as a bulk source.
4. Splats (Spark 2.0) for real places only with a verified licence; otherwise use real photos (LOC, NASA, Smithsonian, Commons) with credits.
5. Never use AI-generated imagery for named real people, companies or places; label reconstructions.
