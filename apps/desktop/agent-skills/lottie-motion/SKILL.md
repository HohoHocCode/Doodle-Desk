---
name: lottie-motion
description: Embed and deterministically frame-seek Lottie vector animations inside HyperFrames compositions using bundled offline lottie-web.
---

# Deterministic Lottie Motion (Doodle Desk Native)

Use this skill when adding vector motion badges, animated icons, kinetic UI elements, or JSON Lottie assets into a Doodle Desk composition.

## Setup (100% Offline)

Copy the bundled `lottie.min.js` runtime into the video directory:

```bash
node "<creative-tools>" <analysis-folder> runtime lottie
```

Include `<script src="lib/lottie.min.js"></script>` in `index.html`.

## Deterministic Frame Seeking

Never let Lottie autoplay on wall-clock time (`autoplay: false`). Instead, drive `goToAndStop(frame, true)` from the composition's current time or a paused HyperFrames timeline:

```js
const anim = lottie.loadAnimation({
  container: document.getElementById("badge"),
  renderer: "svg",
  loop: false,
  autoplay: false,
  animationData: badgeJson,
});
window.__timelines = window.__timelines || [];
window.__timelines.push({
  seek(time) {
    const local = Math.max(0, Math.min(1, (time - 1.0) / 2.5));
    anim.goToAndStop(local * Math.max(0, anim.totalFrames - 1), true);
  },
});
```

Keep the container annotated with `class="clip"`, unique `id`, `data-start`, `data-duration`, and `data-track-index`.
