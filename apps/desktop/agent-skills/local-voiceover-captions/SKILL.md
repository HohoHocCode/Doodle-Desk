---
name: local-voiceover-captions
description: Generate offline zero-credit narration with Kokoro TTS, style kinetic captions with PyCaps CSS presets, and target social platform presets.
---

# Local Voiceover & Kinetic Captions (Doodle Desk Native)

Use this skill to narrate product ads, explainers, or social reels completely locally without paid API keys, and pair the narration with stylized CSS captions.

## 1. Generate a Local Voiceover

Run the bundled local voiceover tool (powered by Kokoro-82M ONNX on first use):

```bash
node "<creative-tools>" <analysis-folder> voiceover "Meet the new everyday carry. Lightweight, waterproof, built to last." af_heart
```

Available voices: `af_heart` (warm female), `af_bella`, `af_nova`, `am_adam` (crisp male), `am_michael`, `bf_emma` (British female), `bm_george` (British male).
The command saves a `.wav` file into `assets/` and returns `{ media, duration }`. Add it to the stage as `<audio class="clip" id="voiceover" data-start="0" data-duration="..." data-track-index="3" src="assets/..."></audio>`.

## 2. Apply PyCaps-Inspired CSS Caption Presets

Install the offline caption stylesheet into the video directory:

```bash
node "<creative-tools>" <analysis-folder> runtime captions
```

Link `<link rel="stylesheet" href="lib/captions.css">` and wrap caption words with one of the 11 presets (`cap-classic`, `cap-default`, `cap-explosive`, `cap-fast`, `cap-hype`, `cap-line-focus`, `cap-minimalist`, `cap-neo-minimal`, `cap-retro-gaming`, `cap-vibrant`, `cap-word-focus`):

```html
<div class="clip cap-hype" id="cap-1" data-start="0" data-duration="2.4" data-track-index="4"
     style="position:absolute;left:8%;width:84%;bottom:12%;text-align:center">
  <span class="word word-already-narrated">Meet</span>
  <span class="word word-being-narrated">everyday</span>
  <span class="word">carry</span>
</div>
```

## 3. Platform Safe Zones & Presets

Inspect available platform targets (`reels`, `tiktok`, `shorts`, `youtube`, `linkedin`, `x`, `podcast`, `audiogram`):

```bash
node "<creative-tools>" <analysis-folder> presets
```

For 9:16 Reels/TikTok/Shorts, keep captions above the bottom 18% UI chrome and inside 6% horizontal safe margins.
