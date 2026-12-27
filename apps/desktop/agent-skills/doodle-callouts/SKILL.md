---
name: doodle-callouts
description: Draw deterministic hand-sketched underlines, circles, arrows, and product callout annotations using bundled offline Rough.js.
---

# Doodle Callouts with Rough.js (Doodle Desk Native)

Use this skill to add crisp, hand-drawn sketch annotations (circles, underlines, pointer arrows, framed callouts) over product photography, UI demos, or explainer scenes.

## Setup (100% Offline)

Install the bundled Rough.js runtime into the current video directory:

```bash
node "<creative-tools>" <analysis-folder> runtime rough
```

Then load it in `index.html`:

```html
<script src="lib/rough.js"></script>
```

## Determinism Rule (Critical for HyperFrames)

Rough.js uses randomness by default. **Always pass a fixed integer `seed`** (e.g. `seed: 42`) so every rendered frame is identical and never jitters unpredictably:

```html
<svg id="doodle-callout" class="clip" data-start="1.0" data-duration="3.5" data-track-index="2"
     viewBox="0 0 1080 1920" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none"></svg>
<script>
  const svg = document.getElementById("doodle-callout");
  const rc = rough.svg(svg);
  const circle = rc.ellipse(540, 860, 520, 340, {
    seed: 42,
    stroke: "#ffd451",
    strokeWidth: 7,
    roughness: 1.8,
  });
  svg.appendChild(circle);
</script>
```

## Progressive Draw-On Animation

Animate `stroke-dashoffset` via a CSS `@keyframes` rule or HyperFrames timeline using `path.getTotalLength()` so the doodle smoothly sketches itself onto the frame during the first 0.5s of the clip.
