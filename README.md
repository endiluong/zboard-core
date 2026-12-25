# zboard-core

**The infinite canvas behind a moodboard app, as a library.** Pan, zoom, drag, resize, select, connect and undo, with mouse, pen and touch. You draw the cards; the engine moves them. For React, for Vue, or without a framework.

![A moodboard: a card is dragged, a line is pulled between two cards, a group is moved and put back, a picture is resized, and the board zooms out to 275 cards](media/moodboard.gif)

**[Try it live](https://endiluong.github.io/zboard/)** in ZBoard, the app it comes from. The board in the picture is [`example/moodboard.tsx`](example/moodboard.tsx).

| Package | For | On npm |
| --- | --- | --- |
| [`zboard-core`](packages/core/README.md) | The engine: state, gestures, selection, undo. No DOM, no dependencies. | [yes](https://www.npmjs.com/package/zboard-core) |
| [`zboard-core-dom`](packages/dom/README.md) | The browser side: events in, smooth movement out. No framework. | [yes](https://www.npmjs.com/package/zboard-core-dom) |
| [`zboard-core-react`](packages/react/README.md) | React components and hooks. | [yes](https://www.npmjs.com/package/zboard-core-react) |
| [`zboard-core-vue`](packages/vue/README.md) | Vue components and composables. | not yet |

**New here?** Read [how a board works](packages/core/README.md#how-it-works), then copy the whole small board from the [React](packages/react/README.md) or [Vue](packages/vue/README.md) README.

## Install

For React:

```sh
npm install zboard-core zboard-core-dom zboard-core-react
```

Vue isn't on npm yet. Until then, build the `.tgz` file and install that:

```bash
git clone https://github.com/endiluong/zboard-core && cd zboard-core
npm ci && npm run pack        # writes packages/dist/*.tgz

cd ../your-app
npm install zboard-core zboard-core-dom ../zboard-core/packages/dist/zboard-core-vue-*.tgz
```

## What is in this repo

| Folder | What |
| --- | --- |
| `packages/core`, `dom`, `react`, `vue` | One npm package each, with its own version, README, changelog and tests. |
| `packages/*.mjs` | The scripts that build, check, pack and release them. |
| `example/` | The small board from the READMEs, in React and in Vue, and the moodboard above. |
| `e2e/` | Tries the example in a real browser. |
| `media/` | The pictures in the READMEs, and the scripts that make them and measure the numbers. |
| `.changeset/` | Notes about changes that are not released yet. |

The packages depend on each other one way only: `react` and `vue` use `dom`, and `dom` uses `core`. `npm run lint` checks it.

## Work on it

Node 22.13 or newer. Each folder in `packages/` is an npm package of its own, with its own version.

```sh
npm ci
npm run dev                   # the example: /react.html, /vue.html and /moodboard.html
npm run build                 # all packages, at the same time where they don't need each other
npm run build -- react        # one package, and what it needs
npm run check                 # import rules, types, unit tests
npm run test:pack             # packs the packages and uses them in an empty project
npm run build -w example && npm run e2e    # the example in a real browser
```

The browser check needs a browser once: `npx playwright-core install chromium`.

For a change that users of a package should get, run `npm run changeset` and describe it. [RELEASING.md](RELEASING.md) says how a version gets to npm.

## License

[MIT](LICENSE)
