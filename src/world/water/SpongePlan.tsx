import { useEffect, useMemo, useRef, useState } from 'react';
import { Art } from '../../components/Art';
import { fmt, useT } from '../../i18n';
import { isles as NL } from '../../i18n/nl-isles';
import { play } from '../../lib/sound';
import { useDrag } from '../sciDrag';
import type { SpongePlanSpec } from './sponge';
import { SPONGE_PLANTS } from './spongeMap';
import { cellKey, doorCell, gateCell, isTree, PLAN_LEVELS, planCells, planState, planWalk, shedCell, type Cell } from './spongeGarden';

// The garden planner: a garden seen from above, paved from the house to the street. Drag plants from the crate
// onto the tiles (or tap a tile): every tile you swap for plants lets more rain into the ground, and the rain
// meter fills. The rule to keep: you must still be able to walk on tiles from the gate to the door and to the
// shed. Break the path and the door or the shed shakes: put a tile back (drag one from the stack, or tap the
// bed). After the second time the tiles of one good plan blink. When the meter is full and the path is whole
// you make it rain: the beds drink, and you walk to the shed and the door with dry feet.
//
// Three gardens (spongeGarden.ts), each a little harder; in the last one every tile counts.

type Props = { spec: SpongePlanSpec; onDone: (ok: boolean) => void; debug?: boolean };

/** What you drag: plants out of the crate, or a tile off the stack. */
type Item = 'plant' | 'tile';
/** In cells: how high the wall of the house is, how deep the street, and how wide the shed. */
const WALL = 1.2;
const STREET = 0.9;
const SHED = 1.15;
const plantOf = ([c, r]: Cell) => SPONGE_PLANTS[(c * 3 + r * 5) % SPONGE_PLANTS.length];
const fromKey = (key: string): Cell => key.split(',').map(Number) as Cell;

export function SpongePlan({ spec, onDone, debug }: Props) {
  const t = useT();
  const s = (t.isles.water.water ?? NL.water.water!).parts.sponge.plan;
  const level = PLAN_LEVELS[spec.level] ?? PLAN_LEVELS[0];
  const cells = useMemo(() => planCells(level), [level]);
  /** The cells that are planted (their keys). */
  const [green, setGreen] = useState<string[]>([]);
  /** Which plants grow in a bed that got them by a move (else the bed's own kind). */
  const [look, setLook] = useState<Record<string, string>>({});
  const [step, setStep] = useState<'plan' | 'rain' | 'done'>('plan');
  const [say, setSay] = useState(s.intro[spec.level] ?? s.intro[0]);
  const [bad, setBad] = useState(false);
  const [help, setHelp] = useState(false);
  const [shake, setShake] = useState<'door' | 'shed' | null>(null);
  /** Where you stand on your walk through the rain (null: in the street, at the gate). */
  const [at, setAt] = useState<Cell | null>(null);
  const misses = useRef(0);
  const timer = useRef(0);
  const plot = useRef<HTMLDivElement>(null);
  /** Your own picture; just after the game starts it may still be loading, so ask again until it is there. */
  const [kid, setKid] = useState(spec.kid);
  useEffect(() => {
    if (kid.length > 200) return;
    const id = window.setInterval(() => {
      const now = spec.kid();
      if (now.length > 200) setKid(now);
    }, 300);
    return () => window.clearInterval(id);
  }, [kid, spec]);
  useEffect(() => () => window.clearInterval(timer.current), []);
  useEffect(() => {
    if (shake === null) return;
    const id = window.setTimeout(() => setShake(null), 450);
    return () => window.clearTimeout(id);
  }, [shake]);

  const now = planState(level, new Set(green));
  const ready = now.door && now.shed && now.full;

  /** Lay the garden out as `next` (the planted cells), and say what that does to the path and the meter. */
  const commit = (next: string[], sound: 'rustle' | 'tok') => {
    const after = planState(level, new Set(next));
    setGreen(next);
    play(sound);
    if (!after.door || !after.shed) {
      // The path is broken. It counts as a miss when this change broke it.
      if ((now.door && !after.door) || (now.shed && !after.shed)) {
        play('bad');
        misses.current += 1;
        if (misses.current >= 2) setHelp(true);
        setShake(!after.door ? 'door' : 'shed');
      }
      setBad(true);
      const cut = !after.door ? s.cutDoor : s.cutShed;
      return setSay(misses.current >= 2 ? `${cut} ${s.help}` : cut);
    }
    setBad(false);
    if (after.full) {
      if (!ready) play('good');
      return setSay(s.full);
    }
    setSay(fmt(s.more, { n: level.need - after.plants }));
  };

  const put = (cell: Cell, to: Item) => {
    if (step !== 'plan') return;
    if (isTree(level, cell)) {
      setBad(false);
      return setSay(s.tree);
    }
    const key = cellKey(cell);
    if ((to === 'plant') === green.includes(key)) return;
    commit(to === 'plant' ? [...green, key] : green.filter((k) => k !== key), to === 'plant' ? 'rustle' : 'tok');
  };

  /**
   * Something dragged out of its own square in the garden. Plants onto a tile: the plants and the tile swap
   * places. A tile onto a bed: the same swap. Plants dropped outside the garden: a tile goes back in their place.
   */
  const shift = (from: string, x: number, y: number) => {
    if (step !== 'plan') return;
    const to = cellAt(x, y);
    const fromBed = green.includes(from);
    if (!to) {
      if (fromBed) return commit(green.filter((k) => k !== from), 'tok');
      setBad(false);
      return setSay(s.miss);
    }
    if (isTree(level, to)) {
      setBad(false);
      return setSay(s.tree);
    }
    const key = cellKey(to);
    if (key === from || green.includes(key) === fromBed) return;
    const [bed, tile] = fromBed ? [from, key] : [key, from];
    // The plants keep their own kind when they move.
    setLook((l) => ({ ...l, [tile]: l[bed] ?? plantOf(fromKey(bed)) }));
    commit([...green.filter((k) => k !== bed), tile], 'rustle');
  };

  /** The cell under a point of the screen, if any. */
  const cellAt = (x: number, y: number): Cell | null => {
    const box = plot.current?.getBoundingClientRect();
    if (!box) return null;
    const c = Math.floor(((x - box.left) / box.width) * level.cols);
    const r = Math.floor(((y - box.top) / box.height) * level.rows);
    return c >= 0 && c < level.cols && r >= 0 && r < level.rows ? [c, r] : null;
  };
  const { drag, grab, chosen, setChosen } = useDrag<Item>((item, x, y) => {
    const cell = cellAt(x, y);
    if (cell) return put(cell, item);
    setBad(false);
    setSay(s.miss);
  });
  // Dragging out of the garden's own squares. A tap there is not a pick-up: the cell's own click handles it.
  const { drag: moving, grab: lift } = useDrag<string>(shift, { tap: false });
  const lookOf = (key: string) => look[key] ?? plantOf(fromKey(key));
  /** A tap on a cell: with something picked up it goes there; without, a tile becomes a bed and a bed a tile again. */
  const tap = (cell: Cell) => put(cell, chosen ?? (green.includes(cellKey(cell)) ? 'tile' : 'plant'));

  const rain = () => {
    if (!ready || step !== 'plan') return;
    setChosen(null);
    setHelp(false);
    setBad(false);
    setStep('rain');
    play('pour', { dur: 2.2, vol: 0.6 });
    const set = new Set(green);
    const walk = [...(planWalk(level, set, gateCell(level), shedCell(level)) ?? []), ...(planWalk(level, set, shedCell(level), doorCell(level)) ?? []).slice(1)];
    // First the rain, then your walk over the tiles: to the shed, then to the door.
    let i = -3;
    window.clearInterval(timer.current);
    timer.current = window.setInterval(() => {
      i += 1;
      if (i < 0) return;
      if (i >= walk.length) {
        window.clearInterval(timer.current);
        play('win');
        setSay(s.rained);
        return setStep('done');
      }
      play('step-stone');
      setAt(walk[i]);
    }, 400);
  };

  const off = level.shed.side === 'left' ? SHED : 0;
  const pos = (c: number, r: number) => ({ left: `calc(var(--cell) * ${off + c})`, top: `calc(var(--cell) * ${WALL + r})` });
  const shed = shedCell(level);
  const stand: [number, number] = at ?? [level.gate, level.rows - 0.25];

  return (
    <div className={`sci sci--town wsponge-plan is-${step}`} style={{ ['--cols' as string]: level.cols, ['--rows' as string]: level.rows }}>
      <header className="cp__head">
        <h2>{s.title}</h2>
        <button className="icon-btn" onClick={() => onDone(step === 'done')} aria-label={s.back}>
          ✕
        </button>
      </header>

      <p className={bad ? 'cp__say is-bad' : 'cp__say'} key={say}>
        {say}
      </p>

      {/* The rain meter: one drop for every bed the garden needs. */}
      <div className={now.full ? 'wsponge-plan__meter is-full' : 'wsponge-plan__meter'} aria-label={s.meter}>
        <Art id="wx-rain" />
        <div className="wsponge-plan__drops">
          {Array.from({ length: level.need }, (_, i) => (
            <i key={i} className={i < now.plants ? 'is-on' : undefined} />
          ))}
        </div>
      </div>

      <div className="wsponge-plan__main">
        <div className="wsponge-plan__board" style={{ width: `calc(var(--cell) * ${level.cols + SHED})`, height: `calc(var(--cell) * ${WALL + level.rows + STREET})` }}>
          {/* The house wall with its door, the street with the gate, and the shed beside the garden. */}
          <div className="wsponge-plan__wall" style={{ left: `calc(var(--cell) * ${off})`, width: `calc(var(--cell) * ${level.cols})`, height: `calc(var(--cell) * ${WALL})` }} />
          <div className="wsponge-plan__street" style={{ top: `calc(var(--cell) * ${WALL + level.rows})`, height: `calc(var(--cell) * ${STREET})` }} />
          <div
            className={['wsponge-plan__door', shake === 'door' && 'is-shake', !now.door && 'is-cut'].filter(Boolean).join(' ')}
            style={{ left: `calc(var(--cell) * ${off + level.door})`, height: `calc(var(--cell) * ${WALL})` }}
            aria-label={s.door}
          >
            <Art id="tuindeur" />
          </div>
          <div
            className={['wsponge-plan__shed', shake === 'shed' && 'is-shake', !now.shed && 'is-cut'].filter(Boolean).join(' ')}
            style={{ left: level.shed.side === 'left' ? 0 : `calc(var(--cell) * ${level.cols - 0.04})`, top: `calc(var(--cell) * ${WALL + level.shed.row - 0.12})` }}
            aria-label={s.shed}
          >
            <Art id="tuinschuurtje" />
          </div>
          <div className="wsponge-plan__gate" style={{ left: `calc(var(--cell) * ${off + level.gate})`, top: `calc(var(--cell) * ${WALL + level.rows - 0.08})` }} aria-label={s.gate}>
            <Art id="tuinhek" />
          </div>

          <div className="wsponge-plan__plot" ref={plot} style={{ ...pos(0, 0), width: `calc(var(--cell) * ${level.cols})`, height: `calc(var(--cell) * ${level.rows})` }}>
            {level.trees.map(([c, r]) => (
              <button key={`tree${c},${r}`} className="wsponge-plan__cell is-tree" style={{ left: `calc(var(--cell) * ${c})`, top: `calc(var(--cell) * ${r})` }} onClick={() => tap([c, r])} aria-label={s.tree}>
                <Art id="tree" />
              </button>
            ))}
            {cells.map((cell) => {
              const [c, r] = cell;
              const key = cellKey(cell);
              const planted = green.includes(key);
              const keep = help && level.keep.some((k) => cellKey(k) === key);
              return (
                <button
                  key={key}
                  className={['wsponge-plan__cell', planted ? 'is-bed' : 'is-tile', keep && 'is-hint', moving?.moved && moving.item === key && 'is-lifted', (c === shed[0] && r === shed[1]) || (c === level.door && r === 0) || (c === level.gate && r === level.rows - 1) ? 'is-end' : ''].filter(Boolean).join(' ')}
                  style={{ left: `calc(var(--cell) * ${c})`, top: `calc(var(--cell) * ${r})`, ['--n' as string]: (c * 7 + r * 3) % 5 }}
                  onClick={() => tap(cell)}
                  onPointerDown={step === 'plan' ? lift(key) : undefined}
                  aria-label={planted ? s.plants : s.tile}
                >
                  {planted ? <Art id={lookOf(key)} className="wsponge-plan__plant" /> : <Art id="tuintegel" className="wsponge-plan__tile" />}
                </button>
              );
            })}
          </div>

          {/* You, on your way over the tiles. */}
          <img
            className={at ? 'wsponge-plan__kid is-walking' : 'wsponge-plan__kid'}
            src={kid}
            alt=""
            draggable={false}
            style={{ left: `calc(var(--cell) * ${off + stand[0] + 0.5})`, top: `calc(var(--cell) * ${WALL + stand[1] + 0.8})` }}
          />
          {step === 'rain' && <i className="wsponge-plan__rain" />}
        </div>

        {/* What you drag into the garden: plants from the crate, and a tile back from the stack. */}
        <div className="wsponge-plan__tray">
          {step === 'plan' && (
            <>
              <button
                className={['wsponge-plan__src', drag?.item === 'plant' && 'is-lifted', chosen === 'plant' && 'is-chosen', green.length === 0 && !drag && 'is-beckon'].filter(Boolean).join(' ')}
                onPointerDown={grab('plant')}
                aria-label={s.plants}
                // Which tiles to swap is the child's own plan: only the crate is marked, not a place.
                data-use={now.door && now.shed && !now.full ? 'plant' : undefined}
                data-use-art="g-daisy"
              >
                <Art id="plantenkrat" />
                <span>{s.plants}</span>
              </button>
              <button className={['wsponge-plan__src', drag?.item === 'tile' && 'is-lifted', chosen === 'tile' && 'is-chosen'].filter(Boolean).join(' ')} onPointerDown={grab('tile')} aria-label={s.tile} data-use={!now.door || !now.shed ? 'tile' : undefined} data-use-art="tuintegel">
                <Art id="tegelstapel" />
                <span>{s.tile}</span>
              </button>
            </>
          )}
          {step === 'plan' && ready && (
            <button className="btn btn--big btn--green btn--pulse wsponge-plan__go" onClick={rain} data-use="rain">
              {s.rain}
            </button>
          )}
          {step === 'done' && (
            <button className="btn btn--big btn--green btn--pulse wsponge-plan__go" onClick={() => onDone(true)}>
              {s.done}
            </button>
          )}
        </div>
      </div>
      {drag && <Art id={drag.item === 'plant' ? 'g-daisy' : 'tuintegel'} className="sci__ghost wsponge-plan__ghost" style={{ left: drag.x, top: drag.y }} />}
      {moving?.moved && (
        <Art id={green.includes(moving.item) ? lookOf(moving.item) : 'tuintegel'} className="sci__ghost wsponge-plan__ghost" style={{ left: moving.x, top: moving.y }} />
      )}

      {debug && step === 'plan' && (
        <button
          className="btn btn--ghost cp__debug"
          onClick={() => {
            setGreen(cells.map(cellKey).filter((key) => !level.keep.some((k) => cellKey(k) === key)));
            setBad(false);
            setSay(s.full);
          }}
        >
          Debug: plan {spec.level + 1}
        </button>
      )}
    </div>
  );
}
