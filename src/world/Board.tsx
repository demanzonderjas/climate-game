import './Board.css';
import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import { keepsHalfway } from '../state/halfway';
import { fmt, useT } from '../i18n';
import { isles as NL } from '../i18n/nl-isles';
import { play } from '../lib/sound';
import type { BoardSpec, StakeSpec } from './ice';

// The measuring board in IJseiland's research camp: a puzzle about what you read on the glacier.
//
// Every stake gave a note with two readings on it: how many stripes stuck out last year, and how many now.
// The board has a box for each amount the ice went down: 1 stripe, 2 stripes, and so on. Every note shows its
// pole standing in the ice now, with last year's ice as a see-through layer over it, its top a dashed line.
// Count the stripes between that line and the ice of now, and drag the note to the box that shows the same
// (or tap a note and then a box). After a wrong box, and once a note hangs, those stripes light up. At the end
// you see that the edge of the glacier melts fastest.

type Props = { spec: BoardSpec; onDone: (posted: boolean) => void; debug?: boolean };

type Drag = { note: number; x: number; y: number; sx: number; sy: number; moved: boolean; over: number | null };

const meltOf = (k: StakeSpec) => k.now - k.before;

/** The notes that hang already, kept when the screen is closed halfway (emptied once all of them hang). */
let kept: number[] | null = null;
keepsHalfway(() => {
  kept = null;
});

/**
 * A striped pole standing in the glacier, `stripes` of it above the ice now. Over the ice lies a see-through
 * layer `melt` stripes high: the ice that was still there last year, its top a dashed line. The stripes beside
 * that layer came out of the ice this year: counting them says how far the ice went down. With `glow` they are
 * lit; with `tags` the dashed line and the ice say "last year" and "now".
 */
function Pole({ stripes, melt, glow, tags }: { stripes: number; melt: number; glow?: boolean; tags?: { before: string; now: string } }) {
  return (
    <span className="mb__pole" style={{ '--n': stripes, '--m': melt } as CSSProperties}>
      <span className="mb__was">{tags && <small>{tags.before}</small>}</span>
      <span className="mb__stick">
        {Array.from({ length: stripes + 1 }, (_, k) => {
          const up = stripes - 1 - k;
          const freed = up >= 0 && up < melt;
          return <i key={k} className={[up % 2 === 0 && 'is-red', freed && glow && 'is-lit'].filter(Boolean).join(' ')} />;
        })}
      </span>
      <span className="mb__line" />
      <span className="mb__ice">{tags && <small>{tags.now}</small>}</span>
    </span>
  );
}

export function Board({ spec, onDone, debug }: Props) {
  const t = useT();
  const b = (t.isles.ijs.ice ?? NL.ijs.ice!).board;
  const stakes = spec.stakes;
  /** The boxes: one per amount the ice went down, from little to much. */
  const boxes = useMemo(() => stakes.map(meltOf).sort((x, y) => x - y), [stakes]);
  /** The notes in the tray, shuffled. */
  const order = useMemo(() => {
    const a = stakes.map((_, i) => i);
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }, [stakes]);
  /** Which note hangs in each box (a stake's index), or -1. */
  const [hung, setHung] = useState<number[]>(() => {
    if (spec.posted) return boxes.map((m) => stakes.findIndex((k) => meltOf(k) === m));
    // Picked up where it was left, if what was kept still fits these stakes.
    if (kept && kept.length === boxes.length && kept.every((h, i) => h < 0 || (h < stakes.length && meltOf(stakes[h]) === boxes[i]))) return [...kept];
    return boxes.map(() => -1);
  });
  /** Notes that went to a wrong box: their melted stripes light up in the tray, to count. */
  const [missed, setMissed] = useState<number[]>([]);
  const [say, setSay] = useState(spec.posted ? b.again : b.drag);
  const [bad, setBad] = useState(false);
  const [chosen, setChosen] = useState<number | null>(null);
  const [shake, setShake] = useState<number | null>(null);
  const [drag, setDragState] = useState<Drag | null>(null);
  const dragRef = useRef<Drag | null>(null);
  const setDrag = (d: Drag | null) => {
    dragRef.current = d;
    setDragState(d);
  };
  const cols = useRef<(HTMLDivElement | null)[]>([]);
  const done = hung.every((h) => h >= 0);
  const fresh = !spec.posted;
  /** The first note still in the tray: the screen guide points at it and shows it going to the board (not to its box). */
  const firstLeft = drag || chosen !== null ? -1 : (order.find((i) => !hung.includes(i)) ?? -1);

  const hang = (note: number, box: number) => {
    if (hung.includes(note) || hung[box] >= 0) return;
    if (meltOf(stakes[note]) !== boxes[box]) {
      play('bad');
      setShake(box);
      setBad(true);
      setSay(b.wrong);
      setMissed((m) => (m.includes(note) ? m : [...m, note]));
      return;
    }
    // The paper note goes up on the board.
    play('page');
    play('good', { at: 0.15 });
    setChosen(null);
    setBad(false);
    const next = hung.map((h, i) => (i === box ? note : h));
    setHung(next);
    kept = next.every((h) => h >= 0) ? null : next;
    if (next.every((h) => h >= 0)) {
      play('win', { at: 0.3 });
      setSay(b.done.join(' '));
    } else setSay(b.drag);
  };
  useEffect(() => {
    if (shake === null) return;
    const id = window.setTimeout(() => setShake(null), 450);
    return () => window.clearTimeout(id);
  }, [shake]);

  const boxAt = (x: number, y: number): number | null => {
    const i = cols.current.findIndex((el) => {
      const r = el?.getBoundingClientRect();
      return !!r && x > r.left && x < r.right && y > r.top - 20 && y < r.bottom + 20;
    });
    return i >= 0 ? i : null;
  };
  const grab = (note: number) => (e: ReactPointerEvent) => {
    if (hung.includes(note)) return;
    setDrag({ note, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false, over: null });
  };
  useEffect(() => {
    if (!drag) return;
    const move = (ev: PointerEvent) => {
      const d = dragRef.current;
      if (d) setDrag({ ...d, x: ev.clientX, y: ev.clientY, moved: d.moved || Math.hypot(ev.clientX - d.sx, ev.clientY - d.sy) > 8, over: boxAt(ev.clientX, ev.clientY) });
    };
    const up = (ev: PointerEvent) => {
      const d = dragRef.current;
      setDrag(null);
      if (!d) return;
      const moved = d.moved || Math.hypot(ev.clientX - d.sx, ev.clientY - d.sy) > 8;
      if (!moved) {
        // A tap picks the note up; tap a box to hang it there.
        setChosen((c) => (c === d.note ? null : d.note));
        play('tap');
        return;
      }
      const box = boxAt(ev.clientX, ev.clientY);
      if (box !== null) hang(d.note, box);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drag !== null, hung]);

  /** A note: the stake's name, and its two readings side by side. With `glow` (hung up, or after a miss) what melted lights up. */
  const Note = ({ i, glow }: { i: number; glow?: boolean }) => {
    const k = stakes[i];
    return (
      <>
        <span className="mb__name">{fmt(b.stake, { n: k.n })}</span>
        <Pole stripes={k.now} melt={meltOf(k)} glow={glow} tags={{ before: b.before, now: b.now }} />
      </>
    );
  };

  return (
    <div className="sci sci--camp">
      <header className="cp__head">
        <h2>{b.title}</h2>
        <button className="icon-btn" onClick={() => onDone(done)} aria-label={b.back}>
          ✕
        </button>
      </header>

      <p className={bad ? 'cp__say is-bad' : 'cp__say'} key={say}>
        {say}
      </p>

      <div className="mb__board" data-to={firstLeft >= 0 ? '' : undefined}>
        {boxes.map((m, i) => (
          <div
            key={i}
            ref={(el) => {
              cols.current[i] = el;
            }}
            className={['mb__col', drag?.over === i && 'is-over', shake === i && 'is-shake', chosen !== null && hung[i] < 0 && 'is-open'].filter(Boolean).join(' ')}
            onClick={() => chosen !== null && hang(chosen, i)}
          >
            {/* How much went down: a pole with that many stripes come out of the ice, like on the notes. */}
            <span className="mb__head">
              <Pole stripes={m + 1} melt={m} glow />
            </span>
            <span className="mb__label">{fmt(b.melted, { n: m })}</span>
            {hung[i] >= 0 ? (
              <div className={fresh ? 'mb__note is-hung is-new' : 'mb__note is-hung'}>
                <Note i={hung[i]} glow />
              </div>
            ) : (
              <span className="mb__slot" />
            )}
          </div>
        ))}
      </div>

      {!done && (
        <div className="mb__tray">
          {order.map((i) =>
            hung.includes(i) ? (
              <span key={i} className="mb__note is-gone" />
            ) : (
              <button
                key={i}
                className={['mb__note', drag?.note === i && drag.moved && 'is-lifted', chosen === i && 'is-chosen'].filter(Boolean).join(' ')}
                onPointerDown={grab(i)}
                style={{ touchAction: 'none' }}
                data-use={i === firstLeft ? 'note' : undefined}
              >
                <Note i={i} glow={missed.includes(i)} />
              </button>
            ),
          )}
        </div>
      )}
      {done && (
        <button className="btn btn--big btn--green btn--pulse sci__go" onClick={() => onDone(true)}>
          {b.back}
        </button>
      )}
      {debug && !done && (
        <button
          className="btn btn--ghost cp__debug"
          onClick={() => {
            kept = null;
            setHung(boxes.map((m) => stakes.findIndex((k) => meltOf(k) === m)));
          }}
        >
          Debug: hang all
        </button>
      )}

      {drag && drag.moved && (
        <div className="mb__note mb__ghost" style={{ left: drag.x, top: drag.y }}>
          <Note i={drag.note} glow={missed.includes(drag.note)} />
        </div>
      )}
    </div>
  );
}
