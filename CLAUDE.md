# zboard-core: working notes for Claude

The board engine of ZBoard (`endiluong/zboard`), as packages of its own. It is on npm as `zboard-core`,
`zboard-core-dom` and `zboard-core-react`.

## Where things run

- The owner works in **WSL Ubuntu** on Windows. Commands you give them are plain bash for the WSL terminal.
- Check changes in WSL before handing them over, not only in the cloud or on CI.

## Rules

- Dependencies go one way: `react` and `vue` -> `dom` -> `core`. The core has no DOM types and no dependencies; `core` and
  `dom` never import React or Vue. Packages use each other by name, never by a path. `npm run lint` checks this.
- Nothing about ZBoard's cards, server or looks belongs here. The app gets it through ids, `type`, policy and its own host.
- What moves with every pointer event stays out of the framework: `getTransient()`, painted by `dom` once per frame.
- One `commit` event per gesture, with the changes and what was there before.
- The React and Vue READMEs show `example/App.*` and `example/board.css` word for word; `npm run test:pack` checks it.
- The `zb-source` condition in `exports` lets the tests and the example read the TypeScript source. `pack.mjs` removes it.
- Each folder in `packages/` is its own npm package with its own version. `"private": true` means not released; a package
  that others need must be released with them.
- Never merge without the owner's own yes for that pull request, and never approve the "Owner approval" check or change
  the rules for `main` for them, even where your token could.
- Never publish. Only the owner releases, by hand or with the Release workflow (RELEASING.md).

## Before a pull request

```bash
npm run check && npm run test:pack
npm run build -w example && npm run e2e
```

A change that users should get needs a changeset (`npm run changeset`).

## Pull requests

`main` takes changes by pull request only, after the checks "Tests" and "Owner approval" (`.github/workflows/check.yml`).
The label `zeview` starts a Zeview review (`.github/workflows/zeview.yml`), again on every push; its setup is in `.zeview/`.
