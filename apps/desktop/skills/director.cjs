const { run, avg } = require("./analysis.cjs")
const { time, clamp } = require("./assembly.cjs")
const { join } = require("node:path")
const fs = require("node:fs/promises")
async function direct(a, shots, o, dir, notes, signal) {
  const modes = o.director
  if (
    !Array.isArray(modes) ||
    ![1, 2, 6, 16].includes(o.id) ||
    modes.some((m) => !["voice", "balance", "vertical", "captions"].includes(m))
  )
    throw Error("Invalid Director settings.")
  if (o.keepEnd || o.keepStart) {
    const { keepStart: from, keepEnd: end } = o
    if (
      !Number.isFinite(from) ||
      !Number.isFinite(end) ||
      from < a.start ||
      end > a.end ||
      end <= from
    )
      throw Error("Protect a range inside your selected footage.")
    const merged = []
    for (const shot of [...shots, { from, len: end - from }].sort(
      (a, b) => a.from - b.from
    )) {
      const last = merged.at(-1)
      if (last && shot.from < last.from + last.len)
        last.len = Math.max(last.len, shot.from + shot.len - last.from)
      else merged.push(shot)
    }
    shots.splice(0, shots.length, ...merged)
    notes.push("Protected " + from + "–" + end + "s of the source.")
  }
  const vf = [],
    af = []
  if (modes.includes("balance") && a.width) {
    const brightness = time(clamp((126 - avg(a.rgb)) / 255, -0.18, 0.18))
    vf.push("eq=brightness=" + brightness + ":contrast=1.04")
    notes.push(
      "Exposure correction " +
        brightness +
        " · sampled mean luminance " +
        Math.round(avg(a.rgb))
    )
  }
  if (modes.includes("voice") && a.hasAudio) {
    af.push(
      "highpass=f=75",
      "afftdn=nr=9",
      "acompressor=threshold=0.13:ratio=3:makeup=2",
      "alimiter=limit=0.93"
    )
    notes.push("Speech cleanup, compression and limiting.")
  }
  if (modes.includes("captions") && !a.words.length)
    throw Error("Import captions or transcribe before enabling captions.")
  if (!vf.length && !af.length) return
  await fs.mkdir(join(dir, "edit"), { recursive: true })
  const file = "edit/director." + (a.width ? "mp4" : "m4a")
  await require("./analysis.cjs").encode(
    [
      "-ss",
      String(a.start),
      "-protocol_whitelist",
      "file,pipe",
      "-i",
      a.path,
      "-t",
      String(a.duration),
      ...(vf.length ? ["-vf", vf.join(",")] : []),
      ...(af.length ? ["-af", af.join(",")] : []),
      "-c:v",
      "libx264",
      "-preset",
      "veryfast",
      "-pix_fmt",
      "yuv420p",
      "-c:a",
      "aac",
      join(dir, file),
    ],
    signal,
    o,
    notes
  )
  for (const shot of shots) {
    shot.file = file
    shot.offset = shot.from - a.start
  }
}
module.exports = { direct }
