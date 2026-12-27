import test from "node:test"
import assert from "node:assert/strict"
import { mkdtemp, writeFile, readFile, rm, readdir } from "node:fs/promises"
import { join } from "node:path"
import { tmpdir } from "node:os"
import { createRequire } from "node:module"
const require = createRequire(import.meta.url)
const { Projects } = require("../projects.cjs")
const { review } = require("./review.cjs")
if (process.platform === "win32")
  process.env.PATH =
    require("../platform.cjs").mediaBin + ";" + process.env.PATH
test("preview is private, rejects stale edits, persists only on apply", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "desk-review-"))
  t.after(() => rm(root, { recursive: true, force: true, maxRetries: 3 }))
  const lib = await new Projects(root).open()
  const id = crypto.randomUUID()
  const video = await lib.save(
    {
      id,
      project: "",
      title: "Footage",
      time: Date.now(),
      messages: [
        {
          role: "user",
          text: "Import",
          assets: [
            {
              id: "source",
              name: "Orbit.mp4",
              mime: "video/mp4",
              reference: false,
              note: "",
            },
          ],
        },
      ],
    },
    { source: { path: join(import.meta.dirname, "../public/Orbit.mp4") } }
  )
  const api = review(() => lib, new Map())
  const input = {
    id: 30,
    videoId: id,
    media: video.messages[0].assets[0].media,
    text: "<script>Hey</script>",
    token: crypto.randomUUID(),
  }
  const result = await api.preview(input)
  assert.equal(lib.records.size, 1)
  const base = join(lib.records.get(id).dir, "index.html")
  await writeFile(base, "changed")
  await assert.rejects(api.apply(result.key), /changed/)
  await api.discard(result.key)
  const next = await api.preview({ ...input, token: crypto.randomUUID() })
  const copy = await api.apply(next.key)
  assert.equal((await new Projects(root).open()).records.size, 2)
  assert.ok(
    (
      await readFile(join(lib.records.get(copy.id).dir, "index.html"), "utf8")
    ).includes("&lt;script&gt;")
  )
  assert.equal(await readFile(base, "utf8"), "changed")
})
test("motion keyframes are editable and undoable", async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "desk-motion-"))
  t.after(() => rm(dir, { recursive: true, force: true, maxRetries: 3 }))
  const { timeline } = require("../timeline.cjs")
  const html =
    '<html><head></head><body><div id="stage" data-composition-id="test" data-duration="4" data-width="640" data-height="360"><div id="title" class="clip" data-start="0" data-duration="4" data-track-index="1">Title</div></div></body></html>'
  await writeFile(join(dir, "index.html"), html)
  const r = { dir, video: { duration: 4, messages: [] } }
  for (const at of [0, 3]) {
    const data = await timeline(r)
    await timeline(r, {
      revision: data.revision,
      action: "keyframe",
      id: data.clips[0].id,
      at,
      position: { x: at * 10, y: 0, scale: 1 },
    })
  }
  const d = await timeline(r)
  assert.equal(d.clips[0].keyframes.length, 2)
  assert.match(
    await readFile(join(dir, "index.html"), "utf8"),
    /@keyframes desk/
  )
  await timeline(r, { revision: d.revision, action: "undo" })
  const last = await timeline(r)
  assert.equal(last.clips[0].keyframes.length, 1)
  await timeline(r, {
    revision: last.revision,
    action: "keyframe",
    id: last.clips[0].id,
    at: 0,
    position: last.clips[0].position,
    removeKey: true,
  })
  assert.doesNotMatch(
    await readFile(join(dir, "index.html"), "utf8"),
    /@keyframes desk/
  )
})

test("agent plans three photos, checks a reference, validates and restores editable layers", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "desk-photo-"))
  t.after(() => rm(root, { recursive: true, force: true, maxRetries: 4 }))
  const lib = await new Projects(root).open()
  const id = crypto.randomUUID()
  const names = ["meadow.webp", "dusk.webp", "chop.png"]
  const video = await lib.save(
    {
      id,
      project: "",
      title: "Photo test",
      time: Date.now(),
      messages: [
        {
          role: "user",
          text: "Product ad",
          assets: names.map((name, i) => ({
            id: String(i),
            name,
            mime: i === 2 ? "image/png" : "image/webp",
            reference: false,
            note: "",
          })),
        },
      ],
    },
    Object.fromEntries(
      names.map((name, i) => [
        i,
        { path: join(import.meta.dirname, "../art", name) },
      ])
    )
  )
  const { execute, prepare } = require("../creative-tools.cjs")
  const { monitor } = require("../agent-workspace.cjs")
  const record = lib.records.get(id),
    dir = record.dir
  const work = await require("../analysis-work.cjs").analysisWork(lib, record)
  const folder = work.folder
  assert.match(await prepare(record, folder), /snapshot/)
  const { assets } = await execute(dir, folder, "inspect")
  const order = assets.map((a) => a.media).reverse()
  const ref = await execute(dir, folder, "reference", order[0])
  assert.equal(ref.samples.length, 1)
  const plan = {
    id: 44,
    order,
    media: order[0],
    weights: [1, 2, 2],
    text: "A < B\nShop now",
  }
  await writeFile(join(dir, folder, "plan.json"), JSON.stringify(plan))
  const { candidate } = await execute(dir, folder, "skill")
  const index = join(dir, "index.html")
  const html = await readFile(candidate, "utf8")
  const job = await monitor(record, () => {})
  await writeFile(index, html)
  assert.equal(await job.finish(), true)
  const { clips, stage } = await execute(dir, folder, "validate")
  assert.deepEqual(
    [stage.width, stage.height, stage.duration],
    [1080, 1920, 15]
  )
  const photos = clips.filter((c) => c.kind === "image")
  assert.deepEqual(
    photos.map((c) => c.duration),
    [3, 6, 6]
  )
  assert.deepEqual(
    photos.map((c) => c.media),
    order
  )
  assert.equal(photos[0].keyframes.length, 2)
  assert.ok(clips.some((c) => c.text === "Shop now"))
  for (const body of ["", "<script>throw Error('failed')</script>"]) {
    const bad = await monitor(record, () => {})
    await writeFile(
      index,
      '<div data-composition-id="stage" data-duration="15" data-width="1080" data-height="1920">' +
        body +
        "</div>"
    )
    await assert.rejects(bad.finish(), /stage is empty/)
    assert.equal(await readFile(index, "utf8"), html)
  }
  const api = review(() => lib, new Map())
  const preview = await api.preview({
    id: 30,
    current: true,
    videoId: id,
    media: order[0],
    text: "Keep my layers",
  })
  const layered = await api.apply(preview.key)
  const after = await require("../timeline.cjs").timeline(
    lib.records.get(layered.id)
  )
  assert.equal(after.clips.length, 6)
  assert.ok(after.clips.some((c) => c.text === "Shop now"))
  assert.ok(after.clips.some((c) => c.text === "Keep my layers"))
  const plain = await monitor(record, () => {})
  await writeFile(
    index,
    '<div data-composition-id="stage" data-duration="4" data-width="1080" data-height="1920"><img src="assets/' +
      order[1] +
      '"></div>'
  )
  assert.equal(await plain.finish(), true)
  assert.equal((await execute(dir, folder, "validate")).clips.length, 1)
  await writeFile(index, html)
  await work.dispose()
  const reopened = await new Projects(root).open()
  assert.equal(
    (await require("../timeline.cjs").timeline(reopened.records.get(id))).clips
      .length,
    5
  )
})
