const { avg, regions, run } = require("./analysis.cjs")
const { time } = require("./assembly.cjs")
async function report(a, id, record, signal) {
  const notes = [],
    images = []
  const add = (r, label) =>
    notes.push(
      time(r.start) + "–" + time(Math.min(r.end, a.end)) + "s · " + label
    )
  const f = a.f
  if ([10, 12, 50].includes(id)) {
    for (const r of regions(f, (v) => v.change < (id === 10 ? 1 : 5), a.dt))
      if (r.end - r.start >= 1.5)
        add(
          r,
          id === 10
            ? "Possible freeze"
            : "Little visual change. Check pacing against the dialogue."
        )
    for (const v of f)
      if (
        v.time > a.start &&
        Math.abs(v.light - f[f.indexOf(v) - 1].light) > 55
      )
        notes.push(time(v.time) + "s · Check abrupt exposure change.")
    if (id !== 10)
      for (const r of a.quiet)
        if (r.end - r.start > 0.55)
          add(r, "Quiet stretch. Consider tightening this pause.")
  }
  if (id === 46 && a.width && a.path) {
    const still = a.asset?.mime?.startsWith("image/")
    const offsets = still ? [0] : [0.04, 0.25, 0.5, 0.75, 0.94]
    for (const fraction of offsets) {
      const at = time(a.start + fraction * a.duration)
      const data = await run(
        [
          "-ss",
          String(at),
          "-protocol_whitelist",
          "file,pipe",
          "-i",
          a.path,
          "-frames:v",
          "1",
          "-vf",
          "scale=480:480:force_original_aspect_ratio=decrease",
          "-f",
          "image2pipe",
          "-vcodec",
          "mjpeg",
          "pipe:1",
        ],
        signal
      )
      if (data.length)
        images.push({
          at,
          src: "data:image/jpeg;base64," + data.toString("base64"),
        })
    }
    if (still)
      return {
        images,
        notes: [
          "Still reference · " + a.width + " × " + a.height,
          "Average color #" +
            a.rgb
              .map((v) => Math.round(v).toString(16).padStart(2, "0"))
              .join(""),
        ],
      }
    if (a.scenes.length)
      notes.push(
        "Likely cuts (seconds) · " + a.scenes.slice(0, 32).map(time).join(", ")
      )
  }
  if (id === 46) {
    notes.push(
      "Average color #" +
        a.rgb.map((v) => Math.round(v).toString(16).padStart(2, "0")).join(""),
      "Typical shot " +
        time(a.duration / (a.scenes.length + 1)) +
        "s · " +
        a.scenes.length +
        " likely cuts",
      "Mean frame change " + time(avg(f.map((x) => x.change))) + " / 255"
    )
  }
  if (id === 48) {
    for (const frame of [...f].sort(
      (a, b) => b.edge - a.edge || b.score - a.score
    )) {
      if (
        images.some(
          (x) => Math.abs(x.at - frame.time) < Math.min(1, a.duration / 4)
        )
      )
        continue
      const bytes = await run(
        [
          "-ss",
          String(frame.time),
          "-protocol_whitelist",
          "file,pipe",
          "-i",
          a.path,
          "-frames:v",
          "1",
          "-vf",
          "scale='min(1920,iw)':-2",
          "-q:v",
          "2",
          "-f",
          "image2pipe",
          "-vcodec",
          "mjpeg",
          "pipe:1",
        ],
        signal
      )
      if (bytes.length)
        images.push({
          at: frame.time,
          src: "data:image/jpeg;base64," + bytes.toString("base64"),
        })
      if (images.length === 3) break
    }
    notes.push(
      images.length +
        " candidates ranked by edge detail. Select a still to save it."
    )
  }
  if (id === 49 || id === 50) {
    for (const r of regions(f, (v) => v.light < 8 || v.light > 247, a.dt))
      add(r, "Check exposure or intentional fades.")
    for (const r of regions(a.audio, (v) => v.peak > 0.995, 0.05))
      add(r, "Peak close to clipping.")
    if (id === 49) {
      await run(
        [
          "-xerror",
          "-ss",
          String(a.start),
          "-protocol_whitelist",
          "file,pipe",
          "-i",
          a.path,
          "-t",
          String(a.duration),
          "-f",
          "null",
          "-",
        ],
        signal
      )
      notes.push(
        "Source decoded · " +
          (a.width ? a.width + " × " + a.height : "audio") +
          " · " +
          time(a.duration) +
          "s · " +
          (a.hasAudio ? "audio present" : "silent source")
      )
      if (record.video.revision) {
        const { clips } = await require("../timeline.cjs").timeline(record)
        const captions = clips
          .filter((c) => c.text)
          .sort((x, y) => x.start - y.start)
        for (const [i, c] of captions.entries())
          if (
            captions
              .slice(0, i)
              .some(
                (p) =>
                  p.track === c.track && p.start + p.duration > c.start + 0.01
              )
          )
            notes.push(
              time(c.start) + "s · Overlapping text on track " + c.track
            )
      }
    }
  }
  if (!notes.length)
    notes.push(
      "No issues detected at " +
        a.dt +
        "s sampling intervals. Check subject continuity and dialogue manually."
    )
  return { notes: notes.slice(0, 100), images }
}
module.exports = { report }
