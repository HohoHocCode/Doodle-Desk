import test from "node:test"
import assert from "node:assert/strict"
import { mkdtemp, writeFile, readFile, rm, mkdir } from "node:fs/promises"
import { join } from "node:path"
import { tmpdir } from "node:os"
import { createRequire } from "node:module"
const require = createRequire(import.meta.url)
const { Projects } = require("../projects.cjs")
const { catalog } = require("./registry.cjs")
const { review } = require("./review.cjs")
const { run } = require("./analysis.cjs")
const { timeline } = require("../timeline.cjs")
if (process.platform === "win32")
  process.env.PATH =
    require("../platform.cjs").mediaBin + ";" + process.env.PATH
test("skill variations survive a library restart", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "desk-roundtrip-"))
  t.after(() => rm(root, { recursive: true, force: true, maxRetries: 4 }))
  const lib = await new Projects(join(root, "library")).open()
  const files = {}
  for (const i of [0, 1]) {
    const path = join(root, i + ".mp4")
    files[i] = { path }
    await run([
      "-f",
      "lavfi",
      "-i",
      "testsrc2=size=320x180:rate=24:duration=6",
      "-f",
      "lavfi",
      "-i",
      "sine=frequency=400:duration=6",
      "-vf",
      i ? "hflip" : "null",
      "-af",
      "volume=enable='between(t,2,3)':volume=0",
      "-c:v",
      "libx264",
      "-c:a",
      "aac",
      path,
    ])
  }
  const id = crypto.randomUUID()
  const video = await lib.save(
    {
      id,
      project: "",
      title: "Fixture",
      time: Date.now(),
      messages: [
        {
          role: "user",
          text: "Import",
          assets: ["0", "1"].map((id) => ({
            id,
            name: id + ".mp4",
            mime: "video/mp4",
            reference: false,
            note: "",
          })),
        },
      ],
    },
    files
  )
  const [a, b] = video.messages[0].assets
  const base = lib.records.get(id).dir
  const source = join(base, "assets", a.media)
  const bytes = await readFile(source)
  const words = ["First", "um", "thought.", "Next", "phrase."].map(
    (text, i) => ({ text, start: i + 0.1, end: i + 0.5 })
  )
  await mkdir(join(base, "Transcripts"), { recursive: true })
  await writeFile(
    join(base, "Transcripts", a.media + ".json"),
    JSON.stringify(words)
  )
  const api = review(() => lib, new Map())
  await t.test("cancelled analysis creates no staged cut", async () => {
    const token = crypto.randomUUID()
    const task = api.preview({ id: 31, videoId: id, token, media: a.media })
    api.active.get(token).abort()
    await assert.rejects(task, /cancel|abort/i)
    assert.equal(api.staged.size, 0)
    assert.equal(api.active.size, 0)
    assert.equal(lib.records.size, 1)
  })
  const cuts = []
  for (const skill of catalog)
    await t.test(skill.name, async () => {
      const result = await api.preview({
        id: skill.id,
        videoId: id,
        media: a.media,
        other: b.media,
        token: crypto.randomUUID(),
        target: 3,
        gpu: skill.id === 31,
        text:
          { 8: "um", 13: "2,1", 28: "3,8", 47: "Uno.\nDos." }[skill.id] ||
          "Title",
      })
      if (skill.id === 31) {
        const mode = result.notes.find((x) => x.includes("Hardware encoding"))
        assert.ok(mode)
        t.diagnostic(mode)
      }
      if (!result.key) {
        assert.ok(result.notes.length)
        return
      }
      const copy = await api.apply(result.key)
      cuts.push(copy.id)
    })
  const reopened = await new Projects(join(root, "library")).open()
  assert.equal(cuts.length, 44)
  for (const key of cuts) {
    const rec = reopened.records.get(key)
    assert.ok(rec, key)
    assert.ok((await timeline(rec)).clips.length, key)
  }
  assert.deepEqual(await readFile(source), bytes)
})
