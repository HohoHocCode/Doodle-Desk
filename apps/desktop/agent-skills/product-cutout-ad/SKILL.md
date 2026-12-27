---
name: product-cutout-ad
description: Animate transparent product PNG cutouts over studio backdrops with floating motion, drop shadows, parallax, and typography layered behind the product.
---

# Product Cutout Ad (Doodle Desk Native)

Use this skill when the user provides product photos (especially transparent `-cutout.png` cutouts created with Doodle Desk's local **Cut out product** tool) and wants a studio-grade vertical (9:16), square (1:1), or landscape (16:9) product advertisement.

## Core Principles

1. **Depth stacking (3 visual planes):**
   - **Backplane:** Rich radial or mesh studio backdrop matching the product's dominant palette (`data-track-index="0"`).
   - **Midplane typography (optional):** Oversized bold display headline behind the product cutout (`z-index: 1`, `data-track-index="1"`), slightly muted or high-contrast so the product overlaps its lower third.
   - **Hero cutout plane:** `<img class="clip" ...>` with `filter: drop-shadow(0 36px 48px rgba(0,0,0,0.45))` (`z-index: 2`, `data-track-index="2"`) so the transparent silhouette pops off the background.
   - **Foreground CTA / callouts:** Crisp call-to-action pill or kinetic caption in the final 2 seconds (`z-index: 3`, `data-track-index="3"`), kept inside a 6% safe margin.

2. **Deterministic floating & push-pull motion:**
   - Alternate gentle push (`scale: 1 -> 1.06`) and pull (`scale: 1.06 -> 1`) using `data-desk-motion` keyframes or HyperFrames paused timelines so every clip remains directly editable on Doodle Desk's timeline.
   - Pair scale motion with a subtle vertical float (`translateY`) of 12-20px.

3. **Editing hygiene:**
   - Never fabricate product claims or use reference media as output unless explicitly requested.
   - Keep every image and text layer annotated with `class="clip"`, unique `id`, `data-start`, `data-duration`, and `data-track-index`.
   - Always run `validate` and visually inspect `hyperframes snapshot` frames before finishing.
