# Doodle Desk

> **Built on [Chop](https://github.com/ReedG20/chop) by Reed Grenager.**
>
> Doodle Desk is an independent community **fork and Windows port** of **[Chop](https://trychop.dev)** — an awesome open-source AI video editor originally built for macOS. I loved Chop so much that I ported it to Windows and expanded it with 50 editing skills.
>
> If you like Doodle Desk, please support the original creator by giving **[ReedG20/chop](https://github.com/ReedG20/chop) a ⭐ Star on GitHub**!
>
> *Doodle Desk is an independent fork under AGPL-3.0 and is not affiliated with or endorsed by Chop or Reed Grenager.*

[⭐ Star Original Chop](https://github.com/ReedG20/chop) · [Original Chop for Mac](https://trychop.dev) · [50 Editing Skills](docs/Doodle-Desk-verification.md) · [User Guide](docs/guide.md) · [Report a Bug](https://github.com/Jatinprajapati7869/Doodle-Desk/issues/new/choose) · [Contribute](CONTRIBUTING.md)

---

Doodle Desk is a free, open-source AI video editor for **Windows** (and macOS from source). Drop in your footage, describe what you want or pick from 50 built-in editing skills, preview changes non-destructively, and refine everything in a full timeline editor. It runs the **Claude Code** or **Codex CLI** you already have, locally on your machine, with your own plan.

## What Doodle Desk adds on top of Chop

- **Windows x64 port.** Native Windows window chrome, Windows Settings and media details, `Ctrl` keyboard shortcuts, and a portable Windows build with bundled FFmpeg, FFprobe, and MP4 renderer.
- **50 video editing skills.** Built-in tools across five categories — Intelligent editing, Storytelling & retention, Motion graphics & VFX, Color & audio, and Delivery & QC. See [docs/Doodle-Desk-verification.md](docs/Doodle-Desk-verification.md) for all 50 tools and their current capabilities and limitations.
- **Director.** Coordinate multi-skill editing plans from a brief, with per-project saved plans and protected ranges.
- **Non-destructive previews & variations.** Preview any skill edit before saving it as a separate library cut, keeping original media untouched.
- **Timeline keyframes & GPU encoding.** Set, remove, and undo motion keyframes directly in the timeline, with optional hardware encoding (such as `h264_nvenc`) and automatic CPU fallback plus post-export MP4 verification.
- **Original Doodle Desk branding.** Separate app identity and original SVG icon (`apps/desktop/art/doodle-desk.svg`) in compliance with Chop's [TRADEMARK.md](TRADEMARK.md).

## Core features inherited from Chop

- **Edit by asking.** Describe a change, or comment on a frame or a range of the timeline using Claude Code or Codex CLI.
- **Edit by hand.** Trim, split, move, and restyle the same cut in a full timeline editor.
- **Reuse a look.** Save your best edits as styles and apply them to the next video.
- **Keep your files.** Projects, footage, and drafts live in local folders on your machine.

## Windows x64 — Build & Run

Requires **Node.js 22.19+** and **Bun 1.4.4**. From the repository root in PowerShell:

```powershell
git clone https://github.com/Jatinprajapati7869/Doodle-Desk.git
cd Doodle-Desk
bun install --frozen-lockfile
bun run package:win
& ".\release\Doodle Desk-win32-x64\Doodle Desk.exe"
```

Keep the entire `Doodle Desk-win32-x64` folder together. This is a portable unsigned build that bundles FFmpeg and FFprobe. HyperFrames downloads its headless browser on first export unless you set `CHOP_HEADLESS_DIR` to an unpacked Windows Chrome Headless Shell folder before packaging.

- **Transcription & URL downloads:** Install `whisper-cli.exe` and `yt-dlp.exe` on `PATH`.
- **AI agents:** Sign in to **Codex** or **Claude Code** separately for AI edits. The sample project and local skills work without either agent.
- **Shortcuts:** Press **Ctrl+K** for commands, **Ctrl+,** for Settings, and **Alt** for the menu bar.

### Running tests on Windows

```powershell
# Unit & 50-skill media tests
bun run test:unit

# Isolated hidden Electron desktop tests
bun run test:desktop
```

To test a packaged build, set `CHOP_APP` to the absolute path of `Doodle Desk.exe`. Set `CHOP_RENDER_TEST=1` to include MP4 export verification, and `CHOP_SHOTS` to an existing absolute directory to capture screenshots.

## Development (Windows & macOS)

```sh
git clone https://github.com/Jatinprajapati7869/Doodle-Desk.git
cd Doodle-Desk
bun install --frozen-lockfile
bun run dev
```

For a production build, run `bun run build` and `bun run start`. Restart Electron after changing the main process or preload scripts.

### Want the official macOS app?

For macOS (Apple Silicon, macOS 14+), grab the official signed and notarized build directly from the original project at **[trychop.dev](https://trychop.dev)**!

You can also build macOS packages from source here with `bun run package:mac` (requires Xcode 26+, FFmpeg/ffprobe, uv, CMake, and pkg-config).

## Credits & Attribution

All foundational architecture, timeline engine, agent integration, and original design belong to **[Chop](https://github.com/ReedG20/chop)** created by **Reed Grenager** ([trychop.dev](https://trychop.dev)).

- Original repository: **https://github.com/ReedG20/chop**
- Original website: **https://trychop.dev**

Please go give **[Chop](https://github.com/ReedG20/chop)** a ⭐ star on GitHub — none of this would exist without it!

## Contribute

Pull requests and bug reports for the Windows port and Doodle Desk skills are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) before you start, and report security issues [privately](SECURITY.md). If your fix or feature applies to upstream Chop, consider contributing it to [ReedG20/chop](https://github.com/ReedG20/chop) as well.

## License

Doodle Desk is licensed under the **[GNU Affero General Public License v3.0](LICENSE)** (AGPL-3.0-only), inherited from Chop. You can use, change, share, and sell it. If you share a modified version or let people use one over a network, you must offer them its source under the same license.

The Chop name, logo, and app icon belong to Reed Grenager and are not covered by the AGPL license — see [TRADEMARK.md](TRADEMARK.md). Third-party components keep their own licenses. Videos you make with Doodle Desk are yours.
