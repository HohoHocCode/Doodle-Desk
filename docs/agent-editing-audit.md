# Doodle Desk agent editing audit

This document records the original baseline before the photo workflow changes. See [the guide](guide.md) for current behavior.

Windows x64 · 2026-12-27 · main at 0f8e67e

The target is an editable video made by the user's existing coding agent from local photos, a reference and a brief. The first proof should be a 15-second vertical product ad. A shot of a person speaking requires suitable source footage. When that footage is absent, offer motion graphics or ask for the clip before promising that shot.

## What failed in isolated tests

| Priority | Test and observation | Consequence and repair |
| --- | --- | --- |
| P0 | In the hidden desktop app at 940 × 620, import `art/meadow.webp` through the Skills file input. The source list reads “Import footage” and Plan an edit is disabled. Calling the Product ad preview service directly with that image and copy returns “Select a range between 0.1 seconds and 60 minutes.” FFprobe reports 2400 × 1868 and zero duration. | [Source filtering](../apps/desktop/src/Skills.tsx#L106) and [analysis](../apps/desktop/skills/analysis.cjs#L127) independently exclude stills. Give images an explicit display duration in the plan. Skip audio and moving-footage analysis for stills. The [image cutaway branch](../apps/desktop/skills/engine.cjs#L264) also sits downstream of the same duration gate for secondary media. |
| P0 | Feed [the agent monitor](../apps/desktop/agent-workspace.cjs#L236) a closed 1080 × 1920 stage with duration 15. Both an empty stage and a stage containing only a throwing script return changed=true and duration=15. A missing local PNG correctly triggers rollback. | [Stage inspection](../apps/desktop/projects.cjs#L1024) reads metadata. It never executes the script. Keep fast draft previews, then run a separate final check for runtime errors, media readiness and visible output at representative times. Preserve the last verified cut and return actionable diagnostics to the agent. Allow intentional dark frames. |
| P1 | In the same monitor, a plain image pointing at the real WebP is accepted. [Timeline](../apps/desktop/timeline.cjs#L567) returns zero clips. A control with class clip, a stable ID, start, duration and track returns one clip. | A valid HTML preview can be impossible to revise manually. Supply a canonical editable scene example and check the resulting timeline. Warn about decorative or custom content separately from missing primary clips. |
| P1 | Open the sample project, choose Product, enter “15 second product ad with a call to action” and press Enter on Plan an edit. The selected base is Smart rough cut. | Product ad is a suggestion. [Plan an edit](../apps/desktop/src/Skills.tsx#L450) chooses rough cut, silence removal or highlights. [Director](../apps/desktop/skills/director.cjs#L5) only accepts four base operations. Route the brief to an agent plan with explicit duration, format, product, reference and CTA fields. Show what was understood before applying it. |

These probes exercise real desktop and backend boundaries with local fixtures. They do not establish what a particular live model did in a previous conversation.

## What the code connects today

1. [New projects](../apps/desktop/projects.cjs#L275) intentionally start with a zero-duration empty stage. An import alone should not be presented as a finished cut.
2. [Chat](../apps/desktop/agents.cjs#L21) serializes paths, notes, references and media metadata. [Codex](../apps/desktop/providers.cjs#L394) and [Claude](../apps/desktop/providers.cjs#L627) receive text. They can inspect files with their own tools. There is no guaranteed visual inspection of the product or reference before editing. Give them a local contact sheet, timecodes and a list of exact source roles. Keep reference media out of the output unless explicitly requested.
3. [Reference analysis](../apps/desktop/skills/reports.cjs) reports mean color, estimated shot length, cut count and frame change. [Style suggestions](../apps/desktop/suggestions.cjs#L374) are a separate mechanism. There is no required handoff of scene timings, type placement or transitions into the generated cut. Save a small editable reference breakdown alongside the brief.
4. [Skills preview](../apps/desktop/skills/review.cjs#L55) analyzes original assets and creates a separate cut. The current HTML is used for a revision check. Running a second skill on a saved cut can omit the first skill's layers. Preserve the independent preview option and add an explicit operation on the current revision. Test by adding a title, applying another operation and checking that title after reopen.
5. [Agent completion](../apps/desktop/agents.cjs#L493) can save an assistant reply with no changed targets. This is valid for questions. For an edit request, distinguish “answered”, “needs input”, “draft changed” and “verified”. A successful CLI exit alone gives no evidence that the requested edit exists.
6. [History](../apps/desktop/history.cjs#L38) freezes recognized media references and the [workspace prompt](../apps/desktop/agent-workspace.cjs#L141) instructs agents to keep CSS and JS inline. External local scripts and styles can change independently of HTML history. Either enforce inline project code or snapshot dependencies. Test undo after modifying an external stylesheet.
7. [Export](../apps/desktop/edits.cjs#L117) verifies dimensions, duration, expected audio, decoding and revision consistency. Keep these checks. A decodable blank video can still satisfy them. [Audio expectations](../apps/desktop/edits.cjs#L17) can miss a derived video under edit/ without original-source metadata. Test that case with a known audible input and a deliberately silent export.
8. [URL download](../apps/desktop/resources.cjs#L220) targets downloadable media through yt-dlp. Product pages need an explicit extraction and confirmation flow or a clear local upload fallback. In this checkout the app's tool lookup found Codex, but no Claude, yt-dlp or whisper-cli. These are local availability findings. They do not prevent local image editing with Codex.

## Windows validation

- Build, lint, typecheck, all 163 unit tests and three CI policy tests passed. The community integration test skipped. No live provider conversation or paid generation was initiated.
- `bun run test:desktop` passed startup recovery and stopped at [onboarding-smoke.mjs:123](../apps/desktop/onboarding-smoke.mjs#L123). It waits for Terminal while [the UI](../apps/desktop/src/GettingStarted.tsx#L52) says PowerShell. In a temporary copy, changing only that locator let the entire onboarding test pass. The production [launcher](../apps/desktop/library.cjs#L201) opens cmd.exe. Match the executable, instructions and platform-specific locator. The test stubs the actual launch, so it cannot verify the shell.
- Ran the later scripts independently. Attachment restoration and follow-up, audio, storage, clip tools, linked preview, Skills and Windows checks passed. A separate hidden Skills run exercised both appearances at 940 × 620, the Product and photo probes, preview/discard/save, keyframe undo and MP4 export with CHOP_RENDER_TEST enabled. The source app used the existing package's Chrome Headless Shell. The exported title fixture decoded successfully. This establishes a working renderer for a known composition.

- The [general smoke suite](../apps/desktop/smoke.mjs#L207) independently failed at line 220. It expects a native Settings page named General, but [the non-Mac test bridge](../apps/desktop/main.cjs#L114) only returns state. The dedicated Windows Settings test passed. Scope native assertions to macOS and keep shared tests running on Windows. Later assertions in this suite remain unverified.

## Release gate

Use an isolated project with two visibly different product photos, a three-shot reference video and a fixed brief requesting a 15-second 9:16 ad with an exact CTA. Drive the same flow once with a deterministic fixture and separately with each installed, authenticated CLI. Keep subscription-backed checks opt-in.

- Confirm the reference is used for style only. Show the product in the first second and the exact CTA in the last two seconds. Verify visible frames, timing and source identity.
- Reorder the photos by chat, change the CTA manually, then ask for a faster intro. Confirm the manual CTA survives. Undo, redo, close, reopen and compare frames.
- Interrupt halfway through a write, simulate a missing file, submit a no-op response and trigger a runtime error. Each should leave a recoverable draft or a clear request for input.
- Export, decode and inspect the MP4 at the same timecodes. Check the packaged Windows build as well as source. Exercise keyboard-only controls and both appearances at minimum size.
- Keep [the fixture agent](../apps/desktop/fixture.cjs#L340) for protocol tests. Its scripted MP4 and title edits cannot establish live creative quality. [CI](../.github/workflows/ci.yml) runs Linux unit tests and build checks. Add a Windows desktop job and a small render check.
