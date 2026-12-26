const { avg, sync } = require("./analysis.cjs")
const clamp = (x, l, h) => Math.max(l, Math.min(h, x))
const time = (x) => Number(x.toFixed(3))
function omit(a, removed) {
  const parts = []
  let last = a.start
  for (const r of removed.sort((x, y) => x.start - y.start)) {
    if (r.start - last > 0.045) parts.push({ from: last, len: r.start - last })
    last = Math.max(last, r.end)
  }
  if (a.end - last > 0.045) parts.push({ from: last, len: a.end - last })
  if (!parts.length) throw Error("This would remove the whole selection.")
  return parts
}
function chapters(a, count) {
  const cuts = [
    a.start,
    ...a.scenes.filter((t) => t > a.start + 0.25 && t < a.end - 0.25),
    a.end,
  ]
  if (cuts.length === 2)
    cuts.splice(
      1,
      0,
      ...Array.from(
        { length: count - 1 },
        (_, i) => a.start + ((i + 1) * a.duration) / count
      )
    )
  return cuts.slice(1).map((end, i) => {
    const from = cuts[i],
      len = end - from
    const frames = a.f.filter((f) => f.time >= from && f.time < end)
    return { from, len, score: avg(frames.map((f) => f.score)) }
  })
}
function assembly(a, b, o, notes) {
  const { id, target, strength } = o
  const s = strength / 100
  const parts = chapters(
    a,
    Math.min(60, Math.max(2, Math.ceil(a.duration / (4 - 3 * s))))
  )
  const ranked = [...parts].sort((x, y) => y.score - x.score)
  const peak = [...a.f].sort((x, y) => y.score - x.score)[0]?.time ?? a.start
  const excerpt = (len) => ({
    from: clamp(peak - len * 0.4, a.start, a.end - len),
    len,
  })
  const full = [{ from: a.start, len: a.duration }]
  if ([2, 6, 18, 43].includes(id)) {
    if (!a.audio.length) throw Error("Choose a source with audio.")
    const keep =
      id === 18 ? 0.15 + s * 1.4 : id === 6 ? 0.04 : 0.08 + (1 - s) * 0.45
    const removed = a.quiet
      .filter((q) => q.end - q.start > keep + 0.09)
      .map((q) => ({ start: q.start + keep * 0.5, end: q.end - keep * 0.5 }))
    notes.push(
      removed.length +
        " quiet intervals shortened. Retained " +
        time(keep) +
        "s per pause."
    )
    return omit(a, removed).map((r, i) => ({
      ...r,
      zoom: id === 6 && i % 2 ? 1.05 + s * 0.25 : 1,
    }))
  }
  if ([3, 8].includes(id)) {
    const phrase = o.text.toLowerCase().trim().split(/\s+/)
    const clean = (w) => w.text.toLowerCase().replace(/[.,!?]/g, "")
    const removed = []
    for (const [i, w] of a.words.entries()) {
      if (
        id === 3
          ? /^(um+|uh+|erm+|hmm+)$/.test(clean(w))
          : phrase.every(
              (v, j) => a.words[i + j] && clean(a.words[i + j]) === v
            )
      )
        removed.push({
          start: w.start,
          end: a.words[i + (id === 3 ? 0 : phrase.length - 1)].end,
        })
    }
    if (!removed.length)
      throw Error("No matching words in this transcript range.")
    notes.push(
      ...removed.map(
        (r) => time(r.start) + "–" + time(r.end) + "s · remove speech"
      )
    )
    return omit(a, removed)
  }
  if (id === 4) {
    for (const t of [a, b])
      notes.push(t.asset.name + " · visual and audio score " + time(t.score))
    return b.score > a.score
      ? [{ from: b.start, len: b.duration, source: b }]
      : full
  }
  if (id === 5) {
    notes.push(
      a.scenes.length
        ? "Scene boundaries at " + a.scenes.map(time).join(", ") + "s"
        : "No distinct boundary found."
    )
    return a.scenes.length ? parts : full
  }
  if (id === 7) {
    const offset = sync(
      a.audio.map((v) => v.rms),
      b.audio.map((v) => v.rms)
    )
    notes.push(
      "Second camera offset " +
        time(offset) +
        "s. Original audio stays continuous."
    )
    const shots = []
    for (let i = 0; i < a.duration;) {
      const len = Math.min(1 + (1 - s) * 6, a.duration - i),
        other = i + offset
      const swap = shots.length % 2 && other >= 0 && other + len <= b.duration
      shots.push({
        from: swap ? b.start + other : a.start + i,
        len,
        source: swap ? b : a,
      })
      i += len
    }
    return shots
  }
  if (id === 11) {
    const hook = excerpt(Math.min(a.duration * 0.45, 1 + 4 * s))
    return [hook, ...omit(a, [{ start: hook.from, end: hook.from + hook.len }])]
  }
  if (id === 13) {
    const order = o.text.split(",").map(Number)
    if (!order.every((i) => Number.isInteger(i) && parts[i - 1]))
      throw Error(
        "Enter chapter numbers from 1 to " +
          parts.length +
          " separated by commas."
      )
    return order.map((i) => parts[i - 1])
  }
  if (id === 14) return ranked.reverse()
  if (id === 15) {
    const limit = avg(parts.map((p) => p.score))
    return parts.map((p) => ({
      ...p,
      zoom: p.score <= limit ? 1.08 + s * 0.22 : 1,
    }))
  }
  if ([16, 41].includes(id)) return [excerpt(Math.min(target, a.duration))]
  if ([1, 19, 44].includes(id)) {
    let remaining = Math.min(target, a.duration)
    const shots = []
    for (const r of ranked) {
      const len = Math.min(r.len, remaining, id === 1 ? 5 : 1.8)
      if (len > 0.08) shots.push({ ...r, len })
      remaining -= len
      if (remaining < 0.08) break
    }
    return id === 19 ? shots.reverse() : shots.sort((x, y) => x.from - y.from)
  }
  if (id === 39) {
    if (!b.hasAudio) throw Error("Choose a backing track with audio.")
    const times = [0]
    for (const t of b.beats)
      if (t - times.at(-1) > 0.33 + (1 - s) && t < a.duration - 0.1)
        times.push(t)
    if (times.length < 2)
      throw Error("No distinct beats detected in this selection.")
    times.push(a.duration)
    notes.push(times.length - 2 + " onset-aligned cuts.")
    return times.slice(1).map((end, i) => ({
      from: a.start + times[i],
      len: end - times[i],
      zoom: i % 2 ? 1.1 : 1,
    }))
  }
  if (id === 23 || id === 27)
    return parts.map((p, i) => ({
      ...p,
      zoom: id === 23 && i % 2 ? 1.1 + 0.3 * s : 1,
    }))
  return full
}
module.exports = { assembly, time, clamp }
