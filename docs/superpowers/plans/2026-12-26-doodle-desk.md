# Doodle Desk Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox syntax for tracking.

**Goal** Rename the Windows editor, give it an original icon and ship all 50 independently usable skills with reversible results.

**Architecture** Keep the Electron bridge and HyperFrames compositions. The Director produces typed requests and the main process validates and stages operations on copies before publication.

**Tech Stack** Bun, Electron, React, TypeScript, Node, FFmpeg, FFprobe, HyperFrames, Playwright and optional local model workers.

**Spec** docs/superpowers/specs/2026-12-26-doodle-desk-design.md

## Global Constraints

Windows x64 first. Keep macOS source compatibility. Preserve original media, legacy identifiers, attribution and manual edits. No implicit network transfers, model installs or publication. Test hidden at 940 by 620 in both themes. Each numbered skill inherits its exact input, output and acceptance requirement from the approved catalog. Never count prompt templates as completed skills.

## Review Focus

- Existing profile in use or unreadable must leave both profiles untouched.
- Repeated source footage must map by instance and track.
- Concurrent edits must invalidate stale previews.
- Worker cancellation and missing models must leave no partial published result.
- A wrong-language transcript or an unmapped animation must require manual review.

All paths below are relative to apps/desktop. For each task run the named regression before implementation to confirm failure, then rerun for green. Commit only task paths when a Git checkout is available. This workspace has no .git directory.

### 1. Identity and continuity

- [ ] Add identity.test.mjs for custom library paths, existing destination, profile locks, interrupted import and test profile overrides. Run node --test identity.test.mjs.
- [ ] Implement profile.cjs with resolveProfile(app, testing) and importProfile(source, destination, options). Stage copies, validate draft and library access, and switch atomically. Integrate before locking in main.cjs and add opt-in import in src/GettingStarted.tsx.
- [ ] Replace visible branding in src, panel.cjs, package.json, index.html, main.cjs, providers.cjs and packaging. Design an original folded-paper pencil mark, export art/doodle-desk.png and multi-resolution Windows icon. Give the fork a distinct ID. Disable upstream publishing, metrics and updates. Retain internal schemes and legal attribution.
- [ ] Run identity tests and onboarding-smoke.mjs, verify installed branding and restored drafts.

### 2. Skill workspace and review

- [ ] Write skills.test.mjs for 50 unique IDs, bad parameters, stale previews, duplicate sources and unmapped clips. Run node --test skills.test.mjs.
- [ ] Create skills/registry.cjs and skills/review.cjs. Define describe(id), preview({videoId,revision,skillId,range,options}), apply(candidateId,acceptedIds) and discard(candidateId). Stage through variations.cjs, validate in projects.cjs and persist revisions in history.cjs. Expose via library.cjs, preload.cjs and src/library.ts.
- [ ] Integrate src/Skills.tsx and src/skills.css into src/App.tsx sidebar, selection and palette. Show readiness, selection, controls, synchronized comparison, reasons and review actions. Add track locks, markers, keyframes and linked audio in src/TimelineEditor.tsx and timeline.cjs.
- [ ] Run skills.test.mjs and skills-smoke.mjs for keyboard use, unsent drafts, undo, reopen and no-media states.

### 3. Analysis, speech and first usable cut

- [ ] Add analysis.test.mjs fixtures for timecoded speech, silence, broken media, no GPU and canceled jobs. Run node --test analysis.test.mjs.
- [ ] Build skills/analysis.cjs and skills/models.cjs with analyze(source,features,signal) and ensureModel(id,consent). Cache by hash and version, validate downloads, expose model size, removal and CPU fallback in panel.cjs. Reuse processing.cjs and speech.cjs.
- [ ] Implement 2, 8, 22 and 49 in skills/speech.cjs and skills/quality.cjs. Map transcript words to clip instances, preserve handles, generate editable captions and decode output for verification in edits.cjs.
- [ ] Exercise failure and success fixtures and verify timing within one frame after export.

### 4. Assembly and storytelling

- [ ] Add skills/assembly.test.mjs and skills/story.test.mjs with labeled scene, take, angle, interview, silent, comedy and sports fixtures. Run both via node --test.
- [ ] Implement 1, 3–7, 9–10 in skills/assembly.cjs using scored source ranges, audio correlation and continuity evidence. Implement 11–20 in skills/story.cjs as inspectable timecoded edits and reports.
- [ ] Implement skills/director.cjs propose(brief,context) using validated registry operations, genre override, protected ranges and up to three independent cuts. Isolate proposals from direct agent sessions in agents.cjs and providers.cjs. Recompute dependencies after rejection.
- [ ] Verify all 18 skills with per-skill success and rejection cases and compare applied edits with reopened timelines.

### 5. Motion, picture and audio

- [ ] Add skills/effects.test.mjs and skills/sound.test.mjs for lost tracks, masks, small frames, high motion, mixed audio and unavailable models. Run both via node --test.
- [ ] Implement 21, 23–30 in skills/motion.cjs. Compile timed graphics to editable layers, use worker tracking and mattes, and preserve timing through speed curves.
- [ ] Implement 31–35 in skills/picture.cjs and 36–40 in skills/sound.cjs using local filters, analysis and licensed or user-provided assets. Expose bypass previews, strength, warnings and cancellation.
- [ ] Verify all 19 results on rendered frames and decoded audio, including source hashes and CPU-only runs.

### 6. Delivery, memory and critique

- [ ] Add skills/delivery.test.mjs for vertical crops, speaker turns, unsupported language pairs, disputed claims and resettable preferences. Run node --test skills/delivery.test.mjs.
- [ ] Implement 41–48 and 50 in skills/delivery.cjs with independent variations, approved brand rules, supplied references, timed subtitle translation, still export and evidence-linked revisions. Verify English bidirectionally with Spanish, French, Hindi and Simplified Chinese.
- [ ] Add project-scoped preference storage and explicit learning controls in panel.cjs. Verify all nine skills and deletion of learned history.

### 7. Release verification

- [ ] Include every runtime module and asset in package-win.mjs. Register all tests in test-desktop.mjs. Run bun run test:desktop from the root and fix regressions.
- [ ] Build with bun run package:win. Rerun with CHOP_APP pointing to Doodle Desk.exe and CHOP_RENDER_TEST=1. Inspect screenshots, staged migration, cancellation, MP4 decode and ZIP contents.
- [ ] Publish a local verification matrix for all 50 capabilities with required models, limitations and observed results. Keep the previous package available for rollback.
