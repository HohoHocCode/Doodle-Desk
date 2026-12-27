const fs = require("node:fs/promises")
const { join } = require("node:path")
const { randomUUID } = require("node:crypto")
const {
  atomic,
  clone,
  videoAssets,
  inspectComposition,
} = require("../projects.cjs")
const { hash } = require("../history.cjs")
const { analyze } = require("./analysis.cjs")
const { catalog, validate } = require("./registry.cjs")
const { build, pairs, reports } = require("./engine.cjs")
const revision = async (r) =>
  hash(await fs.readFile(join(r.dir, "index.html"), "utf8"))
function readSubtitles(text) {
  if (typeof text !== "string" || text.length > 500000)
    throw Error("Invalid subtitles.")
  const words = []
  const seconds = (t) =>
    t
      .replace(",", ".")
      .split(":")
      .reduce((a, n) => 60 * a + Number(n), 0)
  for (const block of text.trim().split(/\r?\n\s*\r?\n/)) {
    const m = block.match(/([0-9:.,]+)\s*-->\s*([0-9:.,]+)[^\n]*\n([\s\S]+)/)
    if (!m) continue
    const a = seconds(m[1]),
      b = seconds(m[2]),
      tokens = m[3].trim().split(/\s+/)
    if (!(b > a) || b > 86400) continue
    tokens.forEach((text, i) =>
      words.push({
        text,
        start: a + (i * (b - a)) / tokens.length,
        end: a + ((i + 1) * (b - a)) / tokens.length,
      })
    )
  }
  if (!words.length || words.length > 12000)
    throw Error("Choose a valid SRT or WebVTT file up to 12,000 words.")
  return words
}
function review(get, jobs) {
  const staged = new Map(),
    active = new Map()
  async function preview(input) {
    const o = validate(input),
      lib = get(),
      record = lib.records.get(o.videoId)
    if (!record || jobs.has(o.videoId)) throw Error("Open an idle video first.")
    if (active.size || staged.size >= 3)
      throw Error("Finish the current preview first.")
    const controller = new AbortController(),
      signal = controller.signal
    active.set(o.token, controller)
    const key = randomUUID()
    let dir
    try {
      const before = await revision(record)
      const sources = videoAssets(record.video).filter(
        (v) => v.media && !v.range && !v.scope
      )
      const primary = sources.find((v) => v.media === o.media)
      if (!primary || (primary.reference && o.id !== 46))
        throw Error("Choose a local source clip.")
      const photos =
        o.id === 44 && primary.mime?.startsWith("image/")
          ? [
              primary,
              ...new Map(
                sources
                  .filter(
                    (v) =>
                      !v.reference &&
                      v.media !== primary.media &&
                      v.mime?.startsWith("image/")
                  )
                  .map((v) => [v.media, v])
              ).values(),
            ]
          : null
      if (photos && o.order !== undefined) {
        if (!Array.isArray(o.order) || !o.order.length || o.order.length > 200)
          throw Error("Choose between 1 and 200 photos.")
        const byName = new Map(photos.map((p) => [p.media, p]))
        const ordered = o.order.map((name) => byName.get(name))
        if (ordered.some((p) => !p))
          throw Error("Choose only imported product photos.")
        photos.splice(0, photos.length, ...ordered)
      }
      const preserve = o.current === true && [20, 30, 45].includes(o.id)
      if (
        !preserve &&
        primary.mime?.startsWith("image/") &&
        !photos &&
        o.id !== 46
      )
        throw Error(
          "Select a video as the primary source or use Product ad for photos."
        )
      const a = preserve ? null : await analyze(record, primary, o, signal)
      if (o.srt && !photos && !preserve)
        a.words = readSubtitles(o.srt).filter(
          (w) => w.start >= a.start && w.end <= a.end
        )
      const other = sources.find(
        (v) => v.media === o.other && v.media !== o.media && !v.reference
      )
      const b = pairs.includes(o.id)
        ? await analyze(record, other, { ...o, start: 0, end: 3600 }, signal)
        : null
      if (b && [4, 7, 9, 17, 33].includes(o.id) && !b.width)
        throw Error("Choose a second video.")
      if (!reports.includes(o.id)) {
        const parent = join(
          await lib.ensureProject(record.video.project),
          "Videos"
        )
        dir = join(parent, ".desk-" + key)
        await fs.mkdir(dir)
        await fs.mkdir(join(dir, "assets"))
      }
      const voiceoverAsset =
        photos && o.voiceover
          ? sources.find(
              (v) =>
                v.media === o.voiceover &&
                !v.reference &&
                v.mime?.startsWith("audio/")
            )
          : null
      const result = preserve
        ? await require("./overlay.cjs").overlay(record, dir, o)
        : photos
          ? await require("./storyboard.cjs").compose(
              photos,
              o,
              dir,
              voiceoverAsset
            )
          : await build({ record, a, b, o, dir, signal })
      signal.throwIfAborted()
      if (!dir) return result
      const assets = preserve
        ? [
            ...new Map(
              sources
                .filter((v) =>
                  require("../projects.cjs").mediaName.test(v.media)
                )
                .map((v) => [v.media, v])
            ).values(),
          ]
        : photos
          ? [...photos, ...(voiceoverAsset ? [voiceoverAsset] : [])]
          : [primary, ...(b ? [other] : [])]
      for (const asset of assets) {
        await clone(
          join(record.dir, "assets", asset.media),
          join(dir, "assets", asset.media)
        )
        const transcript = join(
          record.dir,
          "Transcripts",
          asset.media + ".json"
        )
        if ((await fs.lstat(transcript).catch(() => null))?.isFile()) {
          await fs.mkdir(join(dir, "Transcripts"), { recursive: true })
          await clone(
            transcript,
            join(dir, "Transcripts", asset.media + ".json")
          )
        }
      }
      if (o.srt && !photos && !preserve) {
        await fs.mkdir(join(dir, "Transcripts"), { recursive: true })
        await atomic(
          join(dir, "Transcripts", primary.media + ".json"),
          readSubtitles(o.srt)
        )
      }
      const info = await inspectComposition({ dir, video: {} }, result.html)
      if (!info) throw Error("Invalid composition.")
      const meta = {
        id: key,
        title: record.video.title + " · " + catalog[o.id - 1].name,
        time: Date.now(),
        version: 1,
        generated: "",
        sourceReel: false,
        ...info,
      }
      const seed = {
        role: "assistant",
        text: catalog[o.id - 1].name + " · " + result.notes.join("\n"),
        assets,
      }
      await atomic(join(dir, "index.html"), result.html)
      await atomic(join(dir, "video.json"), meta)
      await atomic(join(dir, "conversation.jsonl"), JSON.stringify(seed) + "\n")
      await atomic(join(dir, "desk.json"), {
        source: o.videoId,
        skill: o.id,
        revision: before,
        mapping: result.mapping,
      })
      signal.throwIfAborted()
      staged.set(key, {
        dir,
        video: { ...meta, project: record.video.project, messages: [seed] },
        lib,
        record,
        before,
      })
      return {
        key,
        notes: result.notes,
        duration: info.duration,
        width: info.width,
        height: info.height,
        mapping: result.mapping,
      }
    } catch (e) {
      if (dir) await fs.rm(dir, { force: true, recursive: true, maxRetries: 3 })
      throw e
    } finally {
      active.delete(o.token)
    }
  }
  async function apply(key) {
    const item = staged.get(key)
    if (!item) throw Error("Preview expired.")
    const { record, lib, before, video, dir } = item
    if (
      get() !== lib ||
      lib.records.get(record.video.id) !== record ||
      jobs.has(record.video.id) ||
      (await revision(record)) !== before
    )
      throw Error("Original changed. Preview again.")
    const target = join(
      await lib.ensureProject(video.project),
      "Videos",
      "Edit - " + key
    )
    await fs.rename(dir, target)
    staged.delete(key)
    lib.records.set(key, { dir: target, video })
    return video
  }
  async function discard(key) {
    const item = staged.get(key)
    if (!item) return
    staged.delete(key)
    await fs.rm(item.dir, { recursive: true, force: true, maxRetries: 4 })
  }
  function clear() {
    for (const c of active.values()) c.abort()
    for (const key of staged.keys()) void discard(key).catch(() => {})
  }
  return { preview, apply, discard, clear, staged, active }
}
module.exports = { review, readSubtitles }
