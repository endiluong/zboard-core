# The moodboard example

A board of 275 made-up cards: 25 moodboards on one canvas. It shows cards of different kinds and lines between them. The GIF at the top of the README is a recording of it.

## Sub-features

- `connect` pulls a line from the round handle of a selected card to another card.
- `lines-follow` keeps a line on its cards while one of them is dragged.
- `group` moves several selected cards together.
- `overview` shows all 25 boards with `Fit`.

## How to get to it (user POV)

- Open `/moodboard.html`. It starts at the board in the middle.

## Driving it with Playwright

Preconditions: the app runs on `$PORT`.

- **All of them.** Run `ZB_URL=http://127.0.0.1:$PORT OUT=$RUN_DIR/moodboard node .zeview/helpers/drive-moodboard.mjs`. It prints `FAILS=0` and writes five screenshots.
- **Look at the lines.** In `2-dragged-and-connected.png` the line ends at the edges of both cards.
- **Unhappy.** Pull the same line twice: there is still one.
- **Unhappy.** Let a line go over the empty board: no line stays.

## Gotchas

- The board moves once, right after the cards are measured. Wait for that before reading a place.
- The handles are there only while a card is selected.

## Checks

- `.zeview/helpers/drive-moodboard.mjs` covers all sub-features. `npm run e2e` runs it too, on a port of its own.
