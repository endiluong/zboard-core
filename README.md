# zboard-core

A headless infinite canvas engine for whiteboards and moodboards: pan, zoom, drag, resize, selection and undo, with mouse, pen and touch. It draws nothing itself, so an element can look like anything. Use it from React, from Vue, or without a framework.

It comes from ZBoard, a moodboard app, and is written in TypeScript. The core has no dependencies.

| Package | For |
| --- | --- |
| [`zboard-core`](packages/core/README.md) | The engine: state, gestures, selection, undo. No DOM, no dependencies. |
| [`zboard-core-dom`](packages/dom/README.md) | The browser side: events in, smooth movement out. No framework. |
| [`zboard-core-react`](packages/react/README.md) | React components and hooks. |
| [`zboard-core-vue`](packages/vue/README.md) | Vue components and composables. |

The React and Vue READMEs each have a whole small board to copy. It is the app in [`example/`](example).

## Install

For React:

```sh
npm install zboard-core zboard-core-dom zboard-core-react
```

> Not on npm yet. Until then, build the `.tgz` files and install those (the last line needs bash or zsh):
>
> ```bash
> git clone https://github.com/endiluong/zboard-core && cd zboard-core
> npm ci && npm run pack        # writes packages/dist/*.tgz
>
> cd ../your-app
> npm install ../zboard-core/packages/dist/zboard-core-{0,dom,react}*.tgz
> ```

## Work on it

Node 22.13 or newer. Each folder in `packages/` is an npm package of its own, with its own version.

```sh
npm ci
npm run dev                   # the example: /react.html and /vue.html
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
