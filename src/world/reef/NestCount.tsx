import { useMemo, useRef, useState, type CSSProperties } from 'react';
import { artUrl } from '../../components/Art';
import { fmt } from '../../i18n';
import { play } from '../../lib/sound';
import type { NestCountSpec, TurtleText } from './turtle';
import { Pic, Stage, toStage } from './TurtleKit';

// The eggs into the bucket (job 9), like ironing beads: the bucket holds a board of holes, and a card shows a
// picture to make with the eggs (a turtle, a fish, a starfish: one for each nest). Tap a hole and an egg hops out
// of the nest into it; swipe over the holes to fill them one after another; tap an egg to put it back.
// The picture may be made anywhere on the board. The nest has just as many eggs as the picture needs, so the picture is done when the nest is empty.
// The youngest also see the picture faintly in the holes, to fill in; the older ones copy it from the card.

type Props = { spec: NestCountSpec; text: TurtleText['count']; onDone: (ok: boolean) => void };

/** The board of holes: its size, where it lies on the stage and how far apart the holes are. */
const COLS = 9;
const ROWS = 7;
const BOARD = { x: 64, y: 10, gap: 10 };
const EGG = 8;
/** The card with the picture to copy, and the nest the eggs come out of. */
const CARD = { x: 6, y: 8, gap: 5.2 };
const PIT = { x: 31, y: 70, rx: 9, ry: 6 };

/** The pictures, big ones and small ones (for the youngest), one per nest. */
const BIG = [
  ['....X....', '...XXX...', '.X.XXX.X.', '..XXXXX..', '..XXXXX..', '.X.XXX.X.', '....X....'],
  ['.........', '...XXX..X', '..XXXXXXX', '.XX.XXXX.', '..XXXXXXX', '...XXX..X', '.........'],
  ['....X....', '....X....', 'XXXXXXXXX', '.XXXXXXX.', '..XXXXX..', '.XX...XX.', 'XX.....XX'],
];
const SMALL = [
  ['...X...', '.XXXXX.', '..XXX..', '.XXXXX.', '...X...'],
  ['.XXX..X', 'XX.XXXX', 'XXXXXXX', '.XXX..X'],
  ['...X...', 'XXXXXXX', '.XXXXX.', '.XX.XX.', 'X.....X'],
];

/** A picture as holes on the board (true: an egg goes there), set in the middle of it. */
function holesOf(rows: string[]): boolean[] {
  const top = Math.floor((ROWS - rows.length) / 2);
  const out: boolean[] = Array(COLS * ROWS).fill(false);
  rows.forEach((row, r) => {
    const left = Math.floor((COLS - row.length) / 2);
    [...row].forEach((ch, c) => {
      if (ch === 'X') out[(top + r) * COLS + left + c] = true;
    });
  });
  return out;
}

/** The shape of a picture, wherever it lies on the board: the rows of its bounding box. */
function shapeOf(on: (k: number) => boolean): string {
  const ks = Array.from({ length: COLS * ROWS }, (_, k) => k).filter(on);
  if (!ks.length) return '';
  const cs = ks.map((k) => k % COLS);
  const rs = ks.map((k) => Math.floor(k / COLS));
  const [c0, c1, r0, r1] = [Math.min(...cs), Math.max(...cs), Math.min(...rs), Math.max(...rs)];
  let out = '';
  for (let r = r0; r <= r1; r++) {
    for (let c = c0; c <= c1; c++) out += on(r * COLS + c) ? 'X' : '.';
    out += '/';
  }
  return out;
}

const holeAt = (k: number) => ({ x: BOARD.x + BOARD.gap * ((k % COLS) + 0.5), y: BOARD.y + BOARD.gap * (Math.floor(k / COLS) + 0.5) });

/** Where the eggs still in the nest lie: in a heap, the later ones on top. */
function heap(n: number) {
  return Array.from({ length: n }, (_, k) => {
    const a = k * 2.39996;
    const r = Math.sqrt((k + 0.6) / Math.max(1, n));
    return { x: PIT.x + Math.cos(a) * PIT.rx * r, y: PIT.y + Math.sin(a) * PIT.ry * r - (k / Math.max(1, n)) * 2 };
  });
}

export function NestCount({ spec, text, onDone }: Props) {
  const young = spec.grade <= 1;
  const which = spec.nest % 3;
  const goal = useMemo(() => holesOf((young ? SMALL : BIG)[which]), [young, which]);
  const need = goal.filter(Boolean).length;
  const svg = useRef<SVGSVGElement>(null);
  /** Which holes hold an egg, and from where in the nest it hopped (for its flight). */
  const [board, setBoard] = useState<(null | { dx: number; dy: number; n: number })[]>(() => goal.map(() => null));
  const boardRef = useRef(board);
  boardRef.current = board;
  const [done, setDone] = useState(false);
  const [say, setSay] = useState(text.how);
  const hops = useRef(0);
  /** A swipe over the board: filling holes or emptying them (decided by the first hole touched), and which it has passed. */
  const stroke = useRef<{ fill: boolean; seen: Set<number>; last: { x: number; y: number } } | null>(null);

  const placed = board.filter(Boolean).length;
  /** The hole of the card's first egg (top row, from the left). */
  const start = goal.indexOf(true);
  const left = Math.max(0, need - placed);
  const pit = useMemo(() => heap(left), [left]);

  const holeUnder = (cx: number, cy: number): number => holeAtStage(toStage(svg.current, cx, cy));
  const holeAtStage = (p: { x: number; y: number }): number => {
    const c = Math.floor((p.x - BOARD.x) / BOARD.gap);
    const r = Math.floor((p.y - BOARD.y) / BOARD.gap);
    if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return -1;
    return r * COLS + c;
  };

  const touch = (k: number) => {
    const s = stroke.current;
    if (!s || k < 0 || s.seen.has(k) || done) return;
    s.seen.add(k);
    const now = boardRef.current;
    if (!s.fill) {
      if (!now[k]) return;
      const next = now.map((b, i) => (i === k ? null : b));
      boardRef.current = next;
      setBoard(next);
      play('tap', { vol: 0.5 });
      return;
    }
    if (now[k]) return;
    const inPit = need - now.filter(Boolean).length;
    if (inPit <= 0) {
      play('hmm');
      setSay(text.fix);
      return;
    }
    // The egg hops from the top of the heap in the nest.
    const from = heap(inPit)[inPit - 1];
    const at = holeAt(k);
    const next = now.map((b, i) => (i === k ? { dx: from.x - at.x, dy: from.y - at.y, n: hops.current++ } : b));
    boardRef.current = next;
    setBoard(next);
    const count = next.filter(Boolean).length;
    play('clink', { rate: 1 + (count % 10) * 0.03 });
    // Like ironing beads: the picture counts wherever on the board it is made.
    if (shapeOf((i) => !!next[i]) === shapeOf((i) => goal[i])) {
      setDone(true);
      setSay(`${fmt(text.right, { name: text.names[which] ?? '' })} ${text.carry}`);
      play('win', { at: 0.25 });
    } else if (count >= need) setSay(text.fix);
  };

  const down = (e: React.PointerEvent) => {
    if (done) return;
    const k = holeUnder(e.clientX, e.clientY);
    if (k < 0) return;
    e.preventDefault();
    (e.target as Element).setPointerCapture?.(e.pointerId);
    stroke.current = { fill: !boardRef.current[k], seen: new Set(), last: toStage(svg.current, e.clientX, e.clientY) };
    touch(k);
  };
  // A quick swipe moves far between two events: every hole on the way counts, not only where it was seen.
  const move = (e: React.PointerEvent) => {
    const s = stroke.current;
    if (!s) return;
    const to = toStage(svg.current, e.clientX, e.clientY);
    const steps = Math.ceil(Math.hypot(to.x - s.last.x, to.y - s.last.y) / (BOARD.gap / 3));
    for (let i = 1; i <= steps; i++) touch(holeAtStage({ x: s.last.x + ((to.x - s.last.x) * i) / steps, y: s.last.y + ((to.y - s.last.y) * i) / steps }));
    s.last = to;
  };
  const up = () => {
    stroke.current = null;
  };

  return (
    <div className="sci tt" style={{ backgroundImage: `url(${artUrl('schildpadstrand')})` }}>
      <header className="cp__head">
        <h2>{text.title}</h2>
        <button className="icon-btn" onClick={() => onDone(done)} aria-label={text.back}>
          ✕
        </button>
      </header>
      <p className="cp__say" key={say}>
        {say}
      </p>
      <Stage svgRef={svg}>
        {/* The card with the picture to make. */}
        <rect x={CARD.x} y={CARD.y} width={CARD.gap * COLS + 4} height={CARD.gap * ROWS + 4} rx={2.5} className="tt__tray" />
        {/* A small copy of the board, every hole shown: where each egg goes can be counted across and down. */}
        {goal.map((on, k) => {
          const x = CARD.x + 2 + CARD.gap * ((k % COLS) + 0.5);
          const y = CARD.y + 2 + CARD.gap * (Math.floor(k / COLS) + 0.5);
          return on ? <circle key={k} cx={x} cy={y} r={2.2} className="tt__cardegg" /> : <circle key={k} cx={x} cy={y} r={1.25} className="tt__slot" />;
        })}
        {/* The nest, with the eggs still in it. */}
        <Pic id="nestkuil" x={PIT.x} y={PIT.y + 18} h={34} w={44} />
        {pit.map((e, i) => (
          <image key={i} href={artUrl('schildpadei')} x={e.x - 3.6} y={e.y - 3.6} width={7.2} height={7.2} />
        ))}
        {/* The board of holes in the bucket. */}
        <g className={done ? '' : 'tt__board'} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
          <rect x={BOARD.x - 2} y={BOARD.y - 2} width={BOARD.gap * COLS + 4} height={BOARD.gap * ROWS + 4} rx={3.5} className="tt__tray" />
          {goal.map((on, k) => {
            const { x, y } = holeAt(k);
            const egg = board[k];
            if (egg) {
              const style = { '--dx': `${egg.dx}px`, '--dy': `${egg.dy}px` } as CSSProperties;
              return <image key={`e${egg.n}`} href={artUrl('schildpadei')} x={x - EGG / 2} y={y - EGG / 2} width={EGG} height={EGG} className="tt__hop" style={style} />;
            }
            // Only before the first egg: the arrow points at where the card's first egg is, to start there.
            const first = placed === 0 && k === start ? 'hole' : undefined;
            return <circle key={k} cx={x} cy={y} r={young && on ? 2.9 : 2.4} className={young && on ? 'tt__slot is-goal' : 'tt__slot'} data-use={first} />;
          })}
        </g>
      </Stage>
      {done && (
        <button className="btn btn--big btn--green btn--pulse sci__go" onClick={() => onDone(true)}>
          {text.back}
        </button>
      )}
    </div>
  );
}
