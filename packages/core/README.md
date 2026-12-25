# zboard-core

A headless infinite canvas engine for whiteboards and moodboards. It pans, zooms, drags, resizes, selects and undoes, with mouse, pen and touch. It draws nothing itself, so an element can look like anything you can put on a page.

- **Headless:** you draw the elements with your own HTML, React or Vue components.
- **Any framework, or none:** plain TypeScript with no dependencies. It also runs in Node.
- **Smooth:** a drag, pan or zoom moves the page directly, without a framework render for every pointer move.
- **Your data stays yours:** the board knows ids, places, sizes and order. Text, pictures and saving belong to your app.

It comes from ZBoard, a moodboard app, where it runs every board.

## Which package do I need?

| Package | What it does | Install it when |
| --- | --- | --- |
| [`zboard-core`](https://www.npmjs.com/package/zboard-core) | The engine: state, gestures, selection, undo. No DOM. | Always. |
| [`zboard-core-dom`](https://www.npmjs.com/package/zboard-core-dom) | The browser side: events in, smooth movement out. | The board is on a web page. |
| [`zboard-core-react`](https://www.npmjs.com/package/zboard-core-react) | React components and hooks. | You use React. |
| `zboard-core-vue` | Vue components and composables. | You use Vue. Not on npm yet. |

```text
your app
   │
zboard-core-react  or  zboard-core-vue
   │
zboard-core-dom        mouse, pen, touch and wheel in; movement on the page out
   │
zboard-core            what is where, and what a gesture does to it
```

## Start

With React, which has a [whole small board to copy](https://www.npmjs.com/package/zboard-core-react):

```sh
npm install zboard-core zboard-core-dom zboard-core-react
```

Without a framework, see [`zboard-core-dom`](https://www.npmjs.com/package/zboard-core-dom):

```sh
npm install zboard-core zboard-core-dom
```

The core on its own, for tests or on a server:

```ts
import { createBoard } from 'zboard-core';

const board = createBoard({
  elements: [{ id: 'a', type: 'note', x: 0, y: 0, w: 240, h: 100, z: 0, parent: null, order: null }],
});
const stop = board.subscribe(() => console.log(board.getState().selection));
board.selectAll();
board.applyPatches([{ id: 'a', x: 50 }]);
stop();
```

## How it works

### Elements

An element is a box with an id:

| Field | Meaning |
| --- | --- |
| `id`, `type` | Yours. The board never looks inside `type`. |
| `x`, `y`, `w` | Its place and width on the board. |
| `h` | Its height, or `null` when the content decides. `zboard-core-dom` then measures it. |
| `z` | What is on top. |
| `parent`, `order` | The element it sits in, such as a column, and its place there. |

Keep everything else in your own data, under the same id.

### State

`board.getState()` is a snapshot: the elements, the view, the selection and what the pointer is doing. It is never changed afterwards, and what didn't change stays the same object, so `===` tells you what did. `board.subscribe(fn)` calls you after every change.

What moves with every pointer event is not in there. `board.getTransient()` has it, and `zboard-core-dom` writes it to the page once per frame. This is why a drag doesn't render your components again and again.

### Events

A gesture that changed elements gives one `commit`, with the changes and how things were before. Saving and undo are a line each:

```ts
import { createBoard, type Patch } from 'zboard-core';

declare function save(patches: Patch[]): void; // your server

const board = createBoard();
board.on('commit', ({ patches, before }) => {
  save(patches);
  board.undo.push(() => {
    board.applyPatches(before);
    save(before);
  });
});
```

`await board.undo.undo()` runs the newest step. There is no redo.

| Event | When |
| --- | --- |
| `commit` | Elements were moved or resized. |
| `selectionChange` | Something else is selected. |
| `activate` | A double click or double tap: open or edit it. |
| `menu` | A right click, or a finger held on the empty board. |
| `connect` | A line was pulled from one element to another. |
| `create` | A new element came from the toolbar. |
| `tap` | A finger touched an element or the empty board. |
| `settle` | The view stands still again: the time for heavy work. |

When elements are dropped on something of yours, such as a column, `commit` has a `dropTarget` and no patches. Your app then decides where they go.

### Commands

| To | Call |
| --- | --- |
| Load or change elements | `setElements`, `applyPatches`, `removeElements` |
| Move the view | `setView`, `zoomBy`, `zoomAt`, `fit` |
| Select | `select`, `selectAll`, `clearSelection` |
| Undo | `undo.push`, `undo.undo` |
| Clean up | `destroy` |

Your own commands don't send `commit`: only a gesture does.

### Settings

```ts
import { createBoard } from 'zboard-core';

const locked = new Set(['title']);

const board = createBoard({
  policy: { canMove: (ids) => !ids.some((id) => locked.has(id)) },
  limits: { minScale: 0.25, maxScale: 2 },
  timings: { hold: 400 },
  undoLimit: 50,
});
```

- `policy`: what this user may do, with `canMove` and `canResize`.
- `limits`: the smallest and largest zoom, and the narrowest element.
- `timings`: how long a hold or a double tap takes, and how far a press may move and still be a click.
- `host`: how the board asks what is under the pointer. `pageHost` in `zboard-core-dom` is one for web pages.

## What the pointer does

| | Mouse | Touch |
| --- | --- | --- |
| Move the board | Wheel, middle or right button, or Space and drag | One finger |
| Zoom | Ctrl or Cmd and wheel | Two fingers |
| Select | Click; Shift, Ctrl or Cmd for more | Tap |
| Select an area | Drag over the empty board | |
| Move elements | Drag | Hold, then drag |
| Resize, or pull a line | Drag a handle | Drag a handle |

For Space, your app calls `board.setSpacePan(true)` while the key is down.

## What it doesn't do

- Draw your elements, or decide how they look.
- Save, sync or share a board between people.
- Freehand drawing, rotating and redo.
- Leave out what is off the screen. The React and Vue canvases draw every element. With thousands of them, give the board all of them but draw only the ones in view; `createSpatialIndex` finds those quickly.

## Speed

In ZBoard, panning a board of 10,000 cards takes the page about 2.5 ms of work per frame (95% of frames, Windows PC). ZBoard draws only the cards near the screen.

## Versions

Each package has its own version. Before 1.0, a new minor version (0.1 to 0.2) may change how something works; a patch (0.1.0 to 0.1.1) doesn't.

## License

MIT
