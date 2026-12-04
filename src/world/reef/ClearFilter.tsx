import { useEffect, useRef, useState } from 'react';
import { Art } from '../../components/Art';
import { fmt } from '../../i18n';
import { play } from '../../lib/sound';
import type { ClearText } from './clear';
import './clear.css';

// The filter test in Lani's lab (job 5, `water`): predict, then test.
//
// Four glass funnels stand on the workbench, each over an empty jar: one full of gravel, one of sand, one of earth
// with a young reed growing in it, and one with nothing in it. First the child guesses which will make the murky
// water clearest. Then they drag the jug of dirty water to each funnel in turn (a tap on a funnel pours too): the
// water drips through into the jar, as clear as that filter makes it. Last: which jar is clearest? The oldest
// children put all four in order, from clear to dirty. Lani says why: gravel stops the big bits, sand the fine dirt,
// and reeds eat the dirt you cannot see (food for algae). So the real filter will have all three.
//
// The water in the jars is drawn here, over the jar's picture, because it is the thing that changes.

type Props = { text: ClearText['test']; grade: number; onDone: (ok: boolean) => void };

type Kind = 'gravel' | 'sand' | 'reed' | 'none';
/** The four filters on the bench, left to right: their funnel, and how clear they make the water (0-1). */
const FILTERS: { kind: Kind; art: string; clear: number }[] = [
  { kind: 'gravel', art: 'trechter-grind', clear: 0.32 },
  { kind: 'sand', art: 'trechter-zand', clear: 0.92 },
  { kind: 'reed', art: 'trechter-riet', clear: 0.64 },
  { kind: 'none', art: 'trechter', clear: 0 },
];
/** From the clearest to the dirtiest. */
const RANKING = FILTERS.map((f, i) => ({ i, c: f.clear }))
  .sort((a, b) => b.c - a.c)
  .map((r) => r.i);
/** Where the stations stand on the bench (fractions of the stage, which is the scene's picture), and where the jug rests. */
const XS = [0.33, 0.5, 0.67, 0.84];
/** The jug, by its middle: at rest on the bench at the left, and how far right of a funnel it is held to pour into it. */
const JUG_HOME = { x: 0.12, y: 0.62 };
const POUR_DX = 0.075;
const POUR_MS = 1500;

/** The colour of water this clear: muddy green-brown to a clear light blue. */
function waterColour(clear: number): string {
  const a = [122, 108, 48];
  const b = [196, 236, 248];
  const c = a.map((v, k) => Math.round(v + (b[k] - v) * clear));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

export function ClearFilter({ text, grade, onDone }: Props) {
  const ordered = grade >= 2;
  const [phase, setPhase] = useState<'guess' | 'pour' | 'pick' | 'done'>('guess');
  const [say, setSay] = useState(text.guess);
  const [guess, setGuess] = useState<number | null>(null);
  const [level, setLevel] = useState<number[]>(FILTERS.map(() => 0));
  const [pouring, setPouring] = useState<number | null>(null);
  const [jug, setJug] = useState(JUG_HOME);
  const [held, setHeld] = useState(false);
  const [picked, setPicked] = useState<number[]>([]);
  const [shake, setShake] = useState<number | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const grab = useRef<{ dx: number; dy: number } | null>(null);
  const timers = useRef<number[]>([]);
  const later = (ms: number, f: () => void) => timers.current.push(window.setTimeout(f, ms));
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  const names = text.names;
  const nameOf = (i: number) => names[FILTERS[i].kind];

  const tapStation = (i: number) => {
    if (phase === 'guess') {
      play('tap');
      setGuess(i);
      setSay(`${fmt(text.guessed, { what: nameOf(i) })} ${text.pour}`);
      setPhase('pour');
      return;
    }
    if (phase === 'pour') return pour(i);
    if (phase === 'pick') return pick(i);
  };

  const pour = (i: number) => {
    if (pouring !== null || level[i] > 0) return;
    setPouring(i);
    setJug({ x: XS[i] + POUR_DX, y: 0.16 });
    play('pour', { dur: POUR_MS / 1000 });
    play('drip', { at: 0.5 });
    play('gurgle', { at: 1 });
    later(POUR_MS, () => {
      const next = level.map((v, k) => (k === i ? 1 : v));
      setLevel(next);
      setPouring(null);
      setJug(JUG_HOME);
      if (next.every((v) => v > 0)) {
        play('good');
        setSay(ordered ? text.order : text.pick);
        setPhase('pick');
      } else setSay(text.pouring);
    });
  };

  const pick = (i: number) => {
    if (picked.includes(i)) return;
    const want = RANKING[picked.length];
    if (i !== want) {
      play('hmm');
      setShake(i);
      setSay(picked.length ? `${text.wrong}` : text.wrong);
      later(400, () => setShake(null));
      return;
    }
    const next = [...picked, i];
    setPicked(next);
    if (ordered && next.length < FILTERS.length) {
      play('pop');
      setSay(text.orderNext);
      return;
    }
    play('win');
    const g = guess !== null && FILTERS[guess].kind === 'sand' ? text.guessRight : fmt(text.guessWrong, { what: guess !== null ? nameOf(guess) : '' });
    setSay(`${text.right} ${g}`);
    setPhase('done');
    later(3800, () => setSay(text.why));
  };

  // Dragging the jug.
  const at = (e: React.PointerEvent) => {
    const r = stage.current!.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
  };
  const onDown = (e: React.PointerEvent) => {
    if (phase !== 'pour' || pouring !== null) return;
    const p = at(e);
    grab.current = { dx: jug.x - p.x, dy: jug.y - p.y };
    (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
    setHeld(true);
    play('clink', { vol: 0.5 });
  };
  const onMove = (e: React.PointerEvent) => {
    if (!grab.current) return;
    const p = at(e);
    setJug({ x: Math.min(0.95, Math.max(0.02, p.x + grab.current.dx)), y: Math.min(0.75, Math.max(0, p.y + grab.current.dy)) });
  };
  const onUp = () => {
    if (!grab.current) return;
    grab.current = null;
    setHeld(false);
    // Over a funnel (the jug's spout is on its left): pour there. Anywhere else: back to its place.
    const spout = jug.x - POUR_DX;
    const i = jug.y < 0.6 ? XS.findIndex((x) => Math.abs(x - spout) < 0.085) : -1;
    if (i >= 0 && level[i] === 0) pour(i);
    else setJug(JUG_HOME);
  };

  return (
    <div className="sci cf">
      <header className="cp__head">
        <h2>{text.title}</h2>
        <button className="icon-btn" onClick={() => onDone(phase === 'done')} aria-label={text.back}>
          ✕
        </button>
      </header>
      <p className="cp__say" key={say}>
        {say}
      </p>
      <div className="cf__stage" ref={stage}>
        <Art id="filterproef" className="cf__scene" />
        {FILTERS.map((f, i) => {
          const n = picked.indexOf(i);
          const cls = ['cf__station', guess === i && 'is-guess', shake === i && 'is-shake', phase !== 'done' && 'is-live', n >= 0 && 'is-picked'].filter(Boolean).join(' ');
          return (
            <button key={f.kind} className={cls} style={{ left: `${XS[i] * 100}%` }} onClick={() => tapStation(i)} aria-label={nameOf(i)}>
              <Art id={f.art} className="cf__funnel" />
              {pouring === i && <span className="cf__drip" style={{ background: waterColour(f.clear) }} />}
              <span className="cf__jar">
                <i className="cf__water" style={{ height: `${level[i] * 62}%`, background: waterColour(f.clear), opacity: 0.9 - f.clear * 0.6 }}>
                  {level[i] > 0 && Array.from({ length: Math.round((1 - f.clear) * 7) }, (_, k) => <b key={k} style={{ left: `${12 + ((k * 37) % 76)}%`, top: `${15 + ((k * 53) % 70)}%` }} />)}
                </i>
                <Art id="filterpot" className="cf__pot" />
              </span>
              <span className="cf__name">{nameOf(i)}</span>
              {n >= 0 && ordered && <span className="cf__rank">{n + 1}</span>}
            </button>
          );
        })}
        <div
          className={['cf__jug', held && 'is-held', pouring !== null && 'is-pouring', phase === 'pour' && pouring === null && !held && 'is-ready'].filter(Boolean).join(' ')}
          style={{ left: `${jug.x * 100}%`, top: `${jug.y * 100}%` }}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
        >
          <Art id="kan-troebel" />
        </div>
        {pouring !== null && <span className="cf__stream" style={{ left: `${XS[pouring] * 100}%` }} />}
      </div>
      {phase === 'done' && (
        <button className="btn btn--big btn--green btn--pulse sci__go" onClick={() => onDone(true)}>
          {text.build}
        </button>
      )}
    </div>
  );
}
