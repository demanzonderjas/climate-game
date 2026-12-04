import { useMemo, useRef, useState } from 'react';
import { Art } from '../../components/Art';
import { fmt, useT } from '../../i18n';
import { isles as NL } from '../../i18n/nl-isles';
import { play } from '../../lib/sound';
import { useDrag } from '../sciDrag';
import type { SpongeFlowersSpec } from './sponge';
import { clash, FLOWER_LEVELS, FLOWERS, makePuzzle, type FlowerGrid } from './spongeSudoku';

// The flower sudoku: before the plant crate is filled for a place, you set out its plants on the potting
// table. Drag a flower from the row of flowers onto an empty spot (or tap the flower, then the spot). It only
// goes in when it fits: every flower once in each row and each column (and, in the bigger grids, once in each
// block of four). A flower that does not fit hops back, and the one that is in its way shakes. After two
// misses on the same spot the flower that belongs there bobs. When the grid is full the crate is full.

type Props = { spec: SpongeFlowersSpec; onDone: (ok: boolean) => void; debug?: boolean };

export function SpongeFlowers({ spec, onDone, debug }: Props) {
  const t = useT();
  const s = (t.isles.water.water ?? NL.water.water!).parts.sponge.flowers;
  const level = FLOWER_LEVELS[spec.level] ?? FLOWER_LEVELS[0];
  const puzzle = useMemo(() => makePuzzle(level), [level]);
  const { n } = level;
  const kinds = FLOWERS.slice(0, n);
  const [grid, setGrid] = useState<FlowerGrid>(puzzle.start);
  const [say, setSay] = useState(s.intro[spec.level] ?? s.intro[0]);
  const [bad, setBad] = useState(false);
  /** The flower in the way (it shakes), the spot you tried twice (its flower bobs in the row), and the newest one. */
  const [shake, setShake] = useState<{ at: number; k: number } | null>(null);
  const [help, setHelp] = useState<number | null>(null);
  const [fresh, setFresh] = useState<number | null>(null);
  const misses = useRef<{ at: number; n: number }>({ at: -1, n: 0 });
  const board = useRef<HTMLDivElement>(null);
  const full = grid.every((v) => v !== null);
  const name = (v: number) => s.names[FLOWERS[v] as keyof typeof s.names];

  const put = (i: number, v: number) => {
    if (full || grid[i] !== null) return;
    if (puzzle.answer[i] === v) {
      const next = [...grid];
      next[i] = v;
      setGrid(next);
      setFresh(i);
      setShake(null);
      setBad(false);
      setHelp(null);
      misses.current = { at: -1, n: 0 };
      if (next.every((x) => x !== null)) {
        play('win');
        return setSay(fmt(s.full, { n: n * n }));
      }
      play('rustle');
      return setSay(s.good[next.filter((x, k) => x !== null && puzzle.start[k] === null).length % s.good.length]);
    }
    play('bad');
    setBad(true);
    misses.current = misses.current.at === i ? { at: i, n: misses.current.n + 1 } : { at: i, n: 1 };
    const why = clash(level, grid, i, v);
    if (why) {
      setShake({ at: why.at, k: Date.now() });
      setSay(fmt(s[why.line], { flower: name(v) }));
    } else setSay(level.blocks ? s.notHereBlock : s.notHere);
    if (misses.current.n >= 2) setHelp(i);
  };

  /** The spot under a point of the screen, if any. */
  const spotAt = (x: number, y: number): number | null => {
    const box = board.current?.getBoundingClientRect();
    if (!box) return null;
    const c = Math.floor(((x - box.left) / box.width) * n);
    const r = Math.floor(((y - box.top) / box.height) * n);
    return c >= 0 && c < n && r >= 0 && r < n ? r * n + c : null;
  };
  const { drag, grab, chosen, setChosen } = useDrag<number>((v, x, y) => {
    const i = spotAt(x, y);
    if (i === null) {
      setBad(false);
      return setSay(s.miss);
    }
    put(i, v);
  });
  const tap = (i: number) => {
    if (grid[i] !== null) return;
    if (chosen === null) {
      setBad(false);
      return setSay(s.pick);
    }
    put(i, chosen);
  };

  return (
    <div className={`sci sci--town wsponge-flowers${full ? ' is-done' : ''}`} style={{ ['--n' as string]: n }}>
      <header className="cp__head">
        <h2>{s.title}</h2>
        <button className="icon-btn" onClick={() => onDone(full)} aria-label={s.back}>
          ✕
        </button>
      </header>

      <p className={bad ? 'cp__say is-bad' : 'cp__say'} key={say}>
        {say}
      </p>

      <div className="wsponge-flowers__main">
        <div className="wsponge-flowers__table">
          <div className={level.blocks ? 'wsponge-flowers__board has-blocks' : 'wsponge-flowers__board'} ref={board}>
            {grid.map((v, i) => {
              const given = puzzle.start[i] !== null;
              const cls = [
                'wsponge-flowers__spot',
                given ? 'is-given' : v !== null ? 'is-set' : 'is-open',
                shake?.at === i && 'is-shake',
                fresh === i && 'is-fresh',
                help === i && 'is-help',
                chosen !== null && v === null && 'is-target',
              ];
              return (
                <button key={shake?.at === i ? `${i}-${shake.k}` : i} className={cls.filter(Boolean).join(' ')} onClick={() => tap(i)} aria-label={v === null ? s.empty : name(v)}>
                  {v !== null && <Art id={FLOWERS[v]} />}
                </button>
              );
            })}
          </div>
        </div>

        <div className="wsponge-flowers__tray">
          {!full &&
            kinds.map((id, v) => (
              <button
                key={id}
                className={['wsponge-flowers__src', drag?.item === v && 'is-lifted', chosen === v && 'is-chosen', help !== null && puzzle.answer[help] === v && 'is-help'].filter(Boolean).join(' ')}
                onPointerDown={grab(v)}
                aria-label={name(v)}
              >
                <Art id={id} />
                <span>{name(v)}</span>
              </button>
            ))}
          {full && (
            <>
              <Art id="plantenkrat" className="wsponge-flowers__crate" />
              <button className="btn btn--big btn--green btn--pulse" onClick={() => onDone(true)}>
                {s.done}
              </button>
            </>
          )}
        </div>
      </div>
      {drag && <Art id={FLOWERS[drag.item]} className="sci__ghost wsponge-flowers__ghost" style={{ left: drag.x, top: drag.y }} />}

      {debug && !full && (
        <button
          className="btn btn--ghost cp__debug"
          onClick={() => {
            setGrid(puzzle.answer);
            setSay(fmt(s.full, { n: n * n }));
          }}
        >
          Debug: {spec.level + 1}
        </button>
      )}
    </div>
  );
}
