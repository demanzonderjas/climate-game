import { useEffect, useRef, useState } from 'react';
import { Art, artUrl } from '../../components/Art';
import { fmt } from '../../i18n';
import { play } from '../../lib/sound';
import { over, useDrag } from '../sciDrag';
import type { NurseryResult, NurserySpec, WarmText } from './warm';
import './warm.css';

// The coral nursery (job 7, kweek): two tables under water in the shallows, three places on each. One visit, the
// weeks going by in fast motion while you watch:
//   hang   drag each piece of broken coral from your bag to a place on the tables (or tap it, then the place).
//   grow   the weeks go by (the week counter runs): the pieces grow, and algae creep over them.
//   brush  the algae take their light and the coral stops growing: rub the brush over them until they are clean.
//          Twice; then the coral grows big without them.
//   heat   a warm spell: the water warms (the thermometer climbs) and the tender pieces turn white.
//   pick   drag the coloured ones into the crate: they can take a warm sea. A white one hops back to rest. What is
//          in the crate lies in it, behind its front walls.
// Closing halfway keeps what was done (hung, brushings, the warm spell): the next visit goes on from there.

/** `order`, after hanging: which piece (index into the spec's pieces) hangs at each place. */
type Props = { spec: NurserySpec; text: WarmText['nursery']; onDone: (ok: boolean, order?: number[], r?: NurseryResult) => void; debug?: boolean };
type Phase = 'hang' | 'grow' | 'brush' | 'heat' | 'pick';

/** Where the places are on a table (percent of its width). */
const SPOTS = [22, 50, 78];
/** Seconds the coral takes to grow a third, and the algae to cover it; and the warm spell. */
const THIRD_SECS = 3.5;
const ALGAE_SECS = 3;
const HEAT_SECS = 4;
/** How many weeks the whole growing takes (the counter). */
const WEEKS = 12;
/** Where the pieces lie in the crate (percent of its width), front-most last. */
const IN_CRATE = [26, 74, 42, 58];

export function WarmNursery({ spec, text, onDone, debug }: Props) {
  /** Which piece hangs at each place (-1: none yet). Later steps get the pieces in the order they hang. */
  const [at, setAt] = useState<number[]>(() => spec.pieces.map((_, i) => (spec.start === 'hang' ? -1 : i)));
  const hung = at.map((p) => p >= 0);
  const [phase, setPhase] = useState<Phase>(spec.start === 'hang' ? 'hang' : spec.start === 'pick' ? 'pick' : 'grow');
  const [brushed, setBrushed] = useState(spec.brushed);
  const [grow, setGrow] = useState(spec.grow);
  const [algae, setAlgae] = useState<number[]>(() => spec.pieces.map(() => 0));
  const [heat, setHeat] = useState(spec.start === 'pick' ? 1 : 0);
  const [crated, setCrated] = useState<number[]>([]);
  const [shake, setShake] = useState<number | null>(null);
  const [say, setSay] = useState(spec.start === 'hang' ? text.hang : spec.start === 'pick' ? text.pick : text.grow);
  const [brushAt, setBrushAt] = useState<{ x: number; y: number } | null>(null);
  const tables = [useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null)];
  const spots = useRef<(HTMLDivElement | null)[]>([]);
  const crateBox = useRef<HTMLDivElement>(null);
  const last = useRef<{ x: number; y: number } | null>(null);
  const toughN = spec.pieces.filter((p) => p.tough).length;
  const done = phase === 'pick' && crated.length >= toughN;
  const size = 0.6 + 0.4 * grow;
  const week = Math.max(1, Math.min(WEEKS, Math.ceil(grow * WEEKS)));
  const result = (): NurseryResult => ({ brushed, spelled: heat >= 1, picked: done });

  // ---- the weeks going by: growing, algae, then the warm spell ----
  useEffect(() => {
    if (phase !== 'grow' && phase !== 'heat') return;
    let raf = 0;
    let prev = performance.now();
    const step = (now: number) => {
      raf = requestAnimationFrame(step);
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      if (phase === 'heat') {
        setHeat((h) => {
          const n = Math.min(1, h + dt / HEAT_SECS);
          if (n >= 1 && h < 1) {
            play('chime');
            window.setTimeout(() => {
              setPhase('pick');
              setSay(text.pick);
            }, 900);
          }
          return n;
        });
        return;
      }
      const cap = (brushed + 1) / 3;
      setGrow((g) => Math.min(cap, g + dt / (THIRD_SECS * 3)));
      if (brushed < 2) {
        setAlgae((a) => {
          const n = a.map((v) => Math.min(1, v + dt / ALGAE_SECS));
          if (n.every((v) => v >= 1) && a.some((v) => v < 1)) {
            play('squish', { vol: 0.5 });
            setPhase('brush');
            setSay(text.brush);
          }
          return n;
        });
      }
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [phase, brushed, text]);
  // Fully grown, with no algae left to come: the warm spell.
  useEffect(() => {
    if (phase === 'grow' && brushed >= 2 && grow >= 1) {
      setPhase('heat');
      setSay(text.heat);
      play('steam', { vol: 0.5 });
    }
  }, [phase, brushed, grow, text.heat]);

  // ---- hanging: which piece of the bag goes to which place ----
  const hang = (piece: number, x: number, y: number) => {
    const k = spots.current.findIndex((el, i) => !hung[i] && over(el, x, y, 24));
    const t = k >= 0 ? k : tables.findIndex((tb) => over(tb.current, x, y, 10));
    if (t < 0) return play('hmm', { vol: 0.5 });
    // On a table but between places: the nearest open place on that table.
    const place = k >= 0 ? k : [0, 1, 2].map((j) => t * 3 + j).find((i) => !hung[i]);
    if (place === undefined) return play('hmm', { vol: 0.5 });
    play('clink');
    play('bubble', { at: 0.1, vol: 0.5 });
    const next = at.map((p, i) => (i === place ? piece : p));
    setAt(next);
    if (next.every((p) => p >= 0)) {
      play('good', { at: 0.2 });
      setSay(text.hung);
      // A moment to see them hang, then the weeks start to go by.
      window.setTimeout(() => {
        setPhase('grow');
        setSay(text.grow);
      }, 1400);
    }
  };
  // ---- picking: a piece to the crate ----
  const toCrate = (i: number, x: number, y: number) => {
    if (!over(crateBox.current, x, y, 30)) return play('hmm', { vol: 0.5 });
    if (!spec.pieces[at[i]]?.tough) {
      play('hmm');
      setShake(i);
      setSay(text.wrongPick);
      window.setTimeout(() => setShake(null), 450);
      return;
    }
    play('clink');
    play('thud', { at: 0.08, vol: 0.4 });
    const next = [...crated, i];
    setCrated(next);
    const all = next.length >= toughN;
    if (all) play('win', { at: 0.2 });
    setSay(all ? text.picked : text.pick);
  };
  const { drag, grab, chosen, setChosen } = useDrag<number>((i, x, y) => (phase === 'hang' ? hang(i, x, y) : toCrate(i, x, y)));

  // ---- brushing: the brush follows the finger, and wipes the algae where it rubs ----
  const brushDown = (e: React.PointerEvent) => {
    if (phase !== 'brush') return;
    e.preventDefault();
    const p0 = { x: e.clientX, y: e.clientY };
    setBrushAt(p0);
    last.current = p0;
    play('sweep', { vol: 0.5 });
    const move = (ev: PointerEvent) => {
      const p = { x: ev.clientX, y: ev.clientY };
      const prev = last.current ?? p;
      const d = Math.hypot(p.x - prev.x, p.y - prev.y);
      last.current = p;
      setBrushAt(p);
      if (d < 2) return;
      const hit = spots.current.findIndex((el) => over(el, p.x, p.y, 0));
      if (hit < 0) return;
      setAlgae((a) => {
        if (a[hit] <= 0) return a;
        const w = spots.current[hit]?.getBoundingClientRect().width ?? 100;
        return a.map((v, i) => (i === hit ? Math.max(0, v - d / (w * 2.2)) : v));
      });
      if (Math.random() < 0.25) play('sweep', { vol: 0.35 });
    };
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      setBrushAt(null);
      last.current = null;
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };
  const clean = algae.every((a) => a <= 0);
  useEffect(() => {
    if (phase !== 'brush' || !clean) return;
    play('win');
    const n = brushed + 1;
    setBrushed(n);
    setSay(n < 2 ? text.brushed : text.brushedLast);
    setPhase('grow');
  }, [phase, clean, brushed, text]);

  const piece = (i: number) => {
    const p = spec.pieces[at[i]];
    const white = p.tough ? 0 : heat;
    const cls = ['wm-nursery__piece', phase === 'pick' && 'is-pick', drag?.item === i && drag.moved && 'is-lifted', shake === i && 'is-shake'].filter(Boolean).join(' ');
    return (
      <div
        className={cls}
        style={{ transform: `scale(${size})`, transformOrigin: '50% 100%' }}
        onPointerDown={phase === 'pick' ? grab(i) : undefined}
      >
        <Art id={p.art} />
        {white > 0 && <Art id={`${p.art}-wit`} className="wm-nursery__white" style={{ opacity: white }} />}
        {algae[i] > 0 && <Art id="algenpluk" className="wm-nursery__algae" style={{ opacity: algae[i], inset: '20% 10% 0 10%', width: '80%', height: '80%' }} />}
      </div>
    );
  };

  const close = () => onDone(done, at, result());
  return (
    <div className="sci wm wm-nursery" style={{ backgroundImage: `url(${artUrl('duik-rif')})` }}>
      {/* The warm spell: the water itself gets a warm glow. */}
      <div className="wm-nursery__warm" style={{ opacity: heat * 0.35 }} />
      <header className="cp__head">
        <h2>{text.title}</h2>
        <button className="icon-btn" onClick={close} aria-label={text.back}>
          ✕
        </button>
      </header>
      <p className={shake !== null ? 'cp__say is-bad' : 'cp__say'} key={say}>
        {say}
      </p>
      {phase !== 'hang' && !done && (
        <div className={phase === 'grow' ? 'wm-nursery__week is-running' : 'wm-nursery__week'}>
          <span className="wm-nursery__sun" />
          <b>{fmt(text.week, { n: week })}</b>
          {(phase === 'heat' || heat > 0) && (
            <span className="wm-nursery__therm" aria-hidden>
              <i style={{ height: `${20 + heat * 80}%` }} />
            </span>
          )}
        </div>
      )}
      <div className="wm__stage">
        <div className="wm-nursery__tables">
          {[0, 1].map((t) => (
            <div key={t} ref={tables[t]} className="wm-nursery__table" data-to={phase === 'hang' ? '' : undefined}>
              <Art id="kweektafel" />
              {SPOTS.map((x, j) => {
                const i = t * 3 + j;
                const open = !hung[i];
                const aim = open && drag?.moved && over(spots.current[i], drag.x, drag.y, 24);
                return (
                  <div
                    key={j}
                    ref={(el) => {
                      spots.current[i] = el;
                    }}
                    className={['wm-nursery__spot', open && 'is-open', aim && 'is-aim'].filter(Boolean).join(' ')}
                    style={{ left: `${x}%` }}
                    onClick={() => {
                      if (phase === 'hang' && open && chosen !== null) {
                        setChosen(null);
                        const r = spots.current[i]!.getBoundingClientRect();
                        hang(chosen, r.left + r.width / 2, r.top + r.height / 2);
                      }
                      if (phase === 'pick' && !crated.includes(i)) setChosen(i);
                    }}
                  >
                    {hung[i] && !crated.includes(i) && piece(i)}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
      <div className="wm-nursery__tray">
        {phase === 'hang' &&
          spec.pieces.map((p, i) =>
            !at.includes(i) ? (
              <button key={i} className={chosen === i ? 'is-chosen' : ''} onPointerDown={grab(i)} aria-label={text.bag} data-use="" data-use-art={p.art}>
                <Art id={p.art} />
              </button>
            ) : null,
          )}
        {phase === 'brush' && !brushAt && (
          <div className="wm-nursery__brush-rest" onPointerDown={brushDown} data-use="">
            <Art id="koraalborstel" />
          </div>
        )}
        {phase === 'pick' && (
          <div
            ref={crateBox}
            className={drag?.moved && over(crateBox.current, drag.x, drag.y, 30) ? 'wm-nursery__crate is-aim' : 'wm-nursery__crate'}
            data-to={done ? undefined : ''}
            onClick={() => {
              if (chosen === null) return;
              const r = crateBox.current!.getBoundingClientRect();
              setChosen(null);
              toCrate(chosen, r.left + r.width / 2, r.top + r.height / 2);
            }}
          >
            {/* The crate, what lies in it, then its front walls again over the bottom of what lies in it. */}
            <Art id="kist" />
            {crated.map((i, k) => (
              <Art key={i} id={spec.pieces[at[i]].art} className="wm-nursery__in" style={{ left: `${IN_CRATE[k % IN_CRATE.length]}%`, rotate: `${(k % 2 ? 1 : -1) * (k < 2 ? 18 : 6)}deg` }} />
            ))}
            <Art id="kist" className="wm-nursery__front" />
            <span className="wm__tag">
              {crated.length} / {toughN}
            </span>
          </div>
        )}
      </div>
      {brushAt && <Art id="koraalborstel" className="wm-nursery__brush" style={{ left: brushAt.x, top: brushAt.y }} />}
      {drag?.moved && <Art id={spec.pieces[phase === 'hang' ? drag.item : at[drag.item]].art} className="sci__ghost wm__ghost" style={{ left: drag.x, top: drag.y }} />}
      {done && (
        <button className="btn btn--big btn--green btn--pulse sci__go wm-nursery__go" onClick={close}>
          {text.done}
        </button>
      )}
      {debug && !done && (
        <button
          className="btn btn--ghost cp__debug"
          onClick={() => {
            setAt(spec.pieces.map((_, i) => i));
            setAlgae(spec.pieces.map(() => 0));
            setBrushed(2);
            setGrow(1);
            setHeat(1);
            setPhase('pick');
            setCrated(spec.pieces.map((p, i) => (p.tough ? i : -1)).filter((i) => i >= 0));
          }}
        >
          Debug: done
        </button>
      )}
    </div>
  );
}
