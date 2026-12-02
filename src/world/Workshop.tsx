import { useMemo, useState } from 'react';
import { Art } from '../components/Art';
import { IconBulb } from '../components/Icons';
import { useT } from '../i18n';
import { play } from '../lib/sound';
import { useWindowSize } from '../lib/useWindowSize';
import { E, LEVELS, makeCables, powered, random, shuffle, SIDES, turned } from './cables';

// Inside the workshop: the puzzle that earns a windmill kit.
// First pick the three real windmill parts from the shelf, then test the windmill
// by turning the cables until the power reaches every lamp.

const PARTS = ['part-blades', 'part-motor', 'part-mast'] as const;
type PartArt = (typeof PARTS)[number];
/** Things on the shelf that have nothing to do with a windmill. */
const DECOYS = ['bike', 'radio', 'mug', 'sponge', 'pen', 'sweater', 'carrot', 'cactus', 'snowman', 'tv', 'toothbrush', 'notebook'];

type Props = {
  level: number;
  onDone: () => void;
  onClose: () => void;
  /** Shows a button that solves the puzzle at once, for testing. */
  debug?: boolean;
};

export function Workshop({ level: index, onDone, onClose, debug }: Props) {
  const t = useT();
  const w = t.world.workshop;
  const level = LEVELS[Math.min(index, LEVELS.length - 1)];

  // The shelf: the three real parts between things that do not belong.
  const shelf = useMemo(() => {
    const rand = random(101 + index * 37);
    return shuffle([...PARTS, ...shuffle(DECOYS, rand).slice(0, level.decoys)], rand);
  }, [index, level]);
  const [found, setFound] = useState<PartArt[]>([]);
  const [wrong, setWrong] = useState<string | null>(null);

  // The cables: the tiles as they were laid, and how often each one was turned.
  const { laid, answer } = useMemo(() => makeCables(level, random(977 + index * 131)), [index, level]);
  const [turns, setTurns] = useState<number[]>(() => laid.map(() => 0));
  const tiles = laid.map((mask, i) => turned(mask, turns[i]));
  const live = powered(level, tiles);
  const lit = level.lamps.map((row) => {
    const cell = row * level.cols + level.cols - 1;
    return live[cell] && (tiles[cell] & E) !== 0;
  });
  const assembling = found.length < PARTS.length;
  const solved = !assembling && lit.every(Boolean);

  // A tip for the cables: the next tile to turn. `goal` is how every tile lies when all is right, and
  // `far` how many tiles the power has run through before it gets to a tile (-1: a loose piece beside
  // the cables, which does not matter). The tip follows the cable from the windmill.
  const goal = useMemo(() => laid.map((mask, i) => turned(mask, answer[i])), [laid, answer]);
  const far = useMemo(() => {
    const steps = goal.map(() => -1);
    const start = level.source * level.cols;
    steps[start] = 0;
    const todo = [start];
    while (todo.length) {
      const cell = todo.shift()!;
      for (const side of SIDES) {
        if (!(goal[cell] & side.bit)) continue;
        const c = (cell % level.cols) + side.dc;
        const r = Math.floor(cell / level.cols) + side.dr;
        if (c < 0 || r < 0 || c >= level.cols || r >= level.rows) continue;
        const next = r * level.cols + c;
        if (steps[next] >= 0 || !(goal[next] & side.back)) continue;
        steps[next] = steps[cell] + 1;
        todo.push(next);
      }
    }
    return steps;
  }, [goal, level]);
  const [tipAt, setTipAt] = useState<number | null>(null);
  /** How many turns were made when the last tip was asked: twenty turns later the button asks for attention. */
  const [tipFrom, setTipFrom] = useState(0);
  const turnsMade = turns.reduce((sum, n) => sum + n, 0);
  /** The tile that blinks: until it lies right. */
  const tipTile = tipAt !== null && !solved && tiles[tipAt] !== goal[tipAt] ? tipAt : null;
  const askTip = () => {
    // The wrong tile that is nearest to the windmill along the cable.
    const i = tiles.reduce((best, mask, k) => (far[k] >= 0 && mask !== goal[k] && (best < 0 || far[k] < far[best]) ? k : best), -1);
    if (i < 0) return;
    play('sparkle', { vol: 0.5 });
    setTipAt(i);
    setTipFrom(turnsMade);
  };

  const pick = (art: string) => {
    // Taken off the shelf.
    play('clank');
    if ((PARTS as readonly string[]).includes(art)) {
      play('good', { at: 0.15 });
      setWrong(null);
      setFound((now) => [...now, art as PartArt]);
    } else {
      play('bad', { at: 0.15 });
      setWrong(art);
    }
  };
  const turn = (i: number) => {
    if (solved) return;
    play('click');
    const next = turns.map((n, k) => (k === i ? n + 1 : n));
    setTurns(next);
    const after = laid.map((mask, k) => turned(mask, next[k]));
    const reach = powered(level, after);
    if (level.lamps.every((row) => reach[row * level.cols + level.cols - 1] && after[row * level.cols + level.cols - 1] & E)) {
      // The lamps come on.
      play('power-up');
      play('win', { at: 0.2 });
    }
  };

  // Everything grows with the screen: as big as fits, both in width and in height.
  const { vw, vh } = useWindowSize();
  // Cable tiles: the board is `cols` tiles plus the windmill and the lamps (0.85 tile each) wide.
  // (Below the board there is the tip button, so a little less height than the shelf gets.)
  const size = Math.floor(Math.max(40, Math.min(150, (vw - 76) / (level.cols + 1.7), (vh - 396) / level.rows)));
  const end = Math.round(size * 0.85);
  // Shelf: three things next to each other, up to three rows, with the plan above it.
  const thing = Math.floor(Math.max(84, Math.min(190, (vw - 100) / 3, (vh - 300) / 4.2)));
  const roomWidth = assembling ? thing * 3 + 76 : size * level.cols + end * 2 + 52;
  const say = assembling ? (wrong ? w.wrong : found.length ? w.right : w.pick) : solved ? w.solved : tipTile !== null ? w.tipSay : level.lamps.length > 1 ? w.testMany : w.test;

  return (
    <div className="ws">
      <div className="ws__room" style={{ width: roomWidth, fontSize: Math.round(Math.max(16, Math.min(24, (assembling ? thing : size) * 0.2))) }}>
        <header className="ws__head">
          <h2>{w.title}</h2>
          <button className="icon-btn" onClick={solved ? onDone : onClose} aria-label={w.later}>
            ✕
          </button>
        </header>
        <p className={wrong && assembling ? 'ws__say ws__say--wrong' : 'ws__say'} key={say}>
          {say}
        </p>

        {assembling ? (
          <>
            <div className="ws__plan" style={{ ['--slot' as string]: `${Math.round(thing * 0.86)}px` }}>
              {PARTS.map((part) => (
                <div key={part} className={found.includes(part) ? 'ws__slot ws__slot--full' : 'ws__slot'}>
                  <Art id={part} />
                  <span>{w.slots[part]}</span>
                  {/* What the part does, in a few words (not every child knows what a dynamo is). */}
                  <small>{w.slotHints[part]}</small>
                </div>
              ))}
            </div>
            <div className="ws__shelf">
              {shelf
                .filter((art) => !found.includes(art as PartArt))
                .map((art) => (
                  <button key={art} className={wrong === art ? 'ws__thing ws__thing--wrong' : 'ws__thing'} onClick={() => pick(art)}>
                    <Art id={art} />
                  </button>
                ))}
            </div>
          </>
        ) : (
          <div
            className="ws__board"
            style={{ ['--end' as string]: `${Math.round(end * 0.88)}px`, gridTemplateColumns: `${end}px repeat(${level.cols}, ${size}px) ${end}px`, gridTemplateRows: `repeat(${level.rows}, ${size}px)` }}
          >
            <div className="ws__end" style={{ gridColumn: 1, gridRow: level.source + 1 }}>
              <Art id="wind" />
            </div>
            {tiles.map((_, i) => (
              <button
                key={i}
                className={['ws__tile', live[i] && 'ws__tile--live', tipTile === i && 'ws__tile--tip'].filter(Boolean).join(' ')}
                style={{ gridColumn: (i % level.cols) + 2, gridRow: Math.floor(i / level.cols) + 1 }}
                onClick={() => turn(i)}
                aria-label={w.turn}
              >
                <svg viewBox="0 0 100 100" style={{ transform: `rotate(${turns[i] * 90}deg)` }}>
                  {SIDES.filter((side) => laid[i] & side.bit).map((side) => (
                    <line key={side.bit} x1="50" y1="50" x2={50 + side.dc * 50} y2={50 + side.dr * 50} />
                  ))}
                  <circle cx="50" cy="50" r="13" />
                </svg>
              </button>
            ))}
            {level.lamps.map((row, k) => (
              <div key={row} className={lit[k] ? 'ws__end ws__end--lit' : 'ws__end ws__end--dark'} style={{ gridColumn: level.cols + 2, gridRow: row + 1 }}>
                <Art id="lamp" />
              </div>
            ))}
          </div>
        )}

        {/* For who is stuck with the cables; after twenty turns the button asks for attention. */}
        {!assembling && !solved && (
          <button className={turnsMade - tipFrom >= 20 ? 'btn btn--ghost btn--pulse' : 'btn btn--ghost'} onClick={askTip}>
            <IconBulb size={22} /> {w.tip}
          </button>
        )}

        {debug && !solved && (
          <button
            className="btn btn--ghost"
            onClick={() => {
              setFound([...PARTS]);
              setTurns(answer);
            }}
          >
            Debug: los op
          </button>
        )}

        {solved && (
          <button className="btn btn--big btn--green btn--pulse ws__take" onClick={onDone}>
            <Art id="kit" />
            {w.take}
          </button>
        )}
      </div>
    </div>
  );
}
