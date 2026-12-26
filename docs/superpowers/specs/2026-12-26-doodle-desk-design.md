# Doodle Desk | Hybrid video editing studio

26 December 2026 · Proposed design for approval

## Intent and decisions

The user chose a hybrid editor, all 50 skills, all video genres and the name Doodle Desk. The remaining decisions below are proposals. Ship Windows x64 first while maintaining shared code compatibility with macOS. Keep the current Electron, React, HyperFrames, FFmpeg, Codex and Claude foundation.

Success means a user can import a recording, ask for a better cut, compare the result, keep individual changes, manually refine them, reopen the project and export the approved version. A skilled editor can run any skill directly on a selection. A newcomer can start with the sample without signing in.

## Approaches

A prompt library would be quick to distribute but cannot itself track motion or repair sound. A native-only engine offers precise local controls but would require rebuilding existing planning and conversation features. The user selected C. AI interprets the brief and proposes creative edits. Local tools perform measurable operations, preserve editable state and verify outputs.

## Product identity and continuity

Use Doodle Desk for visible branding, executable, window titles, menus, setup, prompts, package metadata, help and release artifacts. Use an original folded-paper and pencil icon and a distinct application ID. Retain upstream license, authorship and attribution. Preserve internal file formats, URL schemes, storage keys and IPC names to avoid breaking existing projects. Disable upstream updates, Community publishing and export reporting in the fork until independently configured. Keep local styles and imported community assets available.

Before acquiring the instance lock, select a dedicated Doodle Desk profile. For existing installations offer a one-time import while Chop is closed. Copy the old profile into a temporary destination, excluding caches and locks, verify library configuration and draft readability, then activate atomically. Never overwrite an existing Doodle Desk profile or modify the old profile. Preserve explicit test profile overrides. Resolve the old default Videos/Chop library as well as custom paths. Offer to copy projects into Videos/Doodle Desk by default with disk estimate and validation, or explicitly reuse the old folder with a shared-writes warning. Reauthorize inaccessible links and credentials. On failure keep originals, report the affected items and allow retry. Test packaged and developer profile locations.

## Editing experience

Keep the current workspace. Add Skills to the sidebar, command palette and selection menu. Search by outcome, media type and readiness. Each entry shows scope, inputs, cost estimate, editable controls, preview, requirements and limitations. Settings stays nonmodal with Models, Performance and Editing preferences. Use HugeIcons, keyboard navigation, light and dark themes and a usable 940 by 620 layout. Keep unsent prompts across navigation.

    Media and references → Brief → Suggested edits → Preview → Apply selected → Export
    Skills → Dialogue cleanup → Selected clips → Strength → Compare → Apply

The Director reads the brief, selected range, references, prior manual edits and available analysis. Infer genre and format with a user override, allow mixed genres and fall back to conservative edits when uncertain. Keep intentional pauses, chronology, quoted meaning and protected ranges. For “make it better”, first report concrete timecoded issues, then generate a reversible candidate. Offer up to three distinct versions on request. Show reasons and confidence, synchronize before/after playback by source time, and allow individual acceptance, rejection or regeneration. Recalculate dependent edits after rejection. Preserve all approved manual work unless explicitly targeted.

## Skill catalog and acceptance

Each entry requires working execution, controls, a preview or inspectable report, a failure case and an automated fixture. A prompt or disabled button alone never counts. The numbered lists define the minimum observable outcome.

### Assembly
1. Smart rough cut builds an editable sequence from ranked source ranges within a duration budget.
2. Silence removal shortens gaps above a threshold with adjustable handles and fades.
3. Filler removal marks timed words and previews cuts while preserving neighboring syllables.
4. Best take selection groups similar takes and compares clarity, focus and delivery.
5. Scene detection places adjustable boundaries at cuts and dissolves.
6. Jump cuts tighten selected speech with optional punch-ins and continuity checks.
7. Multicam aligns audio peaks or timecode, reports drift and keeps angles switchable.
8. Transcript editing maps text deletions to reversible source trims with word highlighting.
9. B-roll matches project media to spoken ideas, preserving dialogue and showing source attribution.
10. Continuity review flags duplicate frames, direction changes and mismatched adjacent shots for review.

### Story and pacing
11. Hooks propose alternative openings grounded in actual footage.
12. Retention analysis marks repetitive or slow passages with evidence. Label predictions as estimates.
13. Story restructuring offers movable chapters with source-linked excerpts.
14. Emotional pacing adjusts shot duration and pauses around user-marked beats.
15. Pattern interrupts suggest restrained visual changes at repetitive moments.
16. Highlights rank self-contained excerpts with lead-in and ending handles.
17. Documentary assembly organizes interviews and supporting material without altering quoted meaning.
18. Comedy timing varies pause and reaction lengths around marked punchlines.
19. Trailers condense selected story beats to a target length respecting spoiler exclusions.
20. Calls to action place user-approved copy at a natural break with editable duration.

### Graphics and motion
21. Kinetic type produces timed editable text layers with adjustable easing.
22. Dynamic captions highlight timed words with correction, line breaks and safe margins.
23. Smart zoom follows a chosen subject with bounded scale and smooth keyframes.
24. Tracking attaches a graphic to a selected region and flags lost tracks for correction.
25. Background removal generates a cached alpha matte with edge refinement and replacement preview.
26. Speed ramps interpolate speed keyframes while maintaining audio alignment.
27. Transitions choose cuts, fades or motion matches using available handles.
28. Infographics animate supplied data while preserving exact values and labels.
29. Screen editing follows recorded cursor events or detected UI regions with manual overrides.
30. Titles produce reusable title cards and lower thirds with editable text and duration.

### Picture and sound
31. Color correction adjusts exposure and white balance with clipping warnings.
32. Grading applies adjustable looks with a bypass comparison.
33. Shot matching balances selected shots against a reference frame.
34. Skin protection limits grade changes within an adjustable mask and shows the mask.
35. Stabilization smooths camera motion with a crop limit and shake comparison.
36. Voice enhancement applies speech EQ, compression and loudness matching.
37. Noise and echo repair offers separate strengths and level-matched audition.
38. Mixing balances dialogue, supplied music and effects with ducking and peak control.
39. Beat sync detects beats in user-supplied music and snaps eligible cuts within tolerance.
40. Sound design places local or licensed effects with editable gain and fades.

### Delivery and review
41. Shorts generates independent vertical variations with contextual starts and endings.
42. Reframing tracks subjects across aspect ratios and previews safe areas.
43. Podcast editing combines speaker turns, angle selection and highlight extraction.
44. Product ads assemble approved claims, demonstration footage and end cards.
45. Brand consistency stores approved type, palette, spacing and logo rules per project.
46. Reference analysis extracts pacing, palette and composition guidance without copying assets.
47. Subtitle translation preserves timecodes, supports glossary corrections and exports SRT or VTT.
48. Thumbnail selection ranks sharp representative frames and exports editable title layouts and stills.
49. Export checks inspect missing media, caption overlap, clipped sound, black frames, duration, dimensions and decode errors. Block broken renders and distinguish advisory findings.
50. Editing critique ranks timecoded issues against the brief and offers a separate revision for each.

## Execution and safeguards

Use a versioned registry with stable IDs, typed parameters, prerequisites, model and provider requirements, progress, cancellation, result validation and rollback. Store source IDs and ranges, operations, dependencies, revision hashes and review status in per-project sidecars. Compile changes into existing editable compositions, captions and derived files. Keep originals immutable. Stage operations on a variation, validate asset paths and timing, then publish one undoable revision. Reject stale writes, preserve concurrent manual edits, recover interrupted jobs on restart and clean only owned temporary files. Include track locks, keyframes, markers and linked audio in the timeline.

Cache proxies, waveforms, shots, transcripts, embeddings and tracking results by source hash, settings and engine version. Use background workers with bounded concurrency. Probe supported hardware and fall back to CPU or lower-resolution previews. Keep final renders at requested quality. Use local FFmpeg and FFprobe, an offline transcription engine, local vision and audio models, and the configured conversational agent for creative planning. Validate agent proposals as data before applying. Keep untrusted media text separate from instructions. Preserve existing agent permission choices. Disclose remote processing before sending project content. Never silently upload raw footage or install models. Offer verified, versioned model downloads with size, license, storage controls, cancellation and removal. Clearly identify unavailable capabilities and provide manual alternatives.

Remember only explicitly saved preferences by default. Make learning from accepted and rejected edits opt-in, local, inspectable, resettable and scoped by project or user. No automatic posting, public sharing, guaranteed audience outcomes or unrestricted asset sourcing.

## Proposed scope after technical review

- Review every Director and skill operation, including requests from existing conversations. Use a staging copy and restrict tools to that workspace. If a provider cannot enforce isolation, accept structured proposals only. Existing direct agent editing remains a separate explicit mode with a warning about file access and undo limits. Never resume a direct session automatically.
- Map edits by clip instance, track and source interval. Preserve custom scripts, animation and unmapped sections intact. When a trim cannot be mapped safely, mark the range for manual review and offer a separate rendered copy only with consent. Never silently flatten a composition.
- Proposed first verified speech and subtitle languages are English, Spanish, French, Hindi and Mandarin Chinese with Simplified Chinese text. Verify translation both ways between English and each other language. Add other pairs through compatible model packs with explicit coverage labels. Allow manual subtitle import for any language.

## Delivery and verification

1. Rename, migration, registry, review, undo and export safety. Exercise the full path first with skills 2, 8, 22 and 49.
2. Complete assembly, story and audio tools. Add the Director and reviewable variations.
3. Complete visual effects, color, packaging, translation, delivery and critique. Verify every catalog entry against its fixture before claiming all 50.

Use speech, silent footage, multicam, screen recordings, documentary interviews, comedy, sports, product demos, animation, gaming, vertical and mixed-format fixtures. Include missing assets, offline providers, large files, denied access, low disk, cancellation, GPU failure and interrupted migration. Verify timing against annotated samples, audio sync within one frame on controlled inputs, render dimensions and duration, undo and restoration, and unchanged source hashes. Review subjective edits with comparison examples. Run hidden desktop tests on source and Windows package, keyboard-only, both themes and minimum size. Verify the packaged MP4 by decoding it.

Builder choices include model selection after license and hardware evaluation, scoring weights, caching budgets, internal schemas and exact layout. Release in tested increments. No skill is complete until its output survives reopening and export where applicable.
