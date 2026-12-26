# Contributing to Doodle Desk

Thanks for helping! Doodle Desk is an independent community fork and Windows port of [Chop](https://github.com/ReedG20/chop) by Reed Grenager.

- For **Windows port fixes, 50-skill tools, and Doodle Desk features**, open an issue or PR right here on [Jatinprajapati7869/Doodle-Desk](https://github.com/Jatinprajapati7869/Doodle-Desk).
- For **upstream macOS Chop features and core fixes**, please consider contributing directly to [ReedG20/chop](https://github.com/ReedG20/chop) and giving it a ⭐ star!

## Before you start

- **Small fixes:** open a PR against `main`.
- **Larger features, new skills, or new dependencies:** [open an issue](https://github.com/Jatinprajapati7869/Doodle-Desk/issues/new/choose) first to discuss the approach.
- **Security problems:** report them [privately](SECURITY.md).

## Pull requests

1. Follow the build instructions in [README.md](README.md#windows-x64--build--run).
2. Make one focused change per PR and keep unrelated edits out.
3. Run the checks:

   ```sh
   bun run lint
   bun run typecheck
   bun run test:unit
   bun run test:desktop
   ```

4. Say what changed and how you tested it. For anything visible, include screenshots in light and dark mode.

AI-written code is welcome. You must have read it, run it, and be able to explain it. [AGENTS.md](AGENTS.md) documents the project conventions.

## Community and cloud features

The editor works completely locally without a backend. To work on Community features, connect your own Convex development deployment (`bunx convex dev --once` from `apps/desktop`). Do not test against upstream Chop's production service.

## License & Trademark

Doodle Desk is licensed under [AGPL-3.0](LICENSE). Please respect upstream Chop's trademark guidelines in [TRADEMARK.md](TRADEMARK.md).
