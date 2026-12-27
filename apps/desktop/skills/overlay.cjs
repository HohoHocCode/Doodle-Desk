const fs = require("node:fs/promises")
const { join } = require("node:path")
const { randomUUID } = require("node:crypto")
const { freeze } = require("../history.cjs")
const { clone, inspectComposition } = require("../projects.cjs")

// Build a separate preview from the current document without serializing the
// rest of the DOM. The original timing, scripts and hand adjustments survive.
async function overlay(record, dir, o) {
  const source = await fs.readFile(join(record.dir, "index.html"), "utf8")
  const info = await inspectComposition(record, source)
  if (!info) throw Error("Create a playable cut before adding a layer.")
  if (!o.text.trim()) throw Error("Enter the text for this layer.")
  const html = await freeze(record.dir, source)
  for (const name of new Set(
    html.match(/Versions\/Media\/[a-f0-9]{64}\.\w+/g) || []
  )) {
    await fs.mkdir(join(dir, "Versions", "Media"), { recursive: true })
    await clone(join(record.dir, name), join(dir, name))
  }
  const { parse } = await import("parse5")
  let stage,
    track = 0
  function visit(node) {
    for (const attr of node.attrs || []) {
      if (attr.name === "data-composition-id" && !stage) stage = node
      if (attr.name === "data-track-index" && Number.isFinite(+attr.value))
        track = Math.max(track, +attr.value + 1)
    }
    node.childNodes?.forEach(visit)
  }
  visit(parse(html, { sourceCodeLocationInfo: true }))
  const pos = stage.sourceCodeLocation.endTag.startOffset
  const { duration, width, height } = info
  const len = Math.min(duration, o.id === 45 ? duration : o.id === 20 ? 2 : 4)
  const at = o.id === 20 ? duration - len : 0
  const top = o.id === 45 ? 5 : o.id === 20 ? 78 : 65
  const font =
    o.id === 45 && o.format === "Serif"
      ? "Georgia"
      : o.id === 45 && o.format === "Mono"
        ? "monospace"
        : "system-ui"
  const size = Math.round(
    Math.min(width, height) * (o.id === 45 ? 0.035 : 0.055)
  )
  const text = o.text
    .trim()
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
  const layer = `<div class="clip" id="layer-${randomUUID()}" data-start="${at}" data-duration="${len}" data-track-index="${track}" style="position:absolute;top:${top}%;left:6%;width:88%;font:700 ${size}px/1.15 ${font};white-space:pre-line;overflow-wrap:anywhere;text-shadow:0 2px 8px black;color:${o.color}">${text}</div>`
  return {
    html: html.slice(0, pos) + layer + html.slice(pos),
    notes: ["Added a layer to a copy of the current cut."],
    mapping: [],
  }
}
module.exports = { overlay }
