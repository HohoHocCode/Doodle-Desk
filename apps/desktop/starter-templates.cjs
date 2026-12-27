const { randomUUID } = require("node:crypto")
const { join } = require("node:path")
const { atomic, directory, inspectComposition } = require("./projects.cjs")
const { installRuntime } = require("./agent-skills.cjs")

const TEMPLATES = [
  {
    slug: "product-cutout-hero",
    name: "Product Cutout Hero",
    format: "9:16",
    width: 1080,
    height: 1920,
    duration: 8,
    category: "Product",
    description:
      "Vertical studio product reveal with layered display typography, floating card, and seeded Rough.js CTA underline.",
    runtimes: ["rough", "captions"],
    build() {
      return `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<link rel="stylesheet" href="lib/captions.css">
<script src="lib/rough.js"></script>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; background: #0d0f18; font-family: system-ui, -apple-system, 'Segoe UI', sans-serif; }
  @keyframes floatHero {
    0% { transform: translateY(18px) scale(0.96); }
    50% { transform: translateY(-14px) scale(1.03); }
    100% { transform: translateY(18px) scale(0.96); }
  }
  @keyframes fadeSlide {
    0% { opacity: 0; transform: translateY(28px); }
    100% { opacity: 1; transform: translateY(0); }
  }
  #hero-card { animation: floatHero 6s ease-in-out infinite; }
  #cta-pill { animation: fadeSlide 0.6s ease-out 5.6s both; }
</style>
</head>
<body>
  <div id="stage" data-composition-id="product-cutout-hero" data-start="0" data-width="1080" data-height="1920" data-duration="8"
       style="position:relative;overflow:hidden;width:1080px;height:1920px;background:radial-gradient(ellipse at 50% 42%, #ffd45138, #1c2033 48%, #0c0e16 88%)">
    <div id="bg-word" class="clip" data-start="0" data-duration="8" data-track-index="0"
         style="position:absolute;left:4%;width:92%;top:18%;text-align:center;font:900 184px/0.92 system-ui;letter-spacing:-0.05em;color:rgba(255,255,255,0.12);z-index:1">
      EDITION 01
    </div>
    <div id="hero-card" class="clip" data-start="0" data-duration="8" data-track-index="1"
         style="position:absolute;left:18%;top:26%;width:64%;height:42%;border-radius:48px;background:linear-gradient(145deg,#2b314d,#171a29);border:2px solid rgba(255,255,255,0.16);box-shadow:0 44px 70px rgba(0,0,0,0.58);display:grid;place-items:center;color:#fff;font:700 42px/1.2 system-ui;text-align:center;padding:40px;z-index:2">
      Drop your product cutout here
    </div>
    <div id="headline" class="clip cap-hype" data-start="0.3" data-duration="4.8" data-track-index="2"
         style="position:absolute;left:8%;width:84%;top:8%;text-align:center;font:800 68px/1.12 system-ui;z-index:3">
      <span class="word word-already-narrated">Crafted</span>
      <span class="word word-being-narrated">for</span>
      <span class="word">everyday</span>
    </div>
    <div id="cta-pill" class="clip" data-start="5.6" data-duration="2.4" data-track-index="3"
         style="position:absolute;left:18%;width:64%;bottom:10%;padding:26px 36px;border-radius:999px;background:#ffd451;color:#11131b;text-align:center;font:800 48px/1.1 system-ui;z-index:4">
      Shop the drop
    </div>
    <svg id="doodle-underline" class="clip" data-start="5.6" data-duration="2.4" data-track-index="4"
         viewBox="0 0 1080 1920" style="position:absolute;inset:0;width:100%;height:100%;z-index:5;pointer-events:none"></svg>
  </div>
  <script>
    (function () {
      if (!window.rough) return;
      var svg = document.getElementById("doodle-underline");
      if (!svg) return;
      var rc = rough.svg(svg);
      svg.appendChild(rc.line(260, 1790, 820, 1790, { seed: 42, stroke: "#ffd451", strokeWidth: 7, roughness: 1.6 }));
    })();
  </script>
</body>
</html>`
    },
  },
  {
    slug: "kinetic-captions-reel",
    name: "Kinetic Captions Reel",
    format: "9:16",
    width: 1080,
    height: 1920,
    duration: 9,
    category: "Captions",
    description:
      "Fast vertical social reel showcasing PyCaps-styled word beats inside TikTok/Reels safe margins.",
    runtimes: ["captions"],
    build() {
      return `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<link rel="stylesheet" href="lib/captions.css">
<style>
  body { margin: 0; background: #101218; font-family: system-ui, -apple-system, 'Segoe UI', sans-serif; }
  @keyframes popBeat {
    0% { opacity: 0; transform: scale(0.86); }
    100% { opacity: 1; transform: scale(1); }
  }
  .beat { animation: popBeat 0.28s cubic-bezier(0.22,1,0.36,1) both; }
</style>
</head>
<body>
  <div id="stage" data-composition-id="kinetic-captions-reel" data-start="0" data-width="1080" data-height="1920" data-duration="9"
       style="position:relative;overflow:hidden;width:1080px;height:1920px;background:linear-gradient(165deg,#181b2c,#0d0f17 65%,#1f1530)">
    <div id="hook-tag" class="clip" data-start="0" data-duration="3" data-track-index="0"
         style="position:absolute;left:10%;width:80%;top:14%;text-align:center;font:700 38px/1.2 system-ui;letter-spacing:0.14em;text-transform:uppercase;color:#a599ff">
      3-SECOND HOOK
    </div>
    <div id="beat-1" class="clip beat cap-explosive" data-start="0" data-duration="3" data-track-index="1"
         style="position:absolute;left:8%;width:84%;top:40%;text-align:center;font:900 84px/1.15 system-ui">
      <span class="word word-already-narrated">STOP</span>
      <span class="word word-being-narrated">SCROLLING</span>
    </div>
    <div id="beat-2" class="clip beat cap-vibrant" data-start="3" data-duration="3" data-track-index="1"
         style="position:absolute;left:8%;width:84%;top:40%;text-align:center;font:900 78px/1.15 system-ui">
      <span class="word word-already-narrated">EDIT</span>
      <span class="word word-being-narrated">FASTER</span>
      <span class="word">LOCALLY</span>
    </div>
    <div id="beat-3" class="clip beat cap-hype" data-start="6" data-duration="3" data-track-index="1"
         style="position:absolute;left:8%;width:84%;top:40%;text-align:center;font:900 80px/1.15 system-ui">
      <span class="word word-already-narrated">TRY</span>
      <span class="word word-being-narrated">DOODLE</span>
      <span class="word">DESK</span>
    </div>
  </div>
</body>
</html>`
    },
  },
  {
    slug: "doodle-callout-explainer",
    name: "Doodle Callout Explainer",
    format: "16:9",
    width: 1920,
    height: 1080,
    duration: 8,
    category: "Motion",
    description:
      "Landscape 16:9 explainer combining crisp editorial copy with deterministic seeded Rough.js hand-drawn boxes, arrows, and circles.",
    runtimes: ["rough"],
    build() {
      return `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<script src="lib/rough.js"></script>
<style>
  body { margin: 0; background: #faf8f3; font-family: system-ui, -apple-system, 'Segoe UI', sans-serif; }
</style>
</head>
<body>
  <div id="stage" data-composition-id="doodle-callout-explainer" data-start="0" data-width="1920" data-height="1080" data-duration="8"
       style="position:relative;overflow:hidden;width:1920px;height:1080px;background:radial-gradient(circle at 20% 20%,#ffffff,#f2ede2)">
    <div id="title" class="clip" data-start="0" data-duration="8" data-track-index="0"
         style="position:absolute;left:8%;top:12%;width:84%;font:800 84px/1.08 system-ui;letter-spacing:-0.03em;color:#17171c">
      How local agentic editing works
    </div>
    <div id="step-1" class="clip" data-start="0.8" data-duration="7.2" data-track-index="1"
         style="position:absolute;left:9%;top:44%;width:24%;text-align:center;font:700 42px/1.2 system-ui;color:#1e1e26">
      1. Drop assets &amp; reference
    </div>
    <div id="step-2" class="clip" data-start="2.4" data-duration="5.6" data-track-index="2"
         style="position:absolute;left:38%;top:44%;width:24%;text-align:center;font:700 42px/1.2 system-ui;color:#1e1e26">
      2. Agent runs skills
    </div>
    <div id="step-3" class="clip" data-start="4.0" data-duration="4.0" data-track-index="3"
         style="position:absolute;left:67%;top:44%;width:24%;text-align:center;font:700 42px/1.2 system-ui;color:#1e1e26">
      3. Export MP4 locally
    </div>
    <svg id="doodles" class="clip" data-start="0.4" data-duration="7.6" data-track-index="4"
         viewBox="0 0 1920 1080" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none"></svg>
  </div>
  <script>
    (function () {
      if (!window.rough) return;
      var svg = document.getElementById("doodles");
      if (!svg) return;
      var rc = rough.svg(svg);
      svg.appendChild(rc.rectangle(150, 410, 500, 230, { seed: 11, stroke: "#5542d9", strokeWidth: 5, roughness: 1.7 }));
      svg.appendChild(rc.rectangle(710, 410, 500, 230, { seed: 22, stroke: "#5542d9", strokeWidth: 5, roughness: 1.7 }));
      svg.appendChild(rc.rectangle(1270, 410, 500, 230, { seed: 33, stroke: "#d97706", strokeWidth: 6, roughness: 1.7 }));
      svg.appendChild(rc.line(655, 525, 705, 525, { seed: 44, stroke: "#17171c", strokeWidth: 5 }));
      svg.appendChild(rc.line(1215, 525, 1265, 525, { seed: 55, stroke: "#17171c", strokeWidth: 5 }));
    })();
  </script>
</body>
</html>`
    },
  },
  {
    slug: "vox-explainer",
    name: "Vox Editorial Explainer",
    format: "16:9",
    width: 1920,
    height: 1080,
    duration: 8,
    category: "Templates",
    description:
      "Editorial newspaper-grid explainer with yellow highlight pull quote and animated data comparison bars.",
    runtimes: [],
    build() {
      return `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<style>
  body { margin: 0; background: #16181f; font-family: Georgia, serif; }
  @keyframes growA { from { width: 0; } to { width: 32%; } }
  @keyframes growB { from { width: 0; } to { width: 78%; } }
  #bar-a { animation: growA 1.2s ease-out 1s both; }
  #bar-b { animation: growB 1.4s ease-out 2s both; }
</style>
</head>
<body>
  <div id="stage" data-composition-id="vox-explainer" data-start="0" data-width="1920" data-height="1080" data-duration="8"
       style="position:relative;overflow:hidden;width:1920px;height:1080px;background-color:#15171d;background-image:linear-gradient(rgba(255,255,255,0.05) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,0.05) 1px,transparent 1px);background-size:64px 64px">
    <div id="kicker" class="clip" data-start="0" data-duration="8" data-track-index="0"
         style="position:absolute;left:8%;top:10%;padding:10px 22px;background:#ffe047;color:#121318;font:700 28px/1 system-ui;letter-spacing:0.12em;text-transform:uppercase">
      EXPLAINER · CHAPTER 01
    </div>
    <div id="quote" class="clip" data-start="0.4" data-duration="7.6" data-track-index="1"
         style="position:absolute;left:8%;top:22%;width:84%;color:#f7f7fa;font:700 76px/1.12 Georgia,serif">
      Why code-driven timelines make revisions effortless.
    </div>
    <div id="bar-a" class="clip" data-start="1" data-duration="7" data-track-index="2"
         style="position:absolute;left:8%;top:62%;height:78px;background:#6b7280;color:#fff;display:flex;align-items:center;padding:0 28px;font:700 32px/1 system-ui;border-radius:8px;overflow:hidden;white-space:nowrap">
      Manual re-renders
    </div>
    <div id="bar-b" class="clip" data-start="2" data-duration="6" data-track-index="3"
         style="position:absolute;left:8%;top:74%;height:78px;background:#ffe047;color:#121318;display:flex;align-items:center;padding:0 28px;font:800 32px/1 system-ui;border-radius:8px;overflow:hidden;white-space:nowrap">
      Deterministic HTML + Agent Skills
    </div>
  </div>
</body>
</html>`
    },
  },
  {
    slug: "gl-transition-showcase",
    name: "GL Shader Transition Reel",
    format: "9:16",
    width: 1080,
    height: 1920,
    duration: 6,
    category: "Transitions",
    description:
      "Vertical two-scene showcase wired to Doodle Desk’s offline WebGL gl-transitions runtime (CrossZoom shader).",
    runtimes: ["gl-transitions"],
    build() {
      return `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<script src="lib/gl-transitions.js"></script>
<style>
  body { margin: 0; background: #0c0d14; font-family: system-ui, -apple-system, 'Segoe UI', sans-serif; }
</style>
</head>
<body>
  <div id="stage" data-composition-id="gl-transition-showcase" data-start="0" data-width="1080" data-height="1920" data-duration="6"
       style="position:relative;overflow:hidden;width:1080px;height:1920px;background:#0c0d14">
    <canvas id="gl-stage" class="clip" data-start="0" data-duration="6" data-track-index="0" width="1080" height="1920"
            style="position:absolute;inset:0;width:100%;height:100%"></canvas>
    <div id="caption-a" class="clip" data-start="0" data-duration="2.8" data-track-index="1"
         style="position:absolute;left:8%;width:84%;bottom:14%;text-align:center;font:800 68px/1.1 system-ui;color:#fff;text-shadow:0 4px 20px rgba(0,0,0,0.6)">
      Scene One
    </div>
    <div id="caption-b" class="clip" data-start="3.2" data-duration="2.8" data-track-index="1"
         style="position:absolute;left:8%;width:84%;bottom:14%;text-align:center;font:800 68px/1.1 system-ui;color:#ffd451;text-shadow:0 4px 20px rgba(0,0,0,0.6)">
      GL CrossZoom
    </div>
  </div>
  <script>
    (function () {
      function makePlate(c1, c2, label) {
        var c = document.createElement("canvas");
        c.width = 1080; c.height = 1920;
        var ctx = c.getContext("2d");
        var g = ctx.createLinearGradient(0, 0, 1080, 1920);
        g.addColorStop(0, c1); g.addColorStop(1, c2);
        ctx.fillStyle = g; ctx.fillRect(0, 0, 1080, 1920);
        ctx.fillStyle = "rgba(255,255,255,0.16)";
        ctx.font = "900 180px system-ui";
        ctx.textAlign = "center";
        ctx.fillText(label, 540, 980);
        return c;
      }
      var from = makePlate("#281f5c", "#101222", "BEFORE");
      var to = makePlate("#b45309", "#1a131f", "AFTER");
      var canvas = document.getElementById("gl-stage");
      function draw(time) {
        var p = Math.max(0, Math.min(1, (time - 2.3) / 1.4));
        if (window.GLTransition && window.GLTransition.render(canvas, from, to, "CrossZoom", p)) return;
        var ctx = canvas.getContext("2d");
        if (ctx) ctx.drawImage(p < 0.5 ? from : to, 0, 0);
      }
      draw(0);
      window.__timelines = window.__timelines || [];
      window.__timelines.push({ seek: draw });
    })();
  </script>
</body>
</html>`
    },
  },
]

function listTemplates() {
  return TEMPLATES.map(({ build: _build, ...meta }) => meta)
}

async function createFromTemplate(library, slug, project = "") {
  const tpl = TEMPLATES.find((t) => t.slug === slug)
  if (!tpl) throw Error("Unknown starter template: " + slug)
  const id = randomUUID()
  const dir = join(
    await library.ensureProject(project),
    "Videos",
    "Template - " + id
  )
  await directory(dir)
  await directory(join(dir, "assets"))
  for (const rt of tpl.runtimes) await installRuntime(dir, rt)
  const html = tpl.build()
  const info = await inspectComposition({ dir, video: {} }, html)
  if (!info) throw Error("Invalid template composition.")
  const meta = {
    id,
    title: tpl.name,
    time: Date.now(),
    version: 1,
    generated: "",
    sourceReel: false,
    ...info,
  }
  const seed = {
    role: "assistant",
    text: "Created from starter template: " + tpl.name + ". " + tpl.description,
    assets: [],
  }
  await atomic(join(dir, "index.html"), html)
  await atomic(join(dir, "video.json"), meta)
  await atomic(join(dir, "conversation.jsonl"), JSON.stringify(seed) + "\n")
  const video = { ...meta, project, messages: [seed] }
  library.records.set(id, { dir, video })
  return video
}

async function scaffoldTemplate(dir, slug) {
  const tpl = TEMPLATES.find((t) => t.slug === slug)
  if (!tpl) throw Error("Unknown starter template: " + slug)
  for (const rt of tpl.runtimes) await installRuntime(dir, rt)
  const html = tpl.build()
  return { slug: tpl.slug, name: tpl.name, runtimes: tpl.runtimes, html }
}

module.exports = { listTemplates, createFromTemplate, scaffoldTemplate }
