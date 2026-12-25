// A moodboard with made-up cards: the picture at the top of the README is this page (see media/record.mjs).
// It shows what App.tsx leaves out: cards of different kinds, lines between them that follow a drag, and 25 boards' worth
// of cards on one canvas.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBoard, edgePoint, type Board, type BoardElement, type Point, type Rect } from 'zboard-core';
import { pageHost } from 'zboard-core-dom';
import { BoardProvider, Canvas, useBoard, useBoardApi, useBoardEvent, type RenderElement } from 'zboard-core-react';
import './moodboard.css';

type Colors = readonly [sky: string, sun: string, far: string, near: string, dark: string];
const THEMES: readonly Colors[] = [
  ['#f6c9a8', '#fff1d6', '#7a8fa6', '#3f5f6b', '#22343c'],
  ['#cfe3dc', '#fdf6e3', '#86a893', '#4d7560', '#26402f'],
  ['#e9c6cf', '#fff0ea', '#a67c94', '#6f4a68', '#38243a'],
  ['#f3d9a4', '#fffbe8', '#c98f5a', '#8f5a3c', '#46291d'],
  ['#c9d7ee', '#ffffff', '#7f93bd', '#475c8f', '#222e52'],
];

const Lake = ([sky, sun, far, near, dark]: Colors) => (
  <svg viewBox="0 0 400 300">
    <rect width="400" height="300" fill={sky} />
    <circle cx="270" cy="105" r="38" fill={sun} />
    <path d="M0 170 L90 80 L160 150 L235 95 L330 165 L400 120 V200 H0Z" fill={far} />
    <path d="M0 190 Q100 150 200 185 T400 175 V210 H0Z" fill={near} />
    <rect y="200" width="400" height="100" fill={far} />
    <path d="M235 215h70M220 232h100M245 250h50M228 268h84" stroke={sun} strokeWidth="5" strokeLinecap="round" opacity=".75" />
    <path d="M40 300v-95m-22 30 22-34 22 34m-50 26 28-40 28 40" stroke={dark} strokeWidth="7" fill="none" />
  </svg>
);
const Cabin = ([sky, sun, far, near, dark]: Colors) => (
  <svg viewBox="0 0 400 380">
    <rect width="400" height="380" fill={near} />
    <circle cx="80" cy="70" r="22" fill={sun} />
    <path d="M0 270 60 120l50 110 45-95 60 120 70-150 60 140 55-90v245H0Z" fill={dark} opacity=".55" />
    <path d="M200 110 335 320H65Z" fill={dark} />
    <path d="M200 160 290 305H110Z" fill={sky} />
    <path d="M200 160v145M150 240h100" stroke={dark} strokeWidth="7" />
    <rect y="305" width="400" height="75" fill={far} />
    <path d="M110 305h180l40 75H70Z" fill={sun} opacity=".45" />
  </svg>
);
const Woods = ([sky, sun, far, near, dark]: Colors) => (
  <svg viewBox="0 0 300 390">
    <rect width="300" height="390" fill={sky} />
    <circle cx="150" cy="120" r="60" fill={sun} />
    {[20, 75, 130, 190, 250].map((x, i) => (
      <path key={x} d={`M${x} 390V${120 + (i % 3) * 45}l-38 90h22l-34 80h100l-34-80h22l-38-90`} fill={[far, near, dark][i % 3]} />
    ))}
    <rect y="345" width="300" height="45" fill={dark} />
  </svg>
);
const Cloth = ([sky, sun, far, near, dark]: Colors) => (
  <svg viewBox="0 0 300 200">
    <rect width="300" height="200" fill={sky} />
    {[0, 1, 2, 3, 4, 5].map((i) => (
      <path key={i} d={`M0 ${20 + i * 34}l25-16 25 16 25-16 25 16 25-16 25 16 25-16 25 16 25-16 25 16 25-16 25 16`} stroke={[near, sun, far, dark][i % 4]} strokeWidth="9" fill="none" />
    ))}
  </svg>
);

// One board: what is in a card, and where it is. A height isn't needed: the content decides.
const CARDS: Record<string, { x: number; y: number; w: number; draw(c: Colors): ReactNode }> = {
  title: { x: 0, y: 0, w: 250, draw: () => <><h2>Cabin by the lake</h2><p>Small, warm, lots of evening light.</p></> },
  lake: { x: 0, y: 130, w: 250, draw: Lake },
  todo: { x: 0, y: 350, w: 250, draw: () => <ul><li className="done">Pick the wood</li><li className="done">Window sizes</li><li>Lamps for the porch</li><li>Ask about the stove</li></ul> },
  cabin: { x: 290, y: 0, w: 330, draw: Cabin },
  colors: { x: 290, y: 350, w: 330, draw: (c) => <div className="colors">{c.map((color) => <span key={color} style={{ background: color }} />)}</div> },
  words: { x: 330, y: 458, w: 250, draw: (c) => <div className="sticky" style={{ background: c[0] }}>One big window, facing west.</div> },
  woods: { x: 660, y: 0, w: 220, draw: Woods },
  cloth: { x: 660, y: 325, w: 220, draw: Cloth },
  light: { x: 920, y: 30, w: 190, draw: (c) => <div className="sticky" style={{ background: c[1] }}>Lamps low, never from the ceiling.</div> },
  dusk: { x: 920, y: 150, w: 190, draw: Lake },
  stove: { x: 920, y: 330, w: 190, draw: () => <><h2>Stove</h2><p>Black, with a glass door.</p></> },
};
const ACROSS = 5;
const GAP = { x: 1230, y: 640 };

const drawn = new Map<string, () => ReactNode>();
const elements: BoardElement[] = [];
for (let i = 0; i < ACROSS ** 2; i++) {
  const [column, row] = [(i % ACROSS) - 2, Math.floor(i / ACROSS) - 2];
  const theme = THEMES[(column + 2 * row + 10) % THEMES.length]!; // the middle one gets the first
  for (const [name, { x, y, w, draw }] of Object.entries(CARDS)) {
    const id = column || row ? `${name}-${i}` : name; // the one in the middle has the plain names
    drawn.set(id, () => draw(theme));
    elements.push({ id, type: name, x: x + column * GAP.x, y: y + row * GAP.y, w, h: null, z: elements.length, parent: null, order: null });
  }
}

declare global {
  interface Window {
    /** How many cards were rendered so far, for media/bench.mjs. */
    renders: number;
  }
}
window.renders = 0;

const renderCard: RenderElement = ({ id }, { selected }) => {
  window.renders++;
  return (
    <>
      {drawn.get(id)!()}
      {selected && <i className="resize" data-handle="resize" />}
      {selected && <i className="connect" data-handle="connect" />}
    </>
  );
};

type Line = { from: string; to: string };
const middle = ({ x, y, w, h }: Rect): Point => ({ x: x + w / 2, y: y + h / 2 });
function arrow(a: Point, b: Point) {
  const turn = Math.atan2(b.y - a.y, b.x - a.x);
  const head = [2.6, -2.6].map((t) => `${b.x + 13 * Math.cos(turn + t)} ${b.y + 13 * Math.sin(turn + t)}`);
  return `M${a.x} ${a.y}L${b.x} ${b.y}M${head[0]}L${b.x} ${b.y}L${head[1]}`;
}

/** The lines follow a drag as the cards do: written to the page on every move, with no render. */
function Lines({ lines }: { lines: readonly Line[] }) {
  const board = useBoardApi();
  const paths = useRef<(SVGPathElement | null)[]>([]);
  const preview = useBoard((s) => s.linkPreview);
  const from = useBoard((s) => s.linkPreview && s.elements.get(s.linkPreview.from));
  const size = useBoard((s) => s.linkPreview && s.rects.get(s.linkPreview.from));
  useEffect(() => {
    const paint = () => lines.forEach(({ from, to }, i) => paths.current[i]?.setAttribute('d', between(board, from, to)));
    paint();
    const stops = [board.subscribeFrame(paint), board.subscribe(paint)];
    return () => stops.forEach((stop) => stop());
  }, [board, lines]);
  const start = from && size && { ...size, x: from.x, y: from.y };
  return (
    <svg className="lines">
      {lines.map(({ from, to }, i) => <path key={`${from} ${to}`} ref={(node) => void (paths.current[i] = node)} />)}
      {preview && start && <path d={arrow(edgePoint(start, preview), preview)} />}
    </svg>
  );
}
function between(board: Board, from: string, to: string): string {
  const { drag } = board.getTransient();
  const { elements: all, rects } = board.getState();
  // How big a card is was measured; where it is, the board says.
  const [a, b] = [from, to].map((id) => {
    const [el, size] = [all.get(id), rects.get(id)];
    const { dx, dy } = drag?.ids.includes(id) ? drag : { dx: 0, dy: 0 };
    return el && size && { ...size, x: el.x + dx, y: el.y + dy };
  });
  return a && b ? arrow(edgePoint(a, middle(b)), edgePoint(b, middle(a))) : '';
}

function Bar() {
  const board = useBoardApi();
  const zoom = useBoard((s) => s.view.s);
  const marquee = useBoard((s) => s.marquee);
  useBoardEvent('commit', ({ before }) => board.undo.push(() => board.applyPatches(before)));
  return (
    <>
      {marquee && <div className="marquee" style={{ left: marquee.x, top: marquee.y, width: marquee.w, height: marquee.h }} />}
      <div className="bar">
        <button onClick={() => board.zoomBy(1 / zoom)}>{Math.round(zoom * 100)}%</button>
        <button onClick={() => board.fit()}>Fit</button>
        <button onClick={() => board.undo.undo()}>Undo</button>
      </div>
    </>
  );
}

function Moodboard() {
  const canvas = useRef<HTMLDivElement>(null);
  const [board] = useState(() =>
    createBoard({
      host: {
        ...pageHost(() => canvas.current),
        // A line ends on the card under the pointer.
        findDropTarget({ clientX, clientY }, carried) {
          const id = document.elementFromPoint(clientX, clientY)?.closest<HTMLElement>('[data-element-id]')?.dataset.elementId;
          return carried.kind === 'link' && id && id !== carried.from ? { kind: 'element', id } : null;
        },
      },
      elements,
    })
  );
  const [lines, setLines] = useState<readonly Line[]>([]);
  useBoardEvent(
    'connect',
    (line) => {
      if (lines.some(({ from, to }) => from === line.from && to === line.to)) return;
      setLines((all) => [...all, line]);
      board.undo.push(() => setLines((all) => all.filter((one) => one !== line)));
    },
    { board }
  );
  // Starts at the board in the middle, once its cards are measured.
  const ready = useBoard((s) => s.rects.has('stove'), { board });
  useEffect(() => {
    if (ready) board.fit(Object.keys(CARDS), 40);
  }, [board, ready]);
  return (
    <BoardProvider board={board}>
      <Canvas ref={canvas} classNames={{ canvas: 'canvas', dots: 'dots', world: 'world', element: 'card' }} renderElement={renderCard} layers={<Lines lines={lines} />}>
        <Bar />
      </Canvas>
    </BoardProvider>
  );
}

createRoot(document.getElementById('app')!).render(<Moodboard />);
