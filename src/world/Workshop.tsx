import './css/ws.css';
import { useMemo, useRef, useState } from "react";
import { Art } from "../components/Art";
import { IconBulb } from "../components/Icons";
import { useT } from "../i18n";
import { play } from "../lib/sound";
import { useWindowSize } from "../lib/useWindowSize";
import { young } from "../state/age";
import { over, useDrag } from "./sciDrag";
import {
  E,
  LEVELS,
  makeCables,
  powered,
  random,
  shuffle,
  SIDES,
  turned,
} from "./cables";

// Inside the workshop: the puzzle that earns a windmill kit.
// First drag the three real windmill parts from the shelf onto their own place on the plan
// (or tap a thing, then its place), then test the windmill
// by turning the cables until the power reaches every lamp.

const PARTS = ["part-blades", "part-motor", "part-mast"] as const;
type PartArt = (typeof PARTS)[number];
/** Things on the shelf that have nothing to do with a windmill. */
const DECOYS = [
  "bike",
  "radio",
  "mug",
  "sponge",
  "pen",
  "sweater",
  "carrot",
  "cactus",
  "snowman",
  "tv",
  "toothbrush",
  "notebook",
];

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
    return shuffle(
      [...PARTS, ...shuffle(DECOYS, rand).slice(0, level.decoys)],
      rand,
    );
  }, [index, level]);
  /** From 8 years old the plan shows nothing: the child must know the parts, and they fit on any place. */
  const open = !young();
  /** What lies on each place of the plan. */
  const [filled, setFilled] = useState<(PartArt | null)[]>(() =>
    PARTS.map(() => null),
  );
  const found = filled.filter((p): p is PartArt => p !== null);
  const [wrong, setWrong] = useState<string | null>(null);
  /** The last wrong try was a real part on another part's place (not a thing that does not belong). */
  const [elsewhere, setElsewhere] = useState(false);

  // The cables: the tiles as they were laid, and how often each one was turned.
  const { laid, answer } = useMemo(
    () => makeCables(level, random(977 + index * 131)),
    [index, level],
  );
  const [turns, setTurns] = useState<number[]>(() => laid.map(() => 0));
  const tiles = laid.map((mask, i) => turned(mask, turns[i]));
  const live = powered(level, tiles);
  const lit = level.lamps.map((row) => {
    const cell = row * level.cols + level.cols - 1;
    return live[cell] && (tiles[cell] & E) !== 0;
  });
  const built = found.length >= PARTS.length;
  /** The child saw the finished plan and tapped on to the test: until then the shelf stays. */
  const [testing, setTesting] = useState(false);
  const assembling = !testing;
  const solved = testing && lit.every(Boolean);

  // A tip for the cables: the next tile to turn. `goal` is how every tile lies when all is right, and
  // `far` how many tiles the power has run through before it gets to a tile (-1: a loose piece beside
  // the cables, which does not matter). The tip follows the cable from the windmill.
  const goal = useMemo(
    () => laid.map((mask, i) => turned(mask, answer[i])),
    [laid, answer],
  );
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
  const tipTile =
    tipAt !== null && !solved && tiles[tipAt] !== goal[tipAt] ? tipAt : null;
  const askTip = () => {
    // The wrong tile that is nearest to the windmill along the cable.
    const i = tiles.reduce(
      (best, mask, k) =>
        far[k] >= 0 && mask !== goal[k] && (best < 0 || far[k] < far[best])
          ? k
          : best,
      -1,
    );
    if (i < 0) return;
    play("sparkle", { vol: 0.5 });
    setTipAt(i);
    setTipFrom(turnsMade);
  };

  /** A thing from the shelf is put on place `k` of the plan: a real part fits there (when young: only its own part). */
  const place = (art: string, k: number) => {
    play("clank");
    if (
      art === PARTS[k] ||
      (open && (PARTS as readonly string[]).includes(art))
    ) {
      // The last part: a bigger sound, and the plan stays up until the child taps on.
      play(found.length + 1 >= PARTS.length ? "win" : "good", { at: 0.15 });
      setWrong(null);
      setFilled((now) => now.map((p, i) => (i === k ? (art as PartArt) : p)));
    } else {
      play("bad", { at: 0.15 });
      setWrong(art);
      setElsewhere((PARTS as readonly string[]).includes(art));
    }
  };

  // Dragging a thing from the shelf onto a place on the plan. A tap (no drag) picks it up:
  // then a tap on a place puts it there.
  const slots = useRef<(HTMLElement | null)[]>([]);
  const slotAt = (x: number, y: number) =>
    filled.findIndex((p, k) => p === null && over(slots.current[k], x, y, 10));
  const { drag, grab, chosen, setChosen } = useDrag<string>((art, x, y) => {
    const k = slotAt(x, y);
    if (k >= 0) place(art, k);
  });
  const hover = drag?.moved ? slotAt(drag.x, drag.y) : -1;
  const tapSlot = (k: number) => {
    if (chosen === null || filled[k] !== null) return;
    place(chosen, k);
    setChosen(null);
  };

  const turn = (i: number) => {
    if (solved) return;
    play("click");
    const next = turns.map((n, k) => (k === i ? n + 1 : n));
    setTurns(next);
    const after = laid.map((mask, k) => turned(mask, next[k]));
    const reach = powered(level, after);
    if (
      level.lamps.every(
        (row) =>
          reach[row * level.cols + level.cols - 1] &&
          after[row * level.cols + level.cols - 1] & E,
      )
    ) {
      // The lamps come on.
      play("power-up");
      play("win", { at: 0.2 });
    }
  };

  // Everything grows with the screen: as big as fits, both in width and in height.
  const { vw, vh } = useWindowSize();
  // Cable tiles: the board is `cols` tiles plus the windmill and the lamps (0.85 tile each) wide.
  // (Below the board there is the tip button, so a little less height than the shelf gets.)
  const size = Math.floor(
    Math.max(
      40,
      Math.min(150, (vw - 76) / (level.cols + 1.7), (vh - 396) / level.rows),
    ),
  );
  const end = Math.round(size * 0.85);
  // Shelf: three things next to each other, up to three rows, with the plan above it.
  const thing = Math.floor(
    Math.max(84, Math.min(190, (vw - 100) / 3, (vh - 300) / 4.2)),
  );
  const roomWidth = assembling
    ? thing * 3 + 76
    : size * level.cols + end * 2 + 52;
  const say = assembling
    ? built
      ? w.built
      : wrong
        ? elsewhere
          ? w.elsewhere
          : open
            ? w.wrongOpen
            : w.wrong
        : found.length
          ? w.right
          : open
            ? w.pickOpen
            : w.pick
    : solved
      ? w.solved
      : tipTile !== null
        ? w.tipSay
        : level.lamps.length > 1
          ? w.testMany
          : w.test;

  return (
    <div className="ws">
      <div
        className="ws__room"
        style={{
          width: roomWidth,
          fontSize: Math.round(
            Math.max(16, Math.min(24, (assembling ? thing : size) * 0.2)),
          ),
        }}
      >
        <header className="ws__head">
          <h2>{w.title}</h2>
          <button
            className="icon-btn"
            onClick={solved ? onDone : onClose}
            aria-label={w.later}
          >
            ✕
          </button>
        </header>
        <p
          className={wrong && assembling ? "ws__say ws__say--wrong" : "ws__say"}
          key={say}
        >
          {say}
        </p>

        {assembling ? (
          <>
            <div
              className="ws__plan"
              style={{ ["--slot" as string]: `${Math.round(thing * 0.86)}px` }}
            >
              {PARTS.map((own, k) => {
                // What the place shows: its own part when young; when older only what was put there.
                const part = filled[k] ?? (open ? null : own);
                return (
                  <div
                    key={own}
                    ref={(el) => {
                      slots.current[k] = el;
                    }}
                    className={[
                      "ws__slot",
                      filled[k] && "ws__slot--full",
                      hover === k && "ws__slot--over",
                      chosen !== null && !filled[k] && "ws__slot--ready",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                    onClick={() => tapSlot(k)}
                  >
                    {part && (
                      <>
                        <Art id={part} />
                        <span>{w.slots[part]}</span>
                        {/* What the part does, in a few words (not every child knows what a dynamo is). */}
                        <small>{w.slotHints[part]}</small>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
            {built ? (
              <button
                className="btn btn--big btn--green btn--pulse ws__take"
                onClick={() => {
                  play("tap");
                  setTesting(true);
                }}
              >
                <Art id="wind" />
                {w.toTest}
              </button>
            ) : (
              <div className="ws__shelf">
                {shelf
                  .filter((art) => !found.includes(art as PartArt))
                  .map((art) => (
                    <button
                      key={art}
                      className={[
                        "ws__thing",
                        wrong === art && "ws__thing--wrong",
                        drag?.item === art && drag.moved && "ws__thing--lifted",
                        chosen === art && "ws__thing--chosen",
                      ]
                        .filter(Boolean)
                        .join(" ")}
                      onPointerDown={grab(art)}
                      style={{ touchAction: "none" }}
                    >
                      <Art id={art} />
                    </button>
                  ))}
              </div>
            )}
          </>
        ) : (
          <div
            className="ws__board"
            style={{
              ["--end" as string]: `${Math.round(end * 0.88)}px`,
              gridTemplateColumns: `${end}px repeat(${level.cols}, ${size}px) ${end}px`,
              gridTemplateRows: `repeat(${level.rows}, ${size}px)`,
            }}
          >
            <div
              className="ws__end"
              style={{ gridColumn: 1, gridRow: level.source + 1 }}
            >
              <Art id="wind" />
            </div>
            {tiles.map((_, i) => (
              <button
                key={i}
                className={[
                  "ws__tile",
                  live[i] && "ws__tile--live",
                  tipTile === i && "ws__tile--tip",
                ]
                  .filter(Boolean)
                  .join(" ")}
                style={{
                  gridColumn: (i % level.cols) + 2,
                  gridRow: Math.floor(i / level.cols) + 1,
                }}
                onClick={() => turn(i)}
                aria-label={w.turn}
              >
                <svg
                  viewBox="0 0 100 100"
                  style={{ transform: `rotate(${turns[i] * 90}deg)` }}
                >
                  {SIDES.filter((side) => laid[i] & side.bit).map((side) => (
                    <line
                      key={side.bit}
                      x1="50"
                      y1="50"
                      x2={50 + side.dc * 50}
                      y2={50 + side.dr * 50}
                    />
                  ))}
                  <circle cx="50" cy="50" r="13" />
                </svg>
              </button>
            ))}
            {level.lamps.map((row, k) => (
              <div
                key={row}
                className={
                  lit[k] ? "ws__end ws__end--lit" : "ws__end ws__end--dark"
                }
                style={{ gridColumn: level.cols + 2, gridRow: row + 1 }}
              >
                <Art id="lamp" />
              </div>
            ))}
          </div>
        )}

        {/* For who is stuck with the cables; after twenty turns the button asks for attention. */}
        {!assembling && !solved && (
          <button
            className={
              turnsMade - tipFrom >= 20
                ? "btn btn--ghost btn--pulse"
                : "btn btn--ghost"
            }
            onClick={askTip}
          >
            <IconBulb size={22} /> {w.tip}
          </button>
        )}

        {debug && !solved && (
          <button
            className="btn btn--ghost"
            onClick={() => {
              setFilled([...PARTS]);
              setTesting(true);
              setTurns(answer);
            }}
          >
            Debug: los op
          </button>
        )}

        {solved && (
          <button
            className="btn btn--big btn--green btn--pulse ws__take"
            onClick={onDone}
          >
            <Art id="kit" />
            {w.take}
          </button>
        )}
      </div>
      {drag?.moved && (
        <div
          className="ws__thing ws__ghost"
          style={{ left: drag.x, top: drag.y, width: Math.round(thing * 0.8) }}
        >
          <Art id={drag.item} />
        </div>
      )}
    </div>
  );
}
