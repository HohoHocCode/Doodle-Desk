const { join } = require("node:path")
const fs = require("node:fs/promises")
const { assembly, time, clamp } = require("./assembly.cjs")
const { track, avg } = require("./analysis.cjs")
const { processEffect } = require("./effects.cjs")
const { report } = require("./reports.cjs")
const { catalog } = require("./registry.cjs")
const escape = (v) =>
  String(v)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
const reports = [10, 12, 46, 48, 49, 50]
const pairs = [4, 7, 9, 17, 33, 38, 39, 40]
const speech = [3, 8, 22, 47]
function rampMap(a, duration, strength) {
  const speeds = Array.from(
    { length: 9 },
    (_, i) => 1 + Math.sin((Math.PI * i) / 8) * strength
  )
  const total = speeds.reduce((sum, v) => sum + 1 / v, 0)
  return speeds.map((speed, i) => {
    const len = duration / (speed * total)
    return {
      from: a.start + (i * a.duration) / 9,
      len,
      rate: a.duration / 9 / len,
      media: a.asset.media,
    }
  })
}
function phrases(words) {
  const groups = []
  for (const w of words) {
    if (
      !groups.length ||
      groups.at(-1).length >= 6 ||
      /[.!?。]$/.test(groups.at(-1).at(-1).text)
    )
      groups.push([])
    groups.at(-1).push(w)
  }
  return groups
}
async function build({ a, b, dir, o, record, signal }) {
  const { id, color } = o,
    s = o.strength / 100,
    text = o.text.trim()
  if (reports.includes(id)) return report(a, id, record, signal)
  if (pairs.includes(id) && !b) throw Error("Select a second source.")
  if (speech.includes(id) && !a.words.length)
    throw Error("Transcribe the original first or import timed subtitles.")
  if ([8, 13, 17, 19, 20, 21, 24, 28, 30, 43, 44, 45].includes(id) && !text)
    throw Error("Add the required text.")
  if (
    !a.width &&
    [
      4, 5, 7, 9, 17, 23, 24, 25, 26, 27, 29, 31, 32, 33, 34, 35, 39, 41, 42,
      44,
    ].includes(id)
  )
    throw Error("Choose video footage.")
  const notes = []
  const vertical =
    (id === 44 && !!o.format) ||
    [41, 42].includes(id) ||
    o.director?.includes("vertical")
  const [w, h] = vertical
    ? o.format === "1:1"
      ? [1080, 1080]
      : o.format === "16:9"
        ? [1920, 1080]
        : [1080, 1920]
    : [a.width || 1280, a.height || 720]
  const scale = Math.min(w, h) / 540
  const layers = []
  let counter = 0
  const css = []
  function layer(tag, start, len, track, style, content = "", attrs = "") {
    if (len < 0.001) return
    layers.push(
      "<" +
        tag +
        ' class="clip" id="desk' +
        ++counter +
        '" data-start="' +
        time(start) +
        '" data-duration="' +
        time(len) +
        '" data-track-index="' +
        track +
        '" style="position:absolute;' +
        style +
        '" ' +
        attrs +
        ">" +
        content +
        "</" +
        tag +
        ">"
    )
  }
  const caption = (str, at, len, top = 72, extra = "", track = 3) =>
    layer(
      "div",
      at,
      len,
      track,
      "top:" +
        top +
        "%;left:6%;width:88%;font:bold " +
        Math.round(32 * scale) +
        "px system-ui;text-align:center;overflow-wrap:anywhere;color:" +
        color +
        ";text-shadow:0 2px 6px #000;" +
        extra,
      escape(str)
    )
  const media = (
    item,
    at,
    len,
    offset,
    track = 0,
    style = "",
    muted = false,
    file = "",
    audio = false
  ) => {
    const tag = audio || !item.width ? "audio" : "video"
    layer(
      tag,
      at,
      len,
      track,
      "inset:0;width:100%;height:100%;object-fit:cover;" + style,
      "",
      'src="' +
        escape(file || "assets/" + item.asset.media) +
        '" data-media-start="' +
        time(offset) +
        '" playsinline ' +
        (muted ? 'muted data-volume="0"' : "")
    )
  }
  let shots = assembly(a, b, o, notes)
  if (o.director)
    await require("./director.cjs").direct(a, shots, o, dir, notes, signal)
  if ([25, 26, 31, 32, 33, 34, 35, 36, 37, 38, 40].includes(id)) {
    await fs.mkdir(join(dir, "edit"), { recursive: true })
    const effect = await processEffect(a, b, o, dir, signal, notes)
    shots = [{ ...effect, from: a.start, offset: 0 }]
  }
  if (shots.length > 1200)
    throw Error("More than 1,200 cuts. Select a shorter range.")
  let duration = 0
  for (const [i, r] of shots.entries()) {
    const frame = a.f.find((v) => v.time >= r.from)
    const x = id === 29 ? o.x : 100 * (frame?.x ?? 0.5),
      y = id === 29 ? o.y : 100 * (frame?.y ?? 0.5)
    const zoom = id === 29 ? 1 + s : r.zoom || 1
    let motion = ""
    if ((vertical || id === 23) && a.width) {
      let cx = 0.5,
        cy = 0.5
      const positions = a.f
        .filter((f) => f.time >= r.from && f.time < r.from + r.len)
        .map((f) => {
          const amount = f.change < 1 ? 0 : 0.28
          cx += amount * (f.x - cx)
          cy += amount * (f.y - cy)
          const phase = (f.time - r.from) / r.len
          const scale =
            id === 23
              ? ";transform:scale(" +
                time(1 + Math.sin(Math.PI * phase) * s * 0.38) +
                ")"
              : ""
          return (
            time(100 * phase) +
            "%{object-position:" +
            time(cx * 100) +
            "% " +
            time(cy * 100) +
            "%;transform-origin:" +
            time(cx * 100) +
            "% " +
            time(cy * 100) +
            "%" +
            scale +
            "}"
          )
        })
      if (positions.length) {
        css.push(
          "@keyframes follow" +
            i +
            "{" +
            positions.join("") +
            "100%{object-position:" +
            time(cx * 100) +
            "% " +
            time(cy * 100) +
            "%;transform:scale(1)}}"
        )
        motion =
          "animation:follow" +
          i +
          " " +
          r.len +
          "s linear " +
          duration +
          "s both;"
      }
    }
    const style =
      motion +
      "transform-origin:" +
      time(x) +
      "% " +
      time(y) +
      "%;transform:scale(" +
      zoom +
      ");object-position:" +
      time(x) +
      "% " +
      time(y) +
      "%;"
    if (id === 27) {
      const fade = Math.min(0.45 * s + 0.03, r.len * 0.4)
      css.push(
        "@keyframes fade" +
          i +
          "{0%,100%{opacity:0}" +
          (fade / r.len) * 100 +
          "%," +
          (100 - (fade / r.len) * 100) +
          "%{opacity:1}}"
      )
    }
    media(
      r.source || a,
      duration,
      r.len,
      r.offset ?? r.from,
      0,
      style +
        (id === 27
          ? "animation:fade" + i + " " + r.len + "s linear both;"
          : ""),
      id === 7 || id === 39,
      r.file
    )
    duration += r.len
  }
  duration = time(duration)
  if (id === 7) media(a, 0, duration, a.start, 1, "", false, "", true)
  if (id === 39)
    media(b, 0, Math.min(duration, b.duration), b.start, 1, "", false, "", true)
  if (id === 9 || id === 17) {
    const len = Math.min(b.duration, duration * 0.38)
    const at = Math.min(
      duration - len,
      (a.quiet[0]?.start ?? a.start + duration * 0.35) - a.start
    )
    if (b.asset.mime.startsWith("image/"))
      layer(
        "img",
        at,
        len,
        2,
        "inset:0;width:100%;height:100%;object-fit:cover",
        "",
        'src="assets/' + b.asset.media + '"'
      )
    else media(b, at, len, b.start, 2, "", true)
    notes.push("Cutaway at " + time(at) + "s. Main sound continues.")
  }
  if ([17, 30, 43, 45].includes(id)) {
    const [name, sub] = text.split("\n")
    const font =
      o.format === "Serif"
        ? "Georgia"
        : o.format === "Mono"
          ? "monospace"
          : "system-ui"
    caption(
      name,
      0,
      id === 45 ? duration : Math.min(4, duration),
      id === 45 ? 5 : 68,
      "width:72%;text-align:left;font-family:" +
        font +
        ";font-size:" +
        Math.round((id === 45 ? 19 : 32) * scale) +
        "px"
    )
    if (sub)
      caption(
        sub,
        0,
        Math.min(4, duration),
        78,
        "color:white;text-align:left;font-size:" +
          Math.round(21 * scale) +
          "px",
        4
      )
  }
  if ([19, 20, 44].includes(id)) {
    const len = Math.min(duration, 1 + 3 * s)
    const cue =
      id === 20
        ? a.quiet.findLast((q) => q.start - a.start > duration * 0.55)?.start
        : undefined
    const at =
      cue === undefined
        ? duration - len
        : Math.min(cue - a.start, duration - len)
    caption(
      text.split("\n").at(-1),
      at,
      duration - at,
      74,
      "background:#101018cc;border-radius:8px;padding:1% 0"
    )
    if (id === 44 && text.includes("\n"))
      caption(text.split("\n")[0], 0, Math.min(2, at), 12)
  }
  if (id === 21) {
    const words = text.split(/\s+/)
    const step = duration / words.length
    css.push(
      "@keyframes typein{from{transform:translateY(18px) scale(.8);opacity:.1}to{transform:none;opacity:1}}"
    )
    words.forEach((v, i) =>
      caption(
        v,
        i * step,
        step,
        42,
        "font-size:" +
          Math.round(54 * scale) +
          "px;animation:typein " +
          Math.min(step / 2, 0.25) +
          "s ease-out both"
      )
    )
  }
  if (o.director?.includes("captions")) {
    let at = 0
    for (const r of shots) {
      for (const g of phrases(
        a.words.filter((w) => w.start >= r.from && w.end <= r.from + r.len)
      )) {
        caption(
          g.map((w) => w.text).join(" "),
          at + g[0].start - r.from,
          g.at(-1).end - g[0].start,
          74
        )
      }
      at += r.len
    }
  }
  if (id === 22 || id === 47) {
    const groups = phrases(a.words)
    const lines = text ? text.split("\n") : []
    if (id === 47 && !lines.length)
      lines.push(
        ...(await require("./translate.cjs").translate(
          groups.map((g) => g.map((w) => w.text).join(" ")),
          o.format,
          signal
        ))
      )
    if (id === 47 && lines.length !== groups.length)
      throw Error(
        "Enter " +
          groups.length +
          " translated lines, one per phrase, or leave blank to translate locally."
      )
    for (const [i, g] of groups.entries()) {
      const at = g[0].start - a.start,
        len = g.at(-1).end - g[0].start
      caption(
        id === 47 ? lines[i] : g.map((w) => w.text).join(" "),
        at,
        len,
        74,
        "color:#fff;font-size:" + Math.round(24 * scale) + "px"
      )
      if (id === 22)
        for (const word of g)
          caption(
            word.text,
            word.start - a.start,
            word.end - word.start,
            61,
            "",
            4
          )
    }
    notes.push(
      groups.length +
        " timed phrases. Use timeline subtitle export to save them."
    )
  }
  if (id === 24) {
    const points = track(a, o.x / 100, o.y / 100)
    for (const p of points)
      if (!p.lost)
        caption(
          text,
          p.time - a.start,
          Math.min(a.dt, a.end - p.time),
          clamp(p.y * 100 - 6, 1, 90),
          "left:" +
            clamp(p.x * 100 - 15, 0, 70) +
            "%;width:30%;font-size:" +
            Math.round(20 * scale) +
            "px"
        )
    notes.push(
      points.filter((p) => p.lost).length +
        " low-confidence tracking points omitted."
    )
  }
  if (id === 28) {
    const values = text.split(",").map(Number)
    if (
      values.length > 10 ||
      values.some((v) => !Number.isFinite(v) || v < 0) ||
      !Math.max(...values)
    )
      throw Error("Enter up to 10 nonnegative values with a positive maximum.")
    css.push(
      "@keyframes rise{from{transform:scaleX(0)}to{transform:scaleX(1)}}"
    )
    values.forEach((v, i) => {
      const at = (i * duration * 0.4) / values.length,
        top = 12 + (i * 76) / values.length
      layer(
        "div",
        at,
        duration - at,
        2 + i,
        "top:" +
          top +
          "%;left:8%;width:" +
          (66 * v) / Math.max(...values) +
          "%;height:" +
          Math.min(8, 56 / values.length) +
          "%;background:" +
          color +
          ";transform-origin:left;animation:rise .4s ease-out both"
      )
      caption(
        String(v),
        at,
        duration - at,
        top,
        "left:76%;width:20%;font-size:" + Math.round(23 * scale) + "px",
        14 + i
      )
    })
  }
  if (id === 29)
    layer(
      "div",
      0,
      duration,
      2,
      "left:" +
        clamp(o.x - 8, 0, 84) +
        "%;top:" +
        clamp(o.y - 6, 0, 88) +
        "%;width:16%;height:12%;border:3px solid " +
        color +
        ";border-radius:10px"
    )
  notes.unshift(
    shots.length + " source segments · " + duration + "s · " + w + " × " + h
  )
  const html =
    '<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0;background:#15151d}' +
    css.join("") +
    '</style></head><body><div id="stage" data-composition-id="desk" data-width="' +
    w +
    '" data-height="' +
    h +
    '" data-start="0" data-duration="' +
    duration +
    '" style="position:relative;overflow:hidden;width:' +
    w +
    "px;height:" +
    h +
    'px">' +
    layers.join("") +
    "</div></body></html>"
  return {
    html,
    notes: notes.slice(0, 100),
    mapping:
      id === 26
        ? rampMap(a, duration, s)
        : shots.map(({ from, len, source }) => ({
            from,
            len,
            media: (source || a).asset.media,
          })),
  }
}
module.exports = { build, pairs, speech, reports, phrases }
