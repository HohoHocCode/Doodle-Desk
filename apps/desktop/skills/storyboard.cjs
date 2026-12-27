const { withMotion } = require("../timeline.cjs")
const { mediaName } = require("../projects.cjs")
const { installRuntime } = require("../agent-skills.cjs")

const safe = (text) =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
const round = (v) => Math.round(v * 1000) / 1000
const CAPTION_PRESET_RE = /^[a-z0-9-]+$/

async function compose(photos, o, dir, voiceoverAsset) {
  const lines = o.text
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean)
  if (!lines.length || lines.length > 2 || lines.some((s) => s.length > 100))
    throw Error(
      "Enter a call to action and an optional headline above it, up to 100 characters per line."
    )
  const duration = round(o.target)
  if (!photos.length || duration < photos.length * 0.4 || duration > 3600)
    throw Error(
      "Allow at least 0.4 seconds per photo and up to one hour in total."
    )
  const [w, h] =
    o.format === "16:9"
      ? [1920, 1080]
      : o.format === "1:1"
        ? [1080, 1080]
        : [1080, 1920]
  const layers = [],
    motion = [],
    mapping = [],
    headExtras = [],
    bodyExtras = []
  const captionPreset =
    typeof o.captionPreset === "string" &&
    o.captionPreset &&
    o.captionPreset !== "none" &&
    CAPTION_PRESET_RE.test(o.captionPreset)
      ? o.captionPreset
      : ""
  if (captionPreset && dir) {
    await installRuntime(dir, "captions")
    headExtras.push('<link rel="stylesheet" href="lib/captions.css">')
  }
  const useDoodle = Boolean(o.doodle && dir)
  if (useDoodle) {
    await installRuntime(dir, "rough")
    headExtras.push('<script src="lib/rough.js"></script>')
  }

  const weights = photos.map((_, i) => o.weights?.[i] ?? 1)
  if (weights.some((n) => !Number.isFinite(n) || n <= 0 || n > 3600))
    throw Error("Check shot lengths.")
  const total = weights.reduce((a, b) => a + b, 0)
  let start = 0,
    sum = 0,
    cutoutCount = 0
  for (const [i, photo] of photos.entries()) {
    if (
      !mediaName.test(photo.media) ||
      photo.reference ||
      !photo.mime.startsWith("image/")
    )
      throw Error("Use local product photos.")
    sum += weights[i]
    const len = round(round((duration * sum) / total) - start)
    if (len < 0.1) throw Error("Allow at least 0.1 seconds per shot.")
    const isCutout =
      Boolean(photo.cutout) ||
      /-cutout\.png$/i.test(photo.name || "")
    if (isCutout) cutoutCount++
    const domId = "product-" + i
    const zoom = 1 + o.strength / 1000
    const floatY = isCutout ? (i % 2 ? -14 : 14) : 0
    const keyframes = [
      { at: 0, x: 0, y: floatY, scale: i % 2 ? zoom : 1 },
      { at: len, x: 0, y: -floatY, scale: i % 2 ? 1 : zoom },
    ]
    motion.push({ domId, start, duration: len, keyframes })
    mapping.push({ media: photo.media, from: 0, len })
    const shadow = isCutout
      ? ";filter:drop-shadow(0 36px 46px rgba(0,0,0,0.52))"
      : ""
    layers.push(
      `<img class="clip" id="${domId}" data-start="${start}" data-duration="${len}" data-track-index="0" data-desk-motion='${JSON.stringify(keyframes)}' src="assets/${photo.media}" style="position:absolute;left:5%;top:19%;width:90%;height:62%;object-fit:contain;z-index:2${shadow}">`
    )
    start = round(start + len)
  }
  const cue = Math.min(2, duration / 2)
  function wordsMarkup(text) {
    if (!captionPreset) return safe(text)
    return text
      .split(/\s+/)
      .filter(Boolean)
      .map(
        (word, idx, arr) =>
          `<span class="word ${idx === arr.length - 1 ? "word-being-narrated" : "word-already-narrated"}">${safe(word)}</span>`
      )
      .join(" ")
  }
  function label(text, cta) {
    const size = Math.min(
      cta ? 58 : 74,
      Math.floor(Math.sqrt((w * h * 0.12) / text.length)),
      Math.floor((w * 0.8) / Math.min(20, text.length))
    )
    const presetClass = captionPreset ? " cap-" + captionPreset : ""
    const zIndex = !cta && cutoutCount ? 1 : 3
    return `<div class="clip${presetClass}" id="${cta ? "cta" : "headline"}" data-start="${cta ? round(duration - cue) : 0}" data-duration="${cta ? cue : Math.min(3, duration / 2)}" data-track-index="1" style="position:absolute;left:8%;width:84%;${cta ? "bottom" : "top"}:6%;z-index:${zIndex};text-align:center;overflow-wrap:anywhere;font:700 ${size}px/1.12 system-ui;color:${cta ? o.color : "#fff"}">${wordsMarkup(text)}</div>`
  }
  if (lines.length === 2) layers.push(label(lines[0], false))
  layers.push(label(lines.at(-1), true))

  if (useDoodle) {
    layers.push(
      `<svg class="clip" id="doodle-accent" data-start="${round(duration - cue)}" data-duration="${cue}" data-track-index="2" viewBox="0 0 ${w} ${h}" style="position:absolute;inset:0;width:100%;height:100%;z-index:4;pointer-events:none"></svg>`
    )
    const y = Math.round(h * 0.955)
    bodyExtras.push(
      `<script>(function(){if(!window.rough)return;var svg=document.getElementById("doodle-accent");if(!svg)return;var rc=rough.svg(svg);svg.appendChild(rc.line(${Math.round(w * 0.24)},${y},${Math.round(w * 0.76)},${y},{seed:42,stroke:${JSON.stringify(o.color)},strokeWidth:6,roughness:1.6}));})()</script>`
    )
  }

  if (voiceoverAsset && mediaName.test(voiceoverAsset.media)) {
    const voLen = round(Math.min(duration, voiceoverAsset.duration || duration))
    layers.push(
      `<audio class="clip" id="voiceover" data-start="0" data-duration="${voLen}" data-track-index="3" src="assets/${voiceoverAsset.media}"></audio>`
    )
  }

  const bg = cutoutCount
    ? `radial-gradient(ellipse at 50% 42%,${o.color}33,#232635 45%,#0e1017 86%)`
    : "radial-gradient(ellipse at center,#353946,#101117 78%)"
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0;background:#101117}</style>${headExtras.join("")}</head><body><div id="stage" data-composition-id="product" data-start="0" data-width="${w}" data-height="${h}" data-duration="${duration}" style="position:relative;overflow:hidden;width:${w}px;height:${h}px;background:${bg}">${layers.join("")}</div>${bodyExtras.join("")}</body></html>`
  const notes = [
    photos.length + " photos · " + duration + "s · " + w + " × " + h,
    ...(cutoutCount
      ? [cutoutCount + " transparent product cutout(s) with studio depth & shadow."]
      : []),
    ...(captionPreset ? ["Caption style · " + captionPreset] : []),
    ...(useDoodle ? ["Hand-drawn Rough.js CTA accent."] : []),
    ...(voiceoverAsset ? ["Local voiceover narration attached."] : []),
    "Edit photo motion and copy on the timeline.",
  ]
  return {
    html: withMotion(html, motion),
    mapping,
    notes,
  }
}
module.exports = { compose }
