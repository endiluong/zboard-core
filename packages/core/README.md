# zboard-core

**The infinite canvas behind a moodboard app, as a library.** Pan, zoom, drag, resize, select, connect and undo, with mouse, pen and touch. You draw the cards; the engine moves them.

![A moodboard: a card is dragged, a line is pulled between two cards, a group is moved and put back, a picture is resized, and the board zooms out to 275 cards](https://raw.githubusercontent.com/endiluong/zboard-core/main/media/moodboard.gif)

**[Try it live](https://endiluong.github.io/zboard/)** in ZBoard, the app it comes from, or [run its speed test](https://endiluong.github.io/zboard/?bench=1) on your own device (the first run makes a board of 11,000 cards, which can take a few minutes).

| | |
| --- | --- |
| **0** | cards rendered by React for the moves of a drag, however far you pull |
| **Under 10 µs** | of engine work for each pointer move of a pan or a drag of up to 100 cards, on a board of 10,000 |
| **15 kB** | gzipped, for the core, the browser side and the React package together |
| **0** | dependencies of the core |

- **Headless:** a card is your own HTML, React or Vue component, so it can look like anything.
- **Any framework, or none:** plain TypeScript. It also runs in Node.
- **Touch done properly:** a quick finger moves the board, a held one picks up a card, two zoom.
- **Your data stays yours:** the board knows ids, places, sizes and order. Text, pictures and saving belong to your app.

## From 7 to 41 updates a second

On an iPad, a ZBoard board with 11,000 cards stuttered badly when zoomed out. Moving it showed about 7 updates a second. After its rebuild on this engine it shows 41, and zooming runs at about 60, as fast as the screen.

![Screen updates per second on an iPad, before and after. Zoom out and back: 44 and 60. Zoom while far out: 41 and 60. Move while far out: 7 and 41.](https://raw.githubusercontent.com/endiluong/zboard-core/main/media/ipad.png)

Two ideas did it, both borrowed from games:

1. **Movement skips the framework.** A drag, a resize or a pan is written straight to the page once per frame. React hears about it when the gesture starts and when it ends.
2. **You only pay for what you see.** Zoomed out on that iPad, ZBoard used to draw up to 3,865 cards to show a few hundred. Now it asks a [spatial index](#thousands-of-cards) which ones are near the screen, and draws at most 549.

The first is what this engine does for you. The second made most of the difference on the iPad. It is ZBoard's own code, built on the engine's index.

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

An element's `x` and `y` say where it is, and `rects` has its measured size. An element with a `parent` gets its place from that one.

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
- Leave out what is off the screen: the React and Vue canvases draw every element.

## Thousands of cards

Give the board all of them, but draw only the ones near the screen. `createSpatialIndex` finds those without going through the whole board:

```ts
import { createSpatialIndex, type Board } from 'zboard-core';

/** Calls draw with the ids near the screen, each time the board changes. Call update when the screen's size does. */
export function watchVisible(board: Board, screen: () => { w: number; h: number }, draw: (ids: string[]) => void) {
  const index = createSpatialIndex();
  let { elements, rects } = board.getState();
  const add = (id: string) => {
    const el = elements.get(id)!;
    if (el.parent && elements.has(el.parent)) return void index.delete(id); // its parent draws it
    const { w, h } = rects.get(id) ?? { w: el.w, h: el.h ?? 200 };
    index.set(id, { x: el.x, y: el.y, w, h });
  };
  for (const id of elements.keys()) add(id);

  function update() {
    const old = { elements, rects };
    ({ elements, rects } = board.getState());
    if (elements !== old.elements || rects !== old.rects) {
      for (const id of old.elements.keys()) if (!elements.has(id)) index.delete(id);
      // What didn't change is the same object.
      for (const [id, el] of elements) {
        const parentCame = el.parent && elements.has(el.parent) !== old.elements.has(el.parent);
        if (el !== old.elements.get(id) || rects.get(id) !== old.rects.get(id) || parentCame) add(id);
      }
    }
    const { x, y, s } = board.getTransient().view; // where the board is now, also in the middle of a pan
    const { w, h } = screen();
    const margin = 200; // screen px, so a card is there before it comes into view
    draw(index.near({ x: (-x - margin) / s, y: (-y - margin) / s, w: (w + 2 * margin) / s, h: (h + 2 * margin) / s }));
  }
  update();
  const stops = [board.subscribe(update), board.subscribeFrame(update)];
  return { update, stop: () => stops.forEach((stop) => stop()) };
}
```

In `draw`, compare the ids with the ones you drew last, and keep the cards that are being dragged. The canvases of the React and Vue packages can't leave cards out yet. In React, leave out `renderElement`, draw the cards yourself in `layers`, and connect the pointers with `connectPage` and `elementNodes` from `zboard-core-dom`. In Vue, build the canvas yourself on `zboard-core-dom`. [Its README](https://github.com/endiluong/zboard-core/tree/main/packages/dom#readme) shows what each card needs, so that the pointer finds it.

## How it was measured

- **Engine work and size:** `media/bench.mjs` in the repo, in Node 22 on a cloud machine. A pan or a drag of 1 card takes about 3 µs a move, a drag of 100 cards about 6.
- **React renders:** the board in the picture above, 275 cards, a drag of 150 moves.
- **iPad:** ZBoard with 10,000 notes and 1,000 pictures, Safari 27, 60 Hz, one run before and one after. The one after was the first run on a freshly made board, and ZBoard has become faster at this since.
- **Desktop:** the same ZBoard board in headless Chromium, in WSL on a Windows PC. No test had a late frame, also not dragging 100 cards at once (median of 3 runs). There is no real screen in such a run, so take it as a check, not as a measurement.

## Versions

Each package has its own version. Before 1.0, a new minor version (0.1 to 0.2) may change how something works; a patch (0.1.0 to 0.1.1) doesn't.

## License

MIT
