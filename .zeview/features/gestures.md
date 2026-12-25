# Gestures on a board

A user moves around a board and moves what is on it, with a mouse, a pen or fingers. It works the same in the React and the Vue example.

## Sub-features

- `pan` moves the board: wheel, middle or right button, one finger.
- `zoom` zooms to the pointer: Ctrl or Cmd and wheel, two fingers, the `100%` button.
- `fit` shows every element.
- `select` selects by a click, with Shift for more, or by a box over the empty board.
- `drag` moves one element or all selected ones, without a render for every move.
- `resize` pulls the right side of a selected element.
- `undo` takes back the last drag or resize.
- `touch-hold` picks up an element with a finger that stays.

## How to get to it (user POV)

- Open `/react.html` or `/vue.html`: three notes and the buttons `100%`, `Fit` and `Undo`.

## Driving it with Playwright

Preconditions: the example is built.

- **All of them.** Run `npm run e2e`. It drives both pages with real mouse, wheel and finger events and prints 36 PASS lines and `FAILS=0`, then does the moodboard's 11.
- **Look at it.** Drive the changed gesture on the run's own port with `drag` from `e2e/lib.mjs` and take a screenshot before and after.
- **Unhappy.** Send a `pointercancel` to the window in the middle of a drag: a cancelled drag puts the element back and gives no `commit`.
- **Unhappy.** At 390x844, a quick finger still moves the board and a held one the note.

## Gotchas

- `state.elements` changes at the drop. During a drag the page moves through `style.translate`.
- `state.rects` has measured sizes; where an element is, `elements` says.

## Checks

- `npm run e2e` covers all sub-features (needs `npm run build -w example` first).
- `npm test -- core/ dom/ react/ vue/` covers them without a browser.
