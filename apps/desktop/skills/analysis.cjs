const { execFile } = require("node:child_process")
const { promisify } = require("node:util")
const { join } = require("node:path")
const fs = require("node:fs/promises")
const { probe, mediaName } = require("../projects.cjs")
async function run(args, signal) {
  try {
    return (
      await promisify(execFile)(
        process.env.HYPERFRAMES_FFMPEG_PATH || "ffmpeg",
        ["-nostdin", "-hide_banner", "-loglevel", "error", ...args],
        {
          signal,
          windowsHide: true,
          encoding: "buffer",
          timeout: 900000,
          maxBuffer: 64 * 1024 * 1024,
        }
      )
    ).stdout
  } catch (e) {
    throw Error(
      signal?.aborted
        ? "Cancelled"
        : e.stderr?.toString().slice(-360) || e.message
    )
  }
}
const avg = (a) => a.reduce((s, n) => s + n, 0) / (a.length || 1)
function frames(raw, start, dt) {
  const size = 48 * 27 * 3,
    out = []
  for (let i = 0; i + size <= raw.length; i += size) {
    const rgb = [0, 0, 0]
    let change = 0,
      edge = 0,
      x = 0,
      y = 0,
      sq = 0
    for (let p = 0; p < size; p += 3) {
      let delta = 0
      for (let c = 0; c < 3; c++) {
        const n = raw[i + p + c]
        rgb[c] += n
        if (i) delta += Math.abs(n - raw[i + p + c - size])
      }
      if (p % 144) edge += Math.abs(raw[i + p + 1] - raw[i + p - 2])
      sq += raw[i + p + 1] ** 2
      change += delta
      x += delta * ((p / 3) % 48)
      y += delta * Math.floor(p / 144)
    }
    const channels = rgb.map((n) => n / 1296)
    const light = avg(channels)
    out.push({
      time: start + out.length * dt,
      light,
      rgb: channels,
      contrast: Math.sqrt(Math.max(0, sq / 1296 - channels[1] ** 2)),
      change: change / size,
      edge: edge / 1296,
      x: change ? x / change / 47 : 0.5,
      y: change ? y / change / 26 : 0.5,
      pixels: raw.subarray(i, i + size),
    })
  }
  return out
}
function levels(raw, start) {
  const out = []
  for (let i = 0; i + 800 <= raw.length; i += 800) {
    let sum = 0,
      peak = 0
    for (let j = i; j < i + 800; j += 2) {
      const x = Math.abs(raw.readInt16LE(j) / 32768)
      sum += x * x
      peak = Math.max(peak, x)
    }
    out.push({
      time: start + out.length * 0.05,
      rms: Math.sqrt(sum / 400),
      peak,
    })
  }
  return out
}
function regions(samples, test, step) {
  const a = []
  let active
  for (const s of samples) {
    if (!test(s)) {
      active = null
      continue
    }
    if (!active) {
      active = { start: s.time }
      a.push(active)
    }
    active.end = s.time + step
  }
  return a
}
function sync(a, b) {
  const n = Math.min(a.length, b.length, 2400),
    limit = Math.min(200, Math.floor(n / 3))
  let best = -Infinity,
    at = 0
  for (let d = -limit; d <= limit; d++) {
    let sum = 0,
      aa = 0,
      bb = 0
    for (let i = limit; i < n - limit; i++) {
      sum += a[i] * b[i + d]
      aa += a[i] ** 2
      bb += b[i + d] ** 2
    }
    const score = sum / Math.sqrt(aa * bb)
    if (score > best) {
      best = score
      at = d
    }
  }
  if (best < 0.25)
    throw Error("No reliable audio match. Choose two angles with shared sound.")
  return at * 0.05
}
async function analyze(record, asset, o, signal) {
  if (!asset || !mediaName.test(asset.media))
    throw Error("Choose imported media.")
  const path = join(await fs.realpath(record.dir), "assets", asset.media)
  if ((await fs.realpath(path)) !== path || !(await fs.lstat(path)).isFile())
    throw Error("Original unavailable.")
  const info = await probe(path)
  const still = asset.mime?.startsWith("image/")
  if (still) {
    if (!info.width || ![9, 17, 44, 46].includes(o.id))
      throw Error(
        "Choose Product ad for photos, or select a video for this skill."
      )
    info.duration = Math.min(o.target || 15, 3600)
  }
  const start = still ? 0 : o.start,
    end = still
      ? info.duration
      : Math.min(o.end || info.duration, info.duration),
    duration = end - start
  if (duration < 0.1 || duration > 3600)
    throw Error("Select a range between 0.1 seconds and 60 minutes.")
  const dt = Math.max(o.id === 24 ? 0.125 : 0.5, duration / 4800)
  const input = [
    "-ss",
    String(start),
    "-protocol_whitelist",
    "file,pipe",
    "-i",
    path,
    "-t",
    String(duration),
  ]
  const f = info.width
    ? frames(
        await run(
          [
            ...input,
            "-an",
            "-vf",
            still
              ? "select=eq(n\\,0),scale=48:27"
              : "fps=" + 1 / dt + ":round=up,scale=48:27",
            "-pix_fmt",
            "rgb24",
            "-f",
            "rawvideo",
            "pipe:1",
          ],
          signal
        ),
        start,
        dt
      )
    : []
  const audio = info.hasAudio
    ? levels(
        await run(
          [...input, "-vn", "-ac", "1", "-ar", "8000", "-f", "s16le", "pipe:1"],
          signal
        ),
        start
      )
    : []
  const words = await fs
    .readFile(join(record.dir, "Transcripts", asset.media + ".json"), "utf8")
    .then(JSON.parse)
    .catch(() => [])
  const quiet = regions(
    audio,
    (s) => s.rms < 0.002 + o.strength * 0.00016,
    0.05
  ).filter((r) => r.end - r.start > 0.26)
  const threshold =
    Math.max(12, avg(f.map((v) => v.change)) * 2.3) * (1.5 - o.strength / 100)
  const scenes = f.filter((v) => v.change > threshold).map((v) => v.time)
  const rgb = [0, 1, 2].map((c) => avg(f.map((v) => v.rgb[c])))
  const beats = audio
    .filter(
      (v, i) =>
        i > 1 &&
        v.rms > 0.015 &&
        v.rms > audio[i - 1].rms * 1.45 &&
        v.rms > audio[i - 2].rms * 1.45
    )
    .map((s) => s.time)
  for (const v of f) {
    const index = Math.round((v.time - start) * 20)
    v.score =
      v.edge +
      Math.min(40, v.change) +
      Math.min(15, (audio[index]?.rms || 0) * 100) -
      Math.abs(v.light - 125) * 0.1
  }
  return {
    ...info,
    path,
    asset,
    start,
    end,
    duration,
    dt,
    f,
    audio,
    words: words.filter((w) => w.start >= start && w.end <= end),
    quiet,
    scenes,
    rgb,
    beats,
    score: avg(f.map((v) => v.score)),
    contrast: avg(f.map((v) => v.contrast)),
  }
}
function track(a, x, y) {
  let px = Math.round(x * 47),
    py = Math.round(y * 26)
  const sample = (f, x, y) =>
    f.pixels[
      (Math.min(26, Math.max(0, y)) * 48 + Math.min(47, Math.max(0, x))) * 3 + 1
    ]
  return a.f.map((frame, i) => {
    let error = Infinity,
      bx = px,
      by = py
    for (let xx = Math.max(0, px - 4); xx <= Math.min(px + 4, 47); xx++)
      for (let yy = Math.max(0, py - 4); yy <= Math.min(py + 4, 26); yy++) {
        let d = Math.abs(xx - px) + Math.abs(yy - py)
        for (let j = -2; j <= 2; j++)
          for (let k = -2; k <= 2; k++)
            d += Math.abs(
              sample(a.f[i - 1] || frame, px + j, py + k) -
                sample(frame, xx + j, yy + k)
            )
        if (d < error) {
          error = d
          bx = xx
          by = yy
        }
      }
    if (error < 1400) {
      px = bx
      py = by
    }
    return { time: frame.time, x: px / 47, y: py / 26, lost: error >= 1400 }
  })
}
module.exports = { run, frames, levels, regions, sync, analyze, track, avg }

async function encode(args, signal, o, notes) {
  const i = args.indexOf("-c:v")
  if (o.gpu === true && i >= 0 && args.at(-1).endsWith(".mp4")) {
    for (const codec of ["h264_nvenc", "h264_qsv", "h264_amf"]) {
      signal?.throwIfAborted()
      try {
        await run(
          [
            "-y",
            ...args.slice(0, i),
            "-c:v",
            codec,
            "-b:v",
            "12M",
            ...args.slice(i + 4),
          ],
          signal
        )
        notes.push("Hardware encoding · " + codec)
        return
      } catch {
        signal?.throwIfAborted()
      }
    }
    notes.push("Hardware encoding unavailable. Used CPU.")
  }
  await run(["-y", ...args], signal)
}
module.exports.encode = encode
