import './css/ws.css';
import './css/pz.css';
import './PuzzleRoom.css';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { LabIsland } from '../games/Lab';
import { createPortal } from 'react-dom';
import { Art } from '../components/Art';
import { IconArrow, IconBack, IconBulb } from '../components/Icons';
import { fmt, useT, type Strings } from '../i18n';
import { play } from '../lib/sound';
import { AGES, grade } from '../state/age';
import { useWindowSize } from '../lib/useWindowSize';
import { E, makeCables, powered, random, shuffle, SIDES, turned, type Level } from './cables';
import type { PuzzleInfo } from './isle';
import type { PuzzleSpec, PuzzleText } from './isles/types';
import { DIRS, neighbours, parse, routeHint, routeSolved, slide, step } from './puzzles/grid';

// The inside of a building on one of the later islands: a puzzle.
// Every kind of puzzle is its own small component below; this file's last component
// puts the room around it: the title, what to do, and the button to leave.

type Of<K extends PuzzleSpec['kind']> = Extract<PuzzleSpec, { kind: K }>;

/** What every puzzle gets. `tell` puts a message in the speech bubble; `fit` gives the size of one square. */
type Play<K extends PuzzleSpec['kind']> = {
  spec: Of<K>;
  text: PuzzleText;
  round: number;
  solved: boolean;
  /** Solved. With `keep` the last thing that was told stays on screen under the cheer (a why that deserves reading). */
  win: (keep?: boolean) => void;
  tell: (text: string | null, wrong?: boolean) => void;
  /** The size of one square, for a board of this many squares (plus room at the sides and below). */
  fit: (cols: number, rows: number, sideCols?: number, below?: number) => number;
  words: Strings['world']['puzzles'];
};

// ---------- cables ----------

function Cables({ spec, solved, win, fit }: Play<'cables'>) {
  const level = spec as unknown as Level;
  const laid = useMemo(() => makeCables(level, random(spec.seed)).laid, [level, spec.seed]);
  const [turns, setTurns] = useState<number[]>(() => laid.map(() => 0));
  const tiles = laid.map((mask, i) => turned(mask, turns[i]));
  const live = powered(level, tiles);
  const lit = (all: number[], reach: boolean[]) => spec.lamps.map((row) => reach[row * spec.cols + spec.cols - 1] && (all[row * spec.cols + spec.cols - 1] & E) !== 0);
  const size = fit(spec.cols, spec.rows, 1.7);
  const end = Math.round(size * 0.85);

  const turn = (i: number) => {
    if (solved) return;
    play('click');
    const next = turns.map((n, k) => (k === i ? n + 1 : n));
    setTurns(next);
    const after = laid.map((mask, k) => turned(mask, next[k]));
    if (lit(after, powered(level, after)).every(Boolean)) win();
  };

  return (
    <div
      className="ws__board"
      style={{ ['--end' as string]: `${Math.round(end * 0.88)}px`, gridTemplateColumns: `${end}px repeat(${spec.cols}, ${size}px) ${end}px`, gridTemplateRows: `repeat(${spec.rows}, ${size}px)` }}
    >
      <div className="ws__end" style={{ gridColumn: 1, gridRow: spec.source + 1 }}>
        <Art id={spec.from} />
      </div>
      {tiles.map((_, i) => (
        <button
          key={i}
          className={live[i] ? 'ws__tile ws__tile--live' : 'ws__tile'}
          style={{ gridColumn: (i % spec.cols) + 2, gridRow: Math.floor(i / spec.cols) + 1 }}
          onClick={() => turn(i)}
        >
          <svg viewBox="0 0 100 100" style={{ transform: `rotate(${turns[i] * 90}deg)` }}>
            {SIDES.filter((side) => laid[i] & side.bit).map((side) => (
              <line key={side.bit} x1="50" y1="50" x2={50 + side.dc * 50} y2={50 + side.dr * 50} />
            ))}
            <circle cx="50" cy="50" r="13" />
          </svg>
        </button>
      ))}
      {spec.lamps.map((row, k) => (
        <div key={row} className={lit(tiles, live)[k] ? 'ws__end ws__end--lit' : 'ws__end ws__end--dark'} style={{ gridColumn: spec.cols + 2, gridRow: row + 1 }}>
          <Art id={spec.to} />
        </div>
      ))}
    </div>
  );
}

// ---------- route ----------

const ARROWS = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'];
/** How long the bus waits while a child climbs in, in ms (matches pz-board in the styles). */
const BOARDING = 1300;

function Route({ spec, text, solved, win, tell, fit, words }: Play<'route'>) {
  const grid = useMemo(() => parse(spec.rows), [spec.rows]);
  const [walk, setWalk] = useState<number[]>([grid.start]);
  /** Which way the mover looks: the art faces left, so it turns round when it drives right. */
  const [right, setRight] = useState(false);
  /** Counts the bumps against a wall, so the shake starts again each time. */
  const [bump, setBump] = useState(0);
  /** The bit of road that was just rubbed out, shown fading away. */
  const [gone, setGone] = useState<{ cells: number[]; n: number } | null>(null);
  /** Until when the bus waits while a child climbs in. */
  const boarding = useRef(0);
  /** A step asked for while the bus waited (-1: none), and the newest `tap` to make it with. */
  const queued = useRef(-1);
  const tapNow = useRef<(cell: number) => void>(() => {});
  /** A finger sliding over the board: where it went down, whether it moved, and the last step it tried. */
  const drive = useRef<{ x: number; y: number; moved: boolean; tried: string } | null>(null);
  const slid = useRef(false);
  /** The route a tip was asked for; the tip goes away once the bus moves. */
  const [tipFor, setTipFor] = useState<string | null>(null);
  const size = fit(grid.cols, grid.rows, 0, 96);
  const at = walk[walk.length - 1];
  const left = spec.max - (walk.length - 1);
  /** Who waits at each stop: the riders in turn, or the one stop picture. */
  const rider = (cell: number) => spec.riders?.[grid.stops.indexOf(cell) % spec.riders.length] ?? spec.stop;
  /** Who is on board, in the order they got in. */
  const aboard = walk.filter((cell) => grid.stops.includes(cell));
  const sign = text.names?.[spec.goal];
  /** At school, but not everyone is on board yet. */
  const early = at === grid.goal && !solved && !routeSolved(grid, walk, spec.max);
  const waiting = grid.stops.filter((stop) => !walk.includes(stop));
  /** Out of steps somewhere else than school. */
  const stuck = left === 0 && !early && !solved && at !== grid.goal;
  /** Puts a speech bubble just above the square (below it on the top row), kept inside the board. */
  const bubbleAt = (cell: number) => {
    const { x, y } = centre(cell);
    const top = row(cell) === 0;
    const across = grid.cols > 1 ? (cell % grid.cols) / (grid.cols - 1) : 0.5;
    return { left: x, top: top ? y + size * 0.42 : y - size * 0.42, transform: `translate(${-10 - 80 * across}%, ${top ? 0 : -100}%)` };
  };
  const pad = 6;
  const centre = (cell: number) => ({
    x: pad + ((cell % grid.cols) + 0.5) * size,
    y: pad + (Math.floor(cell / grid.cols) + 0.5) * size,
  });

  const prev = walk.length > 1 ? walk[walk.length - 2] : -1;
  const row = (cell: number) => Math.floor(cell / grid.cols);
  /** The tip: the square to drive to next, or 'back' when this route cannot work any more. */
  const tip = !solved && tipFor === walk.join(',') ? routeHint(grid, walk, spec.max) : null;
  const askTip = () => {
    if (solved) return;
    play('sparkle', { vol: 0.5 });
    setNope(null);
    setTipFor(walk.join(','));
  };
  /** Which way the tip arrow points, from the bus (0 up, 1 right, 2 down, 3 left). */
  const tipDir = typeof tip === 'number' ? DIRS.findIndex((d) => (at % grid.cols) + d.dc === tip % grid.cols && row(at) + d.dr === row(tip)) : 0;

  const restart = () => {
    if (walk.length > 1) setGone({ cells: walk, n: (gone?.n ?? 0) + 1 });
    boarding.current = 0;
    queued.current = -1;
    setWalk([grid.start]);
    setRight(false);
    setNope(null);
    tell(null);
  };
  /** Why a move is not allowed, shown in a bubble at the bus, with the square it was about (-1: off the board). */
  const [nope, setNope] = useState<{ text: string; cell: number; n: number } | null>(null);
  const bumped = (text?: string, cell = -1) => {
    play('thump', { vol: 0.5 });
    play('bad', { at: 0.15 });
    setBump((n) => n + 1);
    if (text) setNope({ text, cell, n: (nope?.n ?? 0) + 1 });
  };
  useEffect(() => {
    if (!nope) return;
    const t = setTimeout(() => setNope(null), 2600);
    return () => clearTimeout(t);
  }, [nope]);
  /** Drive back to an earlier square of the route: the road after it is rubbed out. */
  const reverse = (to: number) => {
    const seen = walk.indexOf(to);
    if (solved || seen < 0 || seen === walk.length - 1) return;
    boarding.current = 0;
    queued.current = -1;
    setGone({ cells: walk.slice(seen), n: (gone?.n ?? 0) + 1 });
    const kept = walk.slice(0, seen + 1);
    setWalk(kept);
    // Following a tip to go back: the tip goes on, so it shows what to do from here.
    if (tip === 'back') setTipFor(kept.join(','));
    setNope(null);
    play('flip');
    tell(words.route.reversed);
  };
  const back = () => prev >= 0 && reverse(prev);

  const tap = (cell: number) => {
    if (solved || cell === at) return;
    // A tap on the road drives back to there.
    if (walk.includes(cell)) return reverse(cell);
    if (performance.now() < boarding.current) {
      // The bus waits while a child climbs in: a step to the next square is kept and made right after.
      if (!grid.walls[cell] && neighbours(grid, at, cell)) queued.current = cell;
      return;
    }
    // At school too early: driving on from here can never end at school again, so first drive back.
    if (early) return bumped(words.route.tipBack, cell);
    // Everyone is at school and the cheer is on its way: nothing more to drive.
    if (at === grid.goal) return;
    if (grid.walls[cell]) return bumped(words.route.wall, cell);
    if (!neighbours(grid, at, cell)) return bumped(words.route.far, cell);
    if (left <= 0) return bumped(words.route.empty, cell);
    const next = [...walk, cell];
    const dc = (cell % grid.cols) - (at % grid.cols);
    if (dc) setRight(dc > 0);
    const pickup = grid.stops.includes(cell) && !walk.includes(cell);
    // A diver moves in bubbles, a bus ticks along.
    const diver = spec.mover === 'duiker';
    play(diver ? 'bubble' : 'tick', { vol: diver ? 0.6 : 1 });
    if (pickup) {
      // The bus waits while the child climbs in: its doors go open.
      boarding.current = performance.now() + BOARDING;
      if (!diver) play('pssh', { at: 0.25 });
      play('good', { at: (BOARDING - 250) / 1000 });
      // A step that was asked for while the child climbed in is made now.
      setTimeout(() => {
        const wanted = queued.current;
        queued.current = -1;
        if (wanted >= 0) tapNow.current(wanted);
      }, BOARDING + 30);
    }
    setWalk(next);
    setNope(null);
    if (routeSolved(grid, next, spec.max)) return void setTimeout(win, 450);
    tell(null);
    // Too early at school: the bus shakes once it has arrived (the bubble there says who is missing).
    if (cell === grid.goal) setTimeout(() => bumped(), 340);
  };
  tapNow.current = tap;

  // Driving with a finger: hold down and slide over the squares, and the bus follows one square at a time.
  // Sliding back over the last square drives back. A tap without sliding stays a tap.
  const cellAt = (e: React.PointerEvent) => {
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-cell]');
    return el ? Number(el.dataset.cell) : -1;
  };
  const driveDown = (e: React.PointerEvent) => {
    if (solved || e.button !== 0) return;
    drive.current = { x: e.clientX, y: e.clientY, moved: false, tried: '' };
  };
  const driveMove = (e: React.PointerEvent) => {
    const d = drive.current;
    if (!d) return;
    // A mouse that was let go outside the board.
    if (e.pointerType === 'mouse' && e.buttons === 0) return void (drive.current = null);
    if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) <= 8) return;
    d.moved = true;
    const cell = cellAt(e);
    if (solved || cell < 0 || cell === at) return;
    // Each square is tried once from where the bus stands, so a step that is not allowed does not keep bumping.
    const key = `${at}:${cell}`;
    if (key === d.tried) return;
    d.tried = key;
    if (cell === prev) return back();
    // Only the square next to the bus: sliding over a house or far away does nothing.
    if (walk.includes(cell) || grid.walls[cell] || !neighbours(grid, at, cell)) return;
    tap(cell);
  };
  const driveUp = () => {
    const d = drive.current;
    drive.current = null;
    if (!d?.moved) return;
    // Right after sliding the browser may still send a click: that one is not a tap.
    slid.current = true;
    window.setTimeout(() => (slid.current = false), 50);
  };
  // The arrow keys drive one square, just like tapping the square next to the mover.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Backspace') {
        e.preventDefault();
        return back();
      }
      if (e.key === 'h' || e.key === 'H') return askTip();
      const dir = ARROWS.indexOf(e.key);
      if (dir < 0) return;
      e.preventDefault();
      if (solved || performance.now() < boarding.current) return;
      // The square ahead, walls included; -1 off the board.
      const c = (at % grid.cols) + DIRS[dir].dc;
      const r = row(at) + DIRS[dir].dr;
      const to = c < 0 || r < 0 || c >= grid.cols || r >= grid.rows ? -1 : r * grid.cols + c;
      if (dir % 2 && to !== prev) setRight(dir === 1);
      if (to < 0) return bumped(words.route.edge);
      if (to === prev) return back();
      // Only one way: the bus cannot cross its own road.
      if (walk.includes(to)) return bumped(words.route.crossing, to);
      tap(to);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const line = (cells: number[]) => cells.map((cell) => {
    const { x, y } = centre(cell);
    return `${x},${y}`;
  }).join(' ');
  const road = line(walk);
  const here = centre(at);
  const width = grid.cols * size + pad * 2;
  const height = grid.rows * size + pad * 2;
  const next = solved || left === 0 || early ? [] : [0, 1, 2, 3].map((dir) => step(grid, at, dir)).filter((c) => c >= 0 && !walk.includes(c));

  return (
    <>
      <div className="pz__bar">
        <span className={left <= 2 ? 'pz__chip pz__chip--low' : 'pz__chip'}>{fmt(words.route.left, { n: left })}</span>
        <span className="pz__seats" aria-label={`${aboard.length} / ${grid.stops.length}`}>
          {grid.stops.map((stop, i) => (
            <span key={stop} className={i < aboard.length ? 'pz__seat pz__seat--full' : early ? 'pz__seat pz__seat--missing' : 'pz__seat'}>
              {i < aboard.length && <Art id={rider(aboard[i])} />}
            </span>
          ))}
        </span>
        <span className="pz__tools">
          <button className="pz__again pz__tip" onClick={askTip} disabled={solved}>
            <IconBulb size={18} /> {words.route.tip}
          </button>
          <button className={tip === 'back' || early ? 'pz__again pz__back pz__back--tip' : 'pz__again pz__back'} onClick={back} disabled={prev < 0 || solved}>
            <IconBack size={18} /> {words.route.back}
          </button>
          <button className="pz__again" onClick={restart} disabled={walk.length === 1 || solved}>
            {words.again}
          </button>
        </span>
      </div>
      <div
        className="pz__grid pz__grid--route"
        style={{ gridTemplateColumns: `repeat(${grid.cols}, ${size}px)`, gridAutoRows: `${size}px` }}
        onPointerDown={driveDown}
        onPointerMove={driveMove}
        onPointerUp={driveUp}
        onPointerCancel={() => (drive.current = null)}
      >
        <svg className="pz__road" width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden>
          <polyline points={road} className="pz__road-base" style={{ strokeWidth: size * 0.42 }} />
          <polyline points={road} className="pz__road-line" style={{ strokeWidth: Math.max(2, size * 0.035) }} />
          {gone && (
            <polyline key={gone.n} points={line(gone.cells)} className="pz__road-gone" style={{ strokeWidth: size * 0.42 }} />
          )}
        </svg>
        {grid.walls.map((wall, cell) => {
          const stop = grid.stops.includes(cell);
          const cls = ['pz__cell', wall && 'pz__cell--wall', next.includes(cell) && 'pz__cell--next', tip === cell && 'pz__cell--tip', cell === grid.goal && 'pz__cell--goal'].filter(Boolean).join(' ');
          return (
            <button key={cell} data-cell={cell} className={cls} onClick={() => !slid.current && tap(cell)}>
              {wall && <Art id={spec.wall} />}
              {nope?.cell === cell && <span key={nope.n} className="pz__nope" />}
              {tip === cell && (
                <span className="pz__tipmark" style={{ rotate: `${tipDir * 90}deg` }} aria-label={words.route.tip}>
                  <IconArrow />
                </span>
              )}
              {cell === prev && !solved && (
                <span className={tip === 'back' || early ? 'pz__backmark pz__backmark--tip' : 'pz__backmark'} aria-label={words.route.back}>
                  <IconBack />
                </span>
              )}
              {cell === grid.goal && <Art id={spec.goal} className={solved ? 'pz__goal pz__goal--yes' : 'pz__goal'} />}
              {cell === grid.goal && sign && <span className="pz__sign">{sign}</span>}
              {/* A child waits by the road and climbs in when the bus stops here. */}
              {stop && (
                <Art
                  id={rider(cell)}
                  className={walk.includes(cell) ? 'pz__kid pz__kid--in' : early ? 'pz__kid pz__kid--missed' : gone?.cells.includes(cell) ? 'pz__kid pz__kid--out' : 'pz__kid'}
                />
              )}
            </button>
          );
        })}
        <div
          className={solved && at === grid.goal ? 'pz__driver pz__driver--home' : 'pz__driver'}
          style={{ width: size, height: size, transform: `translate(${here.x - size / 2}px, ${here.y - size / 2}px)` }}
        >
          <div key={`b${bump}`} className={bump ? 'pz__bump' : undefined}>
            <div key={`w${walk.length}`} className={grid.stops.includes(at) && walk.length > 1 ? 'pz__wobble pz__wobble--board' : 'pz__wobble'}>
              <Art id={spec.mover} className={right ? 'pz__mover pz__mover--right' : 'pz__mover'} />
            </div>
          </div>
        </div>
        {nope ? (
          <div key={nope.n} className="pz__bubble pz__bubble--nope" style={bubbleAt(at)}>
            <b>{nope.text}</b>
          </div>
        ) : tip === 'back' ? (
          <div className="pz__bubble pz__bubble--tip" style={bubbleAt(at)}>
            <IconBulb size={20} />
            <b>{words.route.tipBack}</b>
          </div>
        ) : early ? (
          // At school too early: who is still waiting.
          <div className="pz__bubble" style={bubbleAt(at)}>
            <b>{words.route.early}</b>
            <span className="pz__bubble-faces">
              {waiting.map((cell) => (
                <Art key={cell} id={rider(cell)} />
              ))}
            </span>
          </div>
        ) : stuck ? (
          <div className="pz__bubble" style={bubbleAt(at)}>
            <b>{words.route.empty}</b>
          </div>
        ) : null}
      </div>
    </>
  );
}

// ---------- slide ----------

function Slide({ spec, solved, win, fit, words }: Play<'slide'>) {
  const grid = useMemo(() => parse(spec.rows), [spec.rows]);
  const [at, setAt] = useState(grid.start);
  const [moves, setMoves] = useState(0);
  const size = fit(grid.cols, grid.rows, 0, 130);

  const push = (dir: number) => {
    if (solved) return;
    const to = slide(grid, at, dir);
    if (to === at) return play('thump', { vol: 0.5 });
    play('skate');
    setAt(to);
    setMoves((n) => n + 1);
    if (to === grid.goal) setTimeout(win, 320);
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const dir = ARROWS.indexOf(e.key);
      if (dir >= 0) push(dir);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  /** A tap on the ice pushes off towards that square. */
  const tap = (cell: number) => {
    const dc = (cell % grid.cols) - (at % grid.cols);
    const dr = Math.floor(cell / grid.cols) - Math.floor(at / grid.cols);
    if (!dc && !dr) return;
    push(Math.abs(dc) >= Math.abs(dr) ? (dc > 0 ? 1 : 3) : dr > 0 ? 2 : 0);
  };

  return (
    <>
      <div className="pz__bar">
        <span className="pz__chip">{fmt(words.slide.moves, { n: moves })}</span>
        <button className="pz__again" onClick={() => { setAt(grid.start); setMoves(0); }}>
          {words.again}
        </button>
      </div>
      <div className="pz__grid pz__grid--ice" style={{ gridTemplateColumns: `repeat(${grid.cols}, ${size}px)`, gridAutoRows: `${size}px` }}>
        {grid.walls.map((wall, cell) => (
          <button key={cell} className={wall ? 'pz__cell pz__cell--block' : 'pz__cell'} onClick={() => tap(cell)}>
            {wall && <Art id={spec.wall} />}
            {cell === grid.goal && cell !== at && <Art id={spec.goal} />}
          </button>
        ))}
        <div className="pz__slider" style={{ width: size, height: size, transform: `translate(${(at % grid.cols) * size}px, ${Math.floor(at / grid.cols) * size}px)` }}>
          <Art id={spec.mover} />
        </div>
      </div>
      <div className="pz__pad">
        {[0, 3, 1, 2].map((dir) => (
          <button key={dir} className={`pz__arrow pz__arrow--${dir}`} onClick={() => push(dir)} aria-label={ARROWS[dir]}>
            <svg viewBox="0 0 24 24" style={{ transform: `rotate(${dir * 90}deg)` }}>
              <path d="M12 4l8 10h-5v6H9v-6H4z" fill="currentColor" />
            </svg>
          </button>
        ))}
      </div>
    </>
  );
}

// ---------- order ----------

/** How long the wrong cards of a full row show red before they go back to the pile, in ms. */
const ORDER_BACK = 1200;

/**
 * Put the pictures in the right order (the same way as "Op volgorde" in HouseGames.tsx). A card goes
 * into the row by a tap (the first free place) or by dragging it to a place; in the row a tap puts it
 * back and a drag swaps two places. A full row is checked: what is right stays where it is and says
 * why, what is wrong shows red for a moment and goes back to the pile.
 */
function Order({ spec, text, round, solved, win, tell, fit, words }: Play<'order'>) {
  const pool = useMemo(() => shuffle(spec.items, random(31 + round * 17 + spec.items.length)), [spec.items, round]);
  const n = spec.items.length;
  /** Per place in the row: the card that lies there. */
  const [row, setRow] = useState<(string | null)[]>(() => Array(n).fill(null));
  /** Places that were checked and are right: they stay. */
  const [locked, setLocked] = useState<boolean[]>(() => Array(n).fill(false));
  /** The places that were just checked and are wrong, while they show red. */
  const [bad, setBad] = useState<number[]>([]);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  // On a narrow screen a long row is folded in two, so the names stay readable.
  const cols = fit(n, 2, 0, 60) >= 84 || n <= 3 ? n : Math.ceil(n / 2);
  const size = fit(cols, Math.ceil(n / cols) * 2, 0, 60);
  /** Nothing can be moved once it is solved, or while the wrong cards show red. */
  const busy = solved || bad.length > 0;

  /** The row as it is now; a full row is checked at once. */
  const settle = (next: (string | null)[]) => {
    setRow(next);
    if (next.some((v) => v === null)) return tell(null);
    const wrong = next.map((v, i) => (v === spec.items[i] ? -1 : i)).filter((i) => i >= 0);
    setLocked(next.map((v, i) => v === spec.items[i]));
    if (!wrong.length) return win();
    play('bad', { at: 0.15 });
    tell(words.order.wrong, true);
    setBad(wrong);
    timer.current = window.setTimeout(() => {
      setRow((now) => now.map((v, i) => (wrong.includes(i) ? null : v)));
      setBad([]);
      play('flip');
    }, ORDER_BACK);
  };
  const place = (art: string) => {
    if (busy || row.includes(art)) return;
    const k = row.indexOf(null);
    if (k < 0) return;
    play('tok');
    const next = [...row];
    next[k] = art;
    settle(next);
  };
  const back = (k: number) => {
    if (busy || locked[k] || row[k] === null) return;
    play('flip');
    const next = [...row];
    next[k] = null;
    setRow(next);
    tell(null);
  };

  /** A card being dragged: from the pile (`from` null) or out of a place in the row. */
  const [drag, setDrag] = useState<{ art: string; from: number | null; x0: number; y0: number; dx: number; dy: number; over: number | null } | null>(null);
  const dragNow = useRef(drag);
  dragNow.current = drag;
  /** Right after a drag the browser may still send a click: that one is not a tap. */
  const dragged = useRef(false);
  /** The free place under the pointer (not one that was checked right). */
  const placeAt = (x: number, y: number): number | null => {
    const el = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-place]');
    const k = el ? Number(el.dataset.place) : null;
    return k !== null && !locked[k] ? k : null;
  };
  const grab = (art: string, from: number | null, e: React.PointerEvent) => {
    if (busy || e.button !== 0 || (from !== null && locked[from])) return;
    dragged.current = false;
    setDrag({ art, from, x0: e.clientX, y0: e.clientY, dx: 0, dy: 0, over: null });
  };
  /** Dropped on a place it goes there (two places swap, a card from the pile sends the old one back); anywhere else it goes back to the pile. */
  const drop = (art: string, from: number | null, to: number | null) => {
    if (busy) return;
    const next = [...row];
    if (to === null) {
      if (from === null) return;
      next[from] = null;
      play('flip');
      setRow(next);
      return tell(null);
    }
    if (from === to) return;
    if (from !== null) next[from] = next[to];
    next[to] = art;
    play('tok');
    settle(next);
  };
  useEffect(() => {
    if (!drag) return;
    const move = (e: PointerEvent) => {
      const over = placeAt(e.clientX, e.clientY);
      setDrag((d) => d && { ...d, dx: e.clientX - d.x0, dy: e.clientY - d.y0, over });
    };
    const up = (e: PointerEvent) => {
      const d = dragNow.current;
      setDrag(null);
      // A quick flick may end before the last move was drawn: measure from the release too.
      if (!d || Math.hypot(e.clientX - d.x0, e.clientY - d.y0) <= 8) return;
      dragged.current = true;
      window.setTimeout(() => (dragged.current = false), 50);
      drop(d.art, d.from, placeAt(e.clientX, e.clientY));
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
  });
  /** The card in your hand follows the pointer (and lets the pointer see through it). */
  const held = (art: string, from: number | null) =>
    drag && drag.art === art && drag.from === from && Math.hypot(drag.dx, drag.dy) > 8
      ? { transform: `translate(${drag.dx}px, ${drag.dy}px) rotate(${Math.max(-6, Math.min(6, drag.dx / 25))}deg)`, pointerEvents: 'none' as const, zIndex: 5 }
      : undefined;

  return (
    <>
      <div className="pz__row" style={{ gridTemplateColumns: `repeat(${cols}, ${size}px)` }}>
        {spec.items.map((right, i) => {
          const art = row[i];
          const cls = [
            'pz__slot',
            art && 'pz__slot--full',
            locked[i] && 'pz__slot--right',
            bad.includes(i) && 'pz__slot--wrong',
            art && !locked[i] && !busy && 'pz__grab',
            drag?.over === i && drag.from !== i && 'pz__slot--over',
          ].filter(Boolean).join(' ');
          return (
            <button
              key={i}
              data-place={i}
              className={cls}
              style={art ? held(art, i) : undefined}
              onPointerDown={(e) => art && grab(art, i, e)}
              onClick={() => !dragged.current && back(i)}
            >
              <b>{i + 1}</b>
              {art && <Art id={art} />}
              {art && <span>{text.names?.[art]}</span>}
              {/* A card that lies right says why at once: how long it stays in the sea. */}
              {locked[i] && text.why?.[right] && <em>{text.why[right]}</em>}
            </button>
          );
        })}
      </div>
      <div className="pz__row pz__row--pool" style={{ gridTemplateColumns: `repeat(${cols}, ${size}px)` }}>
        {pool.map((art) => (
          <button
            key={art}
            className="pz__card pz__grab"
            disabled={row.includes(art)}
            style={held(art, null)}
            onPointerDown={(e) => !row.includes(art) && grab(art, null, e)}
            onClick={() => !dragged.current && place(art)}
          >
            <Art id={art} />
            <span>{text.names?.[art]}</span>
          </button>
        ))}
      </div>
    </>
  );
}

// ---------- pairs ----------

function Pairs({ spec, text, round, win, tell, fit }: Play<'pairs'>) {
  const cards = useMemo(
    () => shuffle(spec.pairs.flatMap(([a, b], pair) => [{ art: a, pair }, { art: b, pair }]), random(57 + round * 29)),
    [spec.pairs, round],
  );
  const [up, setUp] = useState<number[]>([]);
  const [found, setFound] = useState<number[]>([]);
  const cols = cards.length <= 6 ? 3 : cards.length <= 8 ? 4 : 5;
  const size = fit(cols, Math.ceil(cards.length / cols));

  const flip = (i: number) => {
    if (up.length === 2 || up.includes(i) || found.includes(cards[i].pair)) return;
    play('page', { vol: 0.6 });
    const now = [...up, i];
    setUp(now);
    if (now.length < 2) return;
    const [a, b] = now.map((k) => cards[k]);
    if (a.pair === b.pair) {
      play('good', { at: 0.15 });
      const all = [...found, a.pair];
      setFound(all);
      setUp([]);
      tell(text.why?.[spec.pairs[a.pair][1]] ?? null);
      if (all.length === spec.pairs.length) setTimeout(win, 900);
    } else {
      setTimeout(() => setUp([]), 950);
    }
  };

  return (
    <div className="pz__grid pz__grid--cards" style={{ gridTemplateColumns: `repeat(${cols}, ${size}px)`, gridAutoRows: `${size}px` }}>
      {cards.map((card, i) => {
        const open = up.includes(i) || found.includes(card.pair);
        return (
          <button key={i} className={['pz__flip', open && 'pz__flip--open', found.includes(card.pair) && 'pz__flip--found'].filter(Boolean).join(' ')} onClick={() => flip(i)}>
            {open ? <Art id={card.art} /> : <Art id="point" className="pz__back" />}
          </button>
        );
      })}
    </div>
  );
}

// ---------- switches ----------

function Switches({ spec, text, solved, win, tell, fit, words }: Play<'switches'>) {
  const [off, setOff] = useState<number[]>([]);
  const cols = spec.things.length <= 4 ? 2 : spec.things.length <= 6 ? 3 : 4;
  const size = fit(cols, Math.ceil(spec.things.length / cols), 0, 50);
  const waste = spec.things.filter((thing, i) => !thing.keep && !off.includes(i)).length;
  const total = spec.things.filter((thing) => !thing.keep).length;

  const tap = (i: number) => {
    if (solved) return;
    const thing = spec.things[i];
    if (thing.keep) {
      play('bad');
      return tell(text.why?.[thing.art] ?? null, true);
    }
    const nowOff = !off.includes(i);
    // The switch, and the device winding down.
    play('click');
    if (nowOff) play('power-down', { vol: 0.35 });
    const next = nowOff ? [...off, i] : off.filter((k) => k !== i);
    setOff(next);
    // Switched off: a short line about why that helps.
    tell(nowOff ? (text.why?.[thing.art] ?? null) : null);
    if (spec.things.every((other, k) => other.keep || next.includes(k))) win(true);
  };

  return (
    <>
      <div className="pz__meter" aria-label={words.switches.meter}>
        <span>{words.switches.meter}</span>
        <div>
          <i style={{ width: `${(waste / total) * 100}%` }} />
        </div>
      </div>
      <div className="pz__grid pz__grid--cards" style={{ gridTemplateColumns: `repeat(${cols}, ${size}px)`, gridAutoRows: `${size}px` }}>
        {spec.things.map((thing, i) => (
          <button key={i} className={off.includes(i) ? 'pz__thing pz__thing--off' : 'pz__thing pz__thing--on'} onClick={() => tap(i)}>
            <Art id={thing.art} />
            <span>{text.names?.[thing.art]}</span>
          </button>
        ))}
      </div>
    </>
  );
}

// ---------- split ----------

/** How long the power takes to flow from a panel to a device, in ms (matches the sp- animations in the styles). */
const FLOW = 1100;

type Point = { x: number; y: number };
/** A panel that is being dragged: where the finger is, and above which device (-1: none). */
type Drag = { i: number; x: number; y: number; dx: number; dy: number; over: number; moved: boolean };

/**
 * Splitting numbers: every device needs some power, every panel makes some. Give each device
 * exactly what it needs: 12 can be 6 + 6, or 5 + 4 + 3. Too much is not let through.
 * A panel that powers a device stays wired to it, with the power running along the cable.
 * Panels can be tapped (they go to the chosen device) or dragged onto any device.
 */
/** How wide a number house can be before its roof and picture stop growing (it only gets wider then). */
const TALL = 200;

function Split({ spec: base, text, solved, win, tell, fit, words }: Play<'split'>) {
  // The numbers for the player's age (see the `ages` of a split puzzle).
  const spec = useMemo(() => {
    const age = grade() + AGES[0];
    const set = [...(base.ages ?? [])].reverse().find((a) => age >= a.from);
    return set ? { ...base, devices: set.devices, panels: set.panels } : base;
  }, [base]);
  const w = words.split;
  /** For every panel, the device it powers, or -1 while it is free. Set as soon as it is sent. */
  const [on, setOn] = useState<number[]>(() => spec.panels.map(() => -1));
  /** The panels whose power has arrived at their device: only those count. */
  const [landed, setLanded] = useState<number[]>([]);
  /** The device the next tapped panel goes to. */
  const [sel, setSel] = useState(0);
  const [drag, setDrag] = useState<Drag | null>(null);
  /** A device that said no, to shake it (n starts the shake again). */
  const [nope, setNope] = useState<{ d: number; n: number } | null>(null);
  /** Stuck (nothing free fits any more): the wired panels beckon until one is taken back. */
  const [unplug, setUnplug] = useState(false);
  /** Counts the arrivals per device, so the device flashes every time power comes in. */
  const [zaps, setZaps] = useState<number[]>(() => spec.devices.map(() => 0));
  /** Where the panels and the devices are on the board, for the cables between them. */
  const [geo, setGeo] = useState<{ panels: Point[]; devices: Point[] } | null>(null);
  const boardEl = useRef<HTMLDivElement | null>(null);
  const panelEls = useRef<(HTMLButtonElement | null)[]>([]);
  const artEls = useRef<(HTMLDivElement | null)[]>([]);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const sum = (d: number, all = on, only?: number[]) => spec.panels.reduce((t, v, i) => t + (all[i] === d && (!only || only.includes(i)) ? v : 0), 0);
  const parts = (d: number, all = on) => spec.panels.filter((_, i) => all[i] === d);
  const name = (d: number) => text.names?.[spec.devices[d].art] ?? spec.devices[d].art;
  // As many panels in a row as fit at a size small hands can still tap; on a phone they go on two rows.
  // (Minus the gap between the panels, which `fit` does not know about.)
  const sizeFor = (c: number) => fit(c, Math.ceil(spec.panels.length / c) + 1.6, 0, 100) - 14;
  let cols = Math.min(spec.panels.length, 7);
  while (cols > 3 && sizeFor(cols) < 64) cols--;
  const size = sizeFor(cols);
  const { vw } = useWindowSize();
  /** The most panels any exact split for one device can take: its floor must fit them on one row. */
  const most = useMemo(() => {
    let n = 1;
    for (let m = 1; m < 1 << spec.panels.length; m++) {
      const picked = spec.panels.filter((_, i) => m >> i & 1);
      const total = picked.reduce((t, v) => t + v, 0);
      if (spec.devices.some((dev) => dev.need === total)) n = Math.max(n, picked.length);
    }
    return n;
  }, [spec]);
  /** The devices stand side by side, also on a phone; wide enough for their longest sum (chip 34 + gap 14, plus the walls). */
  // Only the width of the screen limits them (not `fit`, which stops at the size of a card).
  const room = Math.floor((vw - 76) / spec.devices.length) - 44;
  const devW = Math.max(110, Math.min(Math.max(Math.round(size * 2.6), most * 48 + 12), room));
  // A wide house does not grow taller than a house of TALL wide: its roof and picture stop there, so the panels stay in view.
  const roofH = Math.round(Math.min(devW, TALL) * 0.44 + 11);
  /** The first device that still needs power, starting at `from`. */
  const nextOpen = (all: number[], from: number) => {
    for (let k = 0; k < spec.devices.length; k++) {
      const d = (from + k) % spec.devices.length;
      if (sum(d, all) < spec.devices[d].need) return d;
    }
    return -1;
  };

  // Measure where everything stands (again when the screen changes size), to draw the cables.
  useEffect(() => {
    const measure = () => {
      const box = boardEl.current?.getBoundingClientRect();
      if (!box) return;
      const at = (el: Element | null | undefined, top = false): Point => {
        const r = el?.getBoundingClientRect();
        return r ? { x: r.left - box.left + r.width / 2, y: r.top - box.top + (top ? r.height * 0.3 : r.height / 2) } : { x: 0, y: 0 };
      };
      setGeo({ panels: panelEls.current.map((el) => at(el, true)), devices: artEls.current.map((el) => at(el)) });
    };
    measure();
    const t = window.setTimeout(measure, 300);
    window.addEventListener('resize', measure);
    return () => {
      clearTimeout(t);
      window.removeEventListener('resize', measure);
    };
  }, [size, devW, spec]);
  /** The cable from panel i to device d: up out of the panel, into the device from below. */
  const cable = (i: number, d: number) => {
    if (!geo) return '';
    const a = geo.panels[i];
    const b = geo.devices[d];
    const lift = Math.max(40, (a.y - b.y) * 0.55);
    return `M ${a.x} ${a.y} C ${a.x} ${a.y - lift}, ${b.x} ${b.y + lift}, ${b.x} ${b.y}`;
  };

  /** Sends panel i to device `to`, or to the chosen device. */
  const give = (i: number, to?: number) => {
    if (solved || on[i] >= 0) return;
    const d = to ?? (sum(sel) < spec.devices[sel].need ? sel : nextOpen(on, sel));
    if (d < 0) return;
    const { need } = spec.devices[d];
    const now = sum(d);
    const v = spec.panels[i];
    if (now + v > need) {
      play('zap');
      play('bad', { at: 0.15 });
      setNope({ d, n: (nope?.n ?? 0) + 1 });
      // Stuck: no panel that is still free fits anywhere. Then one has to come back first, and the wired ones beckon.
      const stuck = spec.panels.every((p, k) => on[k] >= 0 || spec.devices.every((dev, x) => sum(x) + p > dev.need));
      if (stuck) {
        setUnplug(true);
        return tell(w.stuck, true);
      }
      return tell(fmt(w.over, { sum: [...parts(d), v].join(' + '), total: now + v, name: name(d), n: need }), true);
    }
    const next = on.map((x, k) => (k === i ? d : x));
    setOn(next);
    setSel(d);
    tell(null);
    // The power runs along the cable.
    play('zap', { vol: 0.6 });
    timers.current.push(
      window.setTimeout(() => {
        setLanded((all) => [...all, i]);
        setZaps((all) => all.map((n, k) => (k === d ? n + 1 : n)));
        // Not full yet: no word about how much is missing, that sum is for the child.
        if (now + v < need) return play('flip');
        play('power-up', { vol: 0.6 });
        play('good', { at: 0.15 });
        tell(fmt(w.done, { name: name(d), sum: parts(d, next).join(' + '), n: need }));
        const open = nextOpen(next, d);
        if (open < 0) return void timers.current.push(window.setTimeout(() => win(true), 700));
        setSel(open);
      }, FLOW),
    );
  };
  /** Unplugs a panel: it goes back to being free. */
  const back = (i: number) => {
    if (solved || !landed.includes(i)) return;
    play('plug');
    setUnplug(false);
    setSel(on[i]);
    setOn(on.map((x, k) => (k === i ? -1 : x)));
    setLanded(landed.filter((k) => k !== i));
    tell(null);
  };

  // ---- dragging: a panel follows the finger and is dropped on a device; a tap without moving gives it to the chosen device.
  const deviceAt = (x: number, y: number) => {
    const el = document.elementFromPoint(x, y)?.closest('[data-dev]');
    return el ? Number(el.getAttribute('data-dev')) : -1;
  };
  const down = (i: number, e: React.PointerEvent<HTMLButtonElement>) => {
    if (solved || e.button !== 0) return;
    // A panel that is wired up is unplugged with a tap.
    if (on[i] >= 0) return back(i);
    const r = e.currentTarget.getBoundingClientRect();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Not every pointer can be captured; dragging still works while it stays over the panel.
    }
    setDrag({ i, x: e.clientX, y: e.clientY, dx: r.left + r.width / 2 - e.clientX, dy: r.top + r.height / 2 - e.clientY, over: -1, moved: false });
  };
  const move = (e: React.PointerEvent) => {
    if (!drag) return;
    const moved = drag.moved || Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 8;
    if (!moved) return;
    setDrag({ ...drag, x: e.clientX, y: e.clientY, moved, over: deviceAt(e.clientX, e.clientY) });
  };
  const up = (e: React.PointerEvent) => {
    if (!drag) return;
    setDrag(null);
    if (!drag.moved) return give(drag.i);
    const d = deviceAt(e.clientX, e.clientY);
    if (d >= 0) give(drag.i, d);
  };

  return (
    <div className="sp__board" ref={boardEl}>
      {/* The cables lie under the houses and the panels: they come out of one and go into the other. */}
      {geo && (
        <svg className="sp__wires" aria-hidden>
          {spec.panels.map((_v, i) =>
            on[i] >= 0 ? (
              <g key={`${i}:${on[i]}`} className={landed.includes(i) ? 'sp__wire' : 'sp__wire sp__wire--new'}>
                <path d={cable(i, on[i])} pathLength={1} className="sp__wire-base" />
                <path d={cable(i, on[i])} pathLength={1} className="sp__wire-sun" />
                <path d={cable(i, on[i])} pathLength={1} className="sp__wire-sparks" />
              </g>
            ) : null,
          )}
        </svg>
      )}
      <div className="sp__devices">
        {spec.devices.map((dev, d) => {
          const got = sum(d, on, landed);
          const full = got === dev.need;
          const cls = [
            'sp__device',
            full && 'sp__device--on',
            d === sel && !full && !solved && 'sp__device--sel',
            drag?.moved && drag.over === d && 'sp__device--over',
          ].filter(Boolean).join(' ');
          return (
            <div key={d} data-dev={d} className={cls} onClick={() => !full && (play('flip'), setSel(d))} style={{ width: devW }}>
              <div key={nope?.d === d ? nope.n : 0} className={nope?.d === d ? 'sp__house sp__house--no' : 'sp__house'}>
                {/* A number house: the roof says what it needs, the floor how it is split (what is still missing is for the child to work out). */}
                <div className="sp__roof" style={{ height: roofH }}>
                  <svg viewBox="0 0 100 44" preserveAspectRatio="none" aria-hidden>
                    <polygon points="2,42 50,3 98,42" />
                  </svg>
                  <b>{dev.need}</b>
                </div>
                <div className="sp__body">
                  {/* The device wakes up bit by bit: grey without power, in full colour when it has enough. */}
                  <div
                    key={zaps[d]}
                    ref={(el) => { artEls.current[d] = el; }}
                    className={zaps[d] ? 'sp__glow sp__glow--zap' : 'sp__glow'}
                    style={{ ['--got' as string]: got / dev.need }}
                  >
                    <Art id={dev.art} className="sp__art" size={Math.round(Math.min(devW, TALL) * 0.55)} />
                  </div>
                  <span className="sp__name">{name(d)}</span>
                  <span className="sp__floor">
                    {spec.panels.map((v, i) =>
                      on[i] === d && landed.includes(i) ? (
                        <button key={i} className="sp__chip" onClick={(e) => { e.stopPropagation(); back(i); }} aria-label={w.back}>
                          {v}
                        </button>
                      ) : null,
                    )}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <div className="sp__pile" style={{ gridTemplateColumns: `repeat(${cols}, ${size}px)` }}>
        {spec.panels.map((v, i) => (
          <button
            key={i}
            ref={(el) => { panelEls.current[i] = el; }}
            className={['sp__panel', on[i] >= 0 && 'sp__panel--wired', unplug && !solved && landed.includes(i) && 'sp__panel--hint', drag?.moved && drag.i === i && 'sp__panel--lifted'].filter(Boolean).join(' ')}
            disabled={solved}
            aria-label={on[i] >= 0 ? w.back : undefined}
            style={{ height: size }}
            onPointerDown={(e) => down(i, e)}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={() => setDrag(null)}
            // Keyboard: Enter or space gives it to the chosen device (or unplugs it).
            onClick={(e) => e.detail === 0 && (on[i] >= 0 ? back(i) : give(i))}
          >
            <Art id="paneel" />
            <b>{v}</b>
          </button>
        ))}
      </div>
      {drag?.moved &&
        createPortal(
          <div className="sp__ghost" style={{ width: size, height: size, transform: `translate(${drag.x + drag.dx - size / 2}px, ${drag.y + drag.dy - size / 2}px)` }}>
            <Art id="paneel" />
            <b>{spec.panels[drag.i]}</b>
          </div>,
          document.body,
        )}
    </div>
  );
}

// ---------- pick ----------

function Pick({ spec, text, solved, win, tell, fit, words }: Play<'pick'>) {
  const [found, setFound] = useState<number[]>([]);
  const [wrong, setWrong] = useState(-1);
  const cols = spec.things.length <= 6 ? 3 : 4;
  const size = fit(cols, Math.ceil(spec.things.length / cols), 0, 50);
  const total = spec.things.filter((thing) => thing.good).length;

  const tap = (i: number) => {
    if (solved || found.includes(i)) return;
    const thing = spec.things[i];
    tell(text.why?.[thing.art] ?? null, !thing.good);
    if (!thing.good) {
      play('bad');
      return setWrong(i);
    }
    play('good');
    setWrong(-1);
    const next = [...found, i];
    setFound(next);
    // The why of the last one stays on screen under the cheer, so there is time to read it.
    if (next.length === total) setTimeout(() => win(true), 1100);
  };

  return (
    <>
      {/* How many there are to find, and how many are found. */}
      <div className="pz__bar pz__bar--mid">
        <span className="pz__chip" key={found.length}>{fmt(words.pick.found, { n: found.length, total })}</span>
      </div>
      <div className="pz__grid pz__grid--cards" style={{ gridTemplateColumns: `repeat(${cols}, ${size}px)`, gridAutoRows: `${size}px` }}>
        {spec.things.map((thing, i) => (
          <button key={i} className={['pz__thing', found.includes(i) && 'pz__thing--good', wrong === i && 'pz__thing--bad'].filter(Boolean).join(' ')} onClick={() => tap(i)}>
            <Art id={thing.art} />
            <span>{text.names?.[thing.art]}</span>
            {found.includes(i) && <i className="pz__got" />}
          </button>
        ))}
      </div>
    </>
  );
}

// ---------- green ----------

/**
 * The traffic light: lanes wait at red, each full of one kind of vehicle with a number of people in each.
 * Tap the lane that moves the most people: it gets green and drives off. Then the next. A long row of cars
 * can carry fewer people than one bus: count the people, not the vehicles.
 */
function Green({ spec: base, text, round, solved, win, tell, fit, words }: Play<'green'>) {
  // The lanes for the player's age (see the `ages` of a green puzzle).
  const spec = useMemo(() => {
    const age = grade() + AGES[0];
    const set = [...(base.ages ?? [])].reverse().find((a) => age >= a.from);
    return set ? { ...base, lanes: set.lanes } : base;
  }, [base]);
  const [gone, setGone] = useState<number[]>([]);
  const [wrong, setWrong] = useState(-1);
  const people = (i: number) => spec.lanes[i].n * spec.lanes[i].riders;
  const longest = Math.max(...spec.lanes.map((l) => l.n));
  // A vehicle overlaps the one in front a little, so a long lane still fits.
  const size = Math.min(130, fit(longest * 0.72 + 1.4, spec.lanes.length, 0, 110));

  // Put the lanes in order: tap the lane with the most people, then the next, until all have gone.
  // The slots above the lanes show the order so far and which place comes next.
  const tap = (i: number) => {
    if (solved || gone.includes(i)) return;
    const most = Math.max(...spec.lanes.map((_, k) => (gone.includes(k) ? 0 : people(k))));
    if (people(i) < most) {
      play('bad');
      setWrong(i);
      return tell(fmt(words.green.wrong, { n: people(i) }), true);
    }
    play('good');
    play('click', { at: 0.15 });
    setWrong(-1);
    const next = [...gone, i];
    setGone(next);
    const name = text.names?.[spec.lanes[i].art] ?? '';
    const nth = (k: number) => words.green.nth[k] ?? `${k + 1}`;
    const last = next.length === spec.lanes.length;
    tell(last ? fmt(words.green.last, { name, n: people(i) }) : fmt(words.green.right, { name, n: people(i), nth: nth(gone.length), next: nth(next.length) }));
    if (last) setTimeout(() => win(), 1400);
  };

  return (
    <div className={solved ? 'pz-gr pz-gr--done' : 'pz-gr'} style={{ ['--v' as string]: `${size}px`, minWidth: Math.round(size * (longest * 0.72 + 1.2)) }}>
      {/* Which level this is: the lanes get harder with every pull of the lever. */}
      <div className="pz__bar pz__bar--mid" aria-label={fmt(words.green.level, { n: round + 1, total: 3 })}>
        <span className="pz-gr__stars" aria-hidden>
          {[0, 1, 2].map((k) => (
            <i key={k} className={k <= round ? 'pz-gr__star pz-gr__star--on' : 'pz-gr__star'} />
          ))}
        </span>
      </div>
      {/* The order so far: a slot per lane, filled with what got green; the next one to fill pulses. */}
      <div className="pz-gr__order" aria-label={words.green.order}>
        <span className="pz-gr__orderlabel">{words.green.order}</span>
        {spec.lanes.map((_, k) => (
          <span key={k} className={['pz-gr__slot', k < gone.length && 'pz-gr__slot--full', k === gone.length && !solved && 'pz-gr__slot--next'].filter(Boolean).join(' ')}>
            {k < gone.length ? <Art id={spec.lanes[gone[k]].art} /> : <b>{words.green.nth[k] ?? k + 1}</b>}
          </span>
        ))}
      </div>
      {spec.lanes.map((lane, i) => {
        const go = gone.includes(i);
        return (
          <button
            key={i}
            className={['pz-gr__lane', go && 'pz-gr__lane--go', wrong === i && 'pz-gr__lane--bad'].filter(Boolean).join(' ')}
            onClick={() => tap(i)}
            aria-label={`${text.names?.[lane.art] ?? lane.art}: ${fmt(words.green.people, { n: people(i) })}`}
          >
            <span className="pz-gr__road">
              {Array.from({ length: lane.n }, (_, k) => (
                <span key={k} className={lane.art.includes('bus') ? 'pz-gr__car pz-gr__car--long' : 'pz-gr__car'} style={{ transitionDelay: `${(lane.n - 1 - k) * 70}ms` }}>
                  <Art id={lane.art} />
                  <i className="pz-gr__riders">{lane.riders}</i>
                </span>
              ))}
            </span>
            {/* The light stands at the front of the lane: the vehicles face it. */}
            <span className="pz-gr__light">
              <Art id={go ? 'licht-groen' : 'licht-rood'} />
              {go && <b className="pz-gr__turn">{gone.indexOf(i) + 1}</b>}
            </span>
          </button>
        );
      })}
    </div>
  );
}

// ---------- the room ----------

type Props = {
  info: PuzzleInfo;
  onDone: () => void;
  onClose: () => void;
  /** Go to another level; `solved` says the level that is open now was just solved. */
  onLevel?: (round: number, solved: boolean) => void;
  /** Shows a button that solves the puzzle at once, for testing. */
  debug?: boolean;
};

export function PuzzleRoom({ info, onDone, onClose, onLevel, debug }: Props) {
  const t = useT();
  const words = t.world.puzzles;
  const { spec, text, round } = info;
  const { vw, vh } = useWindowSize();
  const [solved, setSolved] = useState(false);
  const [note, setNote] = useState<{ text: string; wrong: boolean } | null>(null);

  // A phone on its side: the words on the left and the board beside them (css/pz.css), so the board is never below
  // the edge. The lab and the split have layouts of their own.
  const wide = vw > vh && vh < 560 && spec.kind !== 'lab' && spec.kind !== 'split';
  const fit = (cols: number, rows: number, sideCols = 0, below = 0) =>
    wide
      ? Math.floor(Math.max(34, Math.min(190, (vw - 400) / (cols + sideCols), (vh - 110 - below) / rows)))
      : Math.floor(Math.max(40, Math.min(190, (vw - 76) / (cols + sideCols), (vh - 330 - below) / rows)));
  const win = (keep = false) => {
    play('win');
    setSolved(true);
    if (!keep) setNote(null);
  };
  const tell = (line: string | null, wrong = false) => setNote(line ? { text: line, wrong } : null);
  const all = { text, round, solved, win, tell, fit, words };

  let board: ReactNode;
  switch (spec.kind) {
    case 'cables':
      board = <Cables spec={spec} {...all} />;
      break;
    case 'route':
      board = <Route spec={spec} {...all} />;
      break;
    case 'slide':
      board = <Slide spec={spec} {...all} />;
      break;
    case 'order':
      board = <Order spec={spec} {...all} />;
      break;
    case 'pairs':
      board = <Pairs spec={spec} {...all} />;
      break;
    case 'switches':
      board = <Switches spec={spec} {...all} />;
      break;
    case 'split':
      board = <Split spec={spec} {...all} />;
      break;
    case 'pick':
      board = <Pick spec={spec} {...all} />;
      break;
    case 'green':
      board = <Green spec={spec} {...all} />;
      break;
    case 'lab':
      // The lab talks in its own box, so the line at the top stays away (see .ws--lab in css/ws.css).
      board = <LabIsland onSolved={win} />;
      break;
  }

  const levels = onLevel ? info.levels : undefined;
  const beaten = levels?.map((done, i) => done || (i === round && solved));
  const open = beaten ? beaten.indexOf(false) : -1;
  const next = beaten && solved ? beaten.findIndex((done, i) => !done && i !== round) : -1;
  /** The cross: a puzzle that was solved still counts, also without the green button. */
  const leave = () => {
    if (!solved) return onClose();
    if (next < 0) return onDone();
    onLevel!(round, true);
    onClose();
  };

  const say = solved ? text.solved : (note?.text ?? text.say[Math.min(round, text.say.length - 1)]);
  return (
    <div className={`ws ws--${spec.kind}`}>
      <div className={wide ? 'ws__room pz pz--wide' : 'ws__room pz'} style={{ minWidth: Math.min(vw - 20, 360), fontSize: Math.round(Math.max(16, Math.min(22, Math.min(vw, vh) / 42))) }}>
        <header className="ws__head">
          <h2>{text.title}</h2>
          <button className="icon-btn" onClick={leave} aria-label={words.later}>
            ✕
          </button>
        </header>
        {/* What you are told on the way (why it helps) stands out from the standing instruction: green, or red when wrong. */}
        <p className={`ws__say pz__say${note && !solved ? (note.wrong ? ' ws__say--wrong' : ' ws__say--told') : ''}`} key={say}>
          {say}
        </p>
        {/* The last why (see `win`): it stays under the cheer. */}
        {solved && note && !note.wrong && <p className="ws__say pz__say ws__say--told">{note.text}</p>}
        {/* Why this matters (the bus instead of all those cars): a line per round. */}
        {solved && text.after?.[round] && (
          <p className="ws__say pz__say ws__say--told">
            {fmt(text.after[round], { n: spec.kind === 'route' ? spec.rows.join('').split('o').length - 1 : 0 })}
          </p>
        )}
        {levels && beaten && (
          <nav className="pz__levels">
            {levels.map((_, i) => (
              <button
                key={i}
                className={['pz__level', beaten[i] && 'pz__level--done', i === round && 'pz__level--now'].filter(Boolean).join(' ')}
                disabled={i === round || (open >= 0 && i > open)}
                onClick={() => onLevel!(i, solved)}
                aria-label={fmt(words.level, { n: i + 1 })}
              >
                {i + 1}
              </button>
            ))}
          </nav>
        )}
        <div className="pz__board">{board}</div>
        {debug && !solved && (
          <button className="btn btn--ghost" onClick={() => win()}>
            Debug: los op
          </button>
        )}
        {solved && next >= 0 && (
          <button className="btn btn--big btn--green btn--pulse ws__take" onClick={() => onLevel!(next, true)}>
            {words.next} →
          </button>
        )}
        {solved && next < 0 && (
          <button className="btn btn--big btn--green btn--pulse ws__take" onClick={onDone}>
            {info.kit && <Art id={info.kit} />}
            {text.take}
          </button>
        )}
      </div>
    </div>
  );
}
