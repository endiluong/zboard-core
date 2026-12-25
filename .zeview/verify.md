<!--
Format adapted from pstack's create-verification-skill.
Copyright (c) 2026 Lauren Tan. MIT License, see LICENSES/pstack-MIT.txt in the Zeview repo.
-->

# Verify zboard-core

How an agent that has never seen this repo starts the example app, drives it like a user and proves a change works. Read cold, mid-task. On the owner's PC everything runs inside WSL Ubuntu, in a clone under `~/zv/`. On GitHub Actions (`CI=true`) see "On CI" below.

## Launch

- Install: `npm ci` (once per checkout or worktree)
- Build: `npm run build -w example`. It reads the packages' TypeScript source, so build again after every change in `packages/` or `example/`.
- Start, from the checkout under test:

  ```bash
  python3 "$ZEVIEW_PLUGIN/scripts/zeview-app.py" start --run-dir "$RUN_DIR" \
    --base-port 3400 --data-dir "$WORK_DIR/$RUN_ID/data" \
    --health "http://127.0.0.1:{port}/moodboard.html" -- \
    npx vite preview example --host 127.0.0.1 --port "{port}" --strictPort
  ```

  It prints `port=`; use that port everywhere below. `$ZEVIEW_PLUGIN` is the plugin root, `$WORK_DIR` is `work_dir` from `zeview-locate.sh`. The app keeps no data.
- Ready when: the start command returns
- Health URL: `http://127.0.0.1:{port}/moodboard.html`
- Stop: `python3 "$ZEVIEW_PLUGIN/scripts/zeview-app.py" stop --run-dir "$RUN_DIR"`

Never use ports 3000 and 3200 on the owner's PC: they belong to ZBoard.

## Doctor

```bash
python3 "$ZEVIEW_PLUGIN/scripts/zeview-app.py" status --run-dir "$RUN_DIR"
for page in react vue moodboard; do curl -sf "http://127.0.0.1:$PORT/$page.html" | grep -o '<title>.*</title>'; done
```

Three titles that start with "Board engine".

## Environments

| name | how verify reaches it | notes |
| --- | --- | --- |
| local | the Launch section above | made-up cards, nothing is saved |
| ci | the Launch section above, on the runner | see "On CI" |

npm is prod: read it with `npm view`, never publish, tag or run `npm run release` without `-- --dry-run`.

## Drive

- Harness: headless Chromium through `e2e/lib.mjs` (`launch`, `drag`, `center`, `check`, `done`). Another browser: `PW_BROWSER=<path>` or `PW_CHANNEL=chrome`. Only if it says that the browser is missing: `npx playwright-core install chromium`.
- Handles: an element is `[data-element-id="<id>"]`, with `data-selected` while it is selected; `[data-handle="resize"]` and `[data-handle="connect"]` are inside a selected one. The buttons are `100%`, `Fit` and `Undo`. The selection box is `.marquee`, a line `.lines path`.
- Ready-made: `ZB_URL=http://127.0.0.1:$PORT OUT=$RUN_DIR/moodboard node .zeview/helpers/drive-moodboard.mjs` prints PASS and FAIL lines and takes screenshots.
- A change with nothing to see (types, the build, a function): prove it with a test in `packages/<name>/test/`, or a small script against the built package.

## Evidence

- What to capture: the action and the resulting state; the PASS and FAIL output of each script into `$RUN_DIR/<feature>/out.txt`.
- Where: `$RUN_DIR/<feature-id>/`.
- Screenshots become public. They show only the example's cards.

## Isolation

- Two instances run side by side: each has its own port and checkout. `npm run e2e` serves the build on a free port of its own.
- Two checkouts may not share `node_modules`: its links to `packages/` would test the other one.

## On CI

When `CI=true` (GitHub Actions, `.github/workflows/zeview.yml`):

- Nobody is watching. Where a Zeview skill says to ask the user, take the safe choice, don't do the step, and say so in the evidence pack.
- Node 22, the Claude Code CLI, `gh`, git identity and Chromium with its system deps are installed already. Don't install system packages or use `sudo`.
- For a change that can be seen, take screenshots and upload them with the plugin's `scripts/zeview-upload.sh`, as the profile's Media line says. If the upload fails, say so at the top of "Needs your attention".
- The pack replaces only the text between the `zeview:evidence` markers.
- Never approve the "Owner approval" check.

## Cleanup

- Stop the run's server as above. Everything under `$RUN_DIR` stays.

## Feature map

| feature | file | linked checks |
| --- | --- | --- |
| Gestures on a board, in React and Vue | [features/gestures.md](features/gestures.md) | `npm run e2e`, `packages/core/test`, `packages/dom/test` |
| The moodboard example | [features/moodboard.md](features/moodboard.md) | `.zeview/helpers/drive-moodboard.mjs` |
| The packages as npm gives them | [features/packages.md](features/packages.md) | `npm run test:pack` |

## Notes

- `media/moodboard.gif` and `media/ipad.png` are in the READMEs. After a change of the moodboard's looks, `node media/record.mjs` makes the GIF again (needs ffmpeg).
- The React and Vue READMEs hold `example/App.*` and `example/board.css` word for word; `npm run test:pack` compares them.
