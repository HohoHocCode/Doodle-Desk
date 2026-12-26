import { test } from "node:test"
import assert from "node:assert/strict"
import { createRequire } from "node:module"
const require = createRequire(import.meta.url)
const { frames, levels, regions, sync } = require("./analysis.cjs")
test("black, white, quiet and loud samples are distinguished", () => {
  const frame = Buffer.alloc(48 * 27 * 3)
  const a = frames(
    Buffer.concat([frame, Buffer.alloc(frame.length, 255)]),
    0,
    0.5
  )
  assert.equal(a[0].light, 0)
  assert.ok(a[1].change > 200)
  const audio = Buffer.alloc(1600)
  audio.fill(40, 800)
  const l = levels(audio, 0)
  assert.equal(l[0].rms, 0)
  assert.ok(l[1].rms > 0)
  assert.equal(regions(l, (x) => x.rms === 0, 0.05)[0].end, 0.05)
  assert.equal(sync([0, 1, 0, 1, 1, 0, 0, 1], [0, 1, 0, 1, 1, 0, 0, 1]), 0)
})
