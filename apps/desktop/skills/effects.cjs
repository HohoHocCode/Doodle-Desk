const { join } = require("node:path")
const { run, avg } = require("./analysis.cjs")
const { clamp, time } = require("./assembly.cjs")
const { probe } = require("../projects.cjs")
async function processEffect(a, b, o, dir, signal, notes) {
  const id = o.id,
    s = o.strength / 100
  const vf = [],
    af = []
  const input = [
    "-ss",
    String(a.start),
    "-protocol_whitelist",
    "file,pipe",
    "-t",
    String(a.duration),
    "-i",
    a.path,
  ]
  const args = []
  if (id === 25) {
    const key = o.color.slice(1)
    vf.push(
      "format=rgba",
      "colorkey=0x" + key + ":" + (0.02 + s * 0.45) + ":0.08"
    )
    const file = join(dir, "edit", "matte.webm")
    await run(
      [
        ...input,
        "-vf",
        vf.join(","),
        "-c:v",
        "libvpx-vp9",
        "-pix_fmt",
        "yuva420p",
        "-deadline",
        "realtime",
        "-cpu-used",
        "6",
        "-auto-alt-ref",
        "0",
        "-c:a",
        "libopus",
        file,
      ],
      signal
    )
    notes.push(
      "Alpha matte keyed from " + o.color + ". Use solid-color footage."
    )
    return { file: "edit/matte.webm", len: a.duration }
  }
  if (id === 26) {
    if (a.duration < 1) throw Error("Select at least one second for a ramp.")
    const steps = 9,
      chains = [],
      pairs = []
    for (let i = 0; i < steps; i++) {
      const speed = 1 + Math.sin((Math.PI * i) / (steps - 1)) * s
      const range =
        "start=" +
        time((i * a.duration) / steps) +
        ":end=" +
        time(((i + 1) * a.duration) / steps)
      chains.push(
        "[0:v]trim=" +
          range +
          ",setpts=(PTS-STARTPTS)/" +
          speed +
          "[v" +
          i +
          "]"
      )
      if (a.hasAudio)
        chains.push(
          "[0:a]atrim=" +
            range +
            ",asetpts=PTS-STARTPTS,atempo=" +
            speed +
            "[a" +
            i +
            "]"
        )
      pairs.push("[v" + i + "]" + (a.hasAudio ? "[a" + i + "]" : ""))
    }
    chains.push(
      pairs.join("") +
        "concat=n=" +
        steps +
        ":v=1:a=" +
        Number(a.hasAudio) +
        "[v]" +
        (a.hasAudio ? "[a]" : "")
    )
    args.push("-filter_complex", chains.join(";"), "-map", "[v]")
    if (a.hasAudio) args.push("-map", "[a]")
  }
  if ([31, 33].includes(id)) {
    const target = id === 33 ? b.rgb : [128, 128, 128]
    const c = a.rgb.map((v, i) =>
      time(clamp(((target[i] - v) / 128) * s, -0.8, 0.8))
    )
    vf.push(
      "colorbalance=rm=" + c[0] + ":gm=" + c[1] + ":bm=" + c[2],
      "eq=contrast=" +
        clamp(
          1 + s * ((id === 33 ? b.contrast : 54) / (a.contrast || 54) - 1),
          0.65,
          1.55
        )
    )
    notes.push("Midtone RGB shifts " + c.join(", ") + ".")
  }
  if (id === 32) {
    const warm = o.format === "Cool" ? -1 : 1
    vf.push(
      "eq=contrast=" + (1 + 0.27 * s) + ":saturation=" + (1 + 0.24 * s),
      "colorbalance=rs=" + 0.1 * s * warm + ":bs=" + -0.12 * s * warm
    )
  }
  if (id === 34) {
    // Use a soft YUV chroma mask around warm midtones. Preserve the original inside the mask.
    args.push(
      "-filter_complex",
      "[0:v]format=yuv444p,split=3[raw][grade][mask];[grade]eq=saturation=" +
        (1 + s) +
        ":contrast=" +
        (1 + 0.25 * s) +
        "[g];[mask]geq=lum='clip(255-5*hypot(cb(X,Y)-105,cr(X,Y)-153),0,255)':cb=128:cr=128,extractplanes=y,format=yuv444p,lut=c1=val:c2=val[m];[g][raw][m]maskedmerge[v]",
      "-map",
      "[v]",
      "-map",
      "0:a?"
    )
    notes.push(
      "Soft warm-tone mask. Review the result against the original skin tones."
    )
  }
  if (id === 35) {
    const bound = Math.max(4, Math.min(48, Math.round(s * 30)))
    vf.push(
      "deshake=rx=" +
        Math.ceil(bound / 16) * 16 +
        ":ry=" +
        Math.ceil(bound / 16) * 16 +
        ":edge=mirror",
      "crop=trunc(iw*" +
        (1 - s * 0.12) +
        "/2)*2:trunc(ih*" +
        (1 - s * 0.12) +
        "/2)*2",
      "scale=" + a.width + ":" + a.height
    )
  }
  if (id >= 36 && !a.hasAudio) throw Error("Choose a clip with a sound track.")
  if (id === 36)
    af.push(
      "highpass=f=75",
      "acompressor=threshold=0.12:ratio=" +
        (1 + 5 * s) +
        ":attack=8:release=90:makeup=2",
      "loudnorm=I=-16:TP=-1.5:LRA=9"
    )
  if (id === 37)
    af.push(
      "afftdn=nr=" + (1 + s * 30) + ":tn=1",
      "agate=threshold=0.014:ratio=" + (1 + s * 5) + ":release=160"
    )
  if (id === 38 || id === 40) {
    if (!b.hasAudio) throw Error("Choose a second clip with sound.")
    const cue =
      id === 40
        ? Math.round(
            1000 * ((a.scenes[0] ?? a.start + a.duration * 0.5) - a.start)
          )
        : 0
    const fade = Math.max(
      0,
      Math.min(b.duration, a.duration - cue / 1000) - 0.25
    )
    input.push("-protocol_whitelist", "file,pipe", "-i", b.path)
    const mix =
      id === 38
        ? "[0:a]asplit=2[voice][key];[bed][key]sidechaincompress=threshold=.025:ratio=8:release=350[duck];[voice][duck]"
        : "[0:a][bed]"
    args.push(
      "-filter_complex",
      "[1:a]volume=" +
        s +
        ",afade=t=in:d=0.05,afade=t=out:st=" +
        fade +
        ":d=0.25,adelay=" +
        cue +
        ":all=1[bed];" +
        mix +
        "amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.94[mix]",
      "-map",
      "0:v?",
      "-map",
      "[mix]"
    )
    notes.push(
      id === 40
        ? "Effect at " + cue / 1000 + "s."
        : "Background ducked by foreground audio."
    )
  }
  if (vf.length) args.push("-vf", vf.join(","))
  if (af.length) args.push("-af", af.join(","))
  const file = a.width ? "effect.mp4" : "effect.m4a"
  const out = join(dir, "edit", file)
  await require("./analysis.cjs").encode(
    [
      ...input,
      ...args,
      "-c:v",
      "libx264",
      "-preset",
      "veryfast",
      "-pix_fmt",
      "yuv420p",
      "-c:a",
      "aac",
      "-movflags",
      "+faststart",
      out,
    ],
    signal,
    o,
    notes
  )
  const info = await probe(out)
  if (!info.duration || (a.hasAudio && !info.hasAudio))
    throw Error("Processed clip failed verification.")
  return { file: "edit/" + file, len: info.duration }
}
module.exports = { processEffect }
