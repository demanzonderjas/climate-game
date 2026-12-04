import { useEffect, useRef, useState } from 'react';
import { Art } from '../../components/Art';
import { fmt, useT } from '../../i18n';
import nl from '../../i18n/water/nl-heat';
import { play } from '../../lib/sound';
import { over, useDrag } from '../sciDrag';
import type { ScreenProps } from './kit';
import './heat.css';

// Opa Koos's hot day, on the clock. The day lies in front of you as five times, from early morning to night:
// each with its clock, the sun or the moon, and how warm it is outside. You drag the five things opa should do
// to the right time (or tap the picture and then the time): a walk while it is cool, curtains shut when the sun
// climbs, a rest when it is hottest, watering the plants in the evening, windows open at night. A right one
// stays, and the thermometer in opa's house drops: you see what it does. A wrong one shakes off and says why;
// after a second miss the right time blinks. Then a glass of water goes to every time of the day.

type ActId = 'walk' | 'curtains' | 'rest' | 'plants' | 'window';
/** What opa does, with its picture and the time it belongs to. */
const ACTS: { id: ActId; art: string; at: number }[] = [
  { id: 'window', art: 'dag-raam', at: 4 },
  { id: 'rest', art: 'dag-rusten', at: 2 },
  { id: 'walk', art: 'dag-wandelen', at: 0 },
  { id: 'plants', art: 'watering-can', at: 3 },
  { id: 'curtains', art: 'dag-gordijnen', at: 1 },
];
/** Times that would do as well, but belong to something else: no miss, only a nudge. */
const ALSO: Partial<Record<ActId, number[]>> = { plants: [0], window: [0] };
/** The five times: the hour on the clock, how warm it is outside, and at opa's before and after you helped. */
const TIMES = [
  { hour: 7, out: 22, before: 22, after: 21 },
  { hour: 12, out: 33, before: 31, after: 24 },
  { hour: 3, out: 36, before: 34, after: 25 },
  { hour: 8, out: 28, before: 31, after: 25 },
  { hour: 11, out: 19, before: 29, after: 22 },
];
const GLASS = 'glass';
type Item = ActId | typeof GLASS;

/** A clock with its hands on a whole hour. */
function Clock({ hour }: { hour: number }) {
  const a = ((hour % 12) / 12) * Math.PI * 2;
  return (
    <svg className="wheat-d__clock" viewBox="-50 -50 100 100" aria-hidden="true">
      <circle r="45" fill="#fff" stroke="#1f3350" strokeWidth="6" />
      {Array.from({ length: 12 }, (_, i) => {
        const b = (i / 12) * Math.PI * 2;
        const far = i % 3 === 0 ? 30 : 35;
        return <line key={i} x1={Math.sin(b) * far} y1={-Math.cos(b) * far} x2={Math.sin(b) * 39} y2={-Math.cos(b) * 39} stroke="#1f3350" strokeWidth={i % 3 === 0 ? 5 : 3} strokeLinecap="round" />;
      })}
      <line x1="0" y1="0" x2="0" y2="-33" stroke="#1f3350" strokeWidth="5" strokeLinecap="round" />
      <line x1="0" y1="0" x2={Math.sin(a) * 22} y2={-Math.cos(a) * 22} stroke="#e8483f" strokeWidth="8" strokeLinecap="round" />
      <circle r="5" fill="#1f3350" />
    </svg>
  );
}

/** A thermometer: the red climbs with the degrees. */
function Thermo({ deg }: { deg: number }) {
  const q = Math.max(0.08, Math.min(1, (deg - 12) / 28));
  return (
    <svg className="wheat-d__thermo" viewBox="0 0 24 60" aria-hidden="true">
      <rect x="7" y="3" width="10" height="44" rx="5" fill="#fff" stroke="#1f3350" strokeWidth="3" />
      <rect x="10" y={8 + 36 * (1 - q)} width="4" height={36 * q + 4} fill="#e8483f" style={{ transition: 'all .6s ease' }} />
      <circle cx="12" cy="49" r="8" fill="#e8483f" stroke="#1f3350" strokeWidth="3" />
    </svg>
  );
}

export function HeatDay({ engine, debug, onClose }: ScreenProps) {
  const t = useT();
  const s = (t.isles.water.water?.parts.heat ?? nl).day;
  /** What stands at each time (null: nothing yet), and where a glass of water was put. */
  const [placed, setPlaced] = useState<(ActId | null)[]>(() => TIMES.map(() => null));
  const [drunk, setDrunk] = useState<boolean[]>(() => TIMES.map(() => false));
  const [say, setSay] = useState(s.intro);
  const [bad, setBad] = useState(false);
  const [shake, setShake] = useState<number | null>(null);
  /** The time that blinks, after a second miss with a picture. */
  const [help, setHelp] = useState<number | null>(null);
  const misses = useRef<Partial<Record<ActId, number>>>({});
  const cols = useRef<(HTMLElement | null)[]>([]);
  useEffect(() => {
    if (shake === null) return;
    const id = window.setTimeout(() => setShake(null), 450);
    return () => window.clearTimeout(id);
  }, [shake]);

  const planned = placed.every(Boolean);
  const done = planned && drunk.every(Boolean);
  const step = done ? 'end' : planned ? 'drink' : 'plan';

  const put = (item: Item, at: number) => {
    if (item === GLASS) {
      if (step !== 'drink' || drunk[at]) return;
      const next = drunk.map((d, i) => d || i === at);
      const left = next.filter((d) => !d).length;
      play('pour', { dur: 0.3, vol: 0.6 });
      play('good', { at: 0.15 });
      setDrunk(next);
      setBad(false);
      if (left) return setSay(fmt(s.drinkMore, { n: left }));
      play('win', { at: 0.4 });
      return setSay(fmt(s.done, { out: Math.max(...TIMES.map((tm) => tm.out)), in: Math.max(...TIMES.map((tm) => tm.after)) }));
    }
    const act = ACTS.find((a) => a.id === item);
    if (!act || step !== 'plan' || placed.includes(item)) return;
    if (placed[at]) {
      play('hmm');
      setShake(at);
      setBad(true);
      return setSay(s.taken);
    }
    if (act.at === at) {
      play('good');
      play('pop', { at: 0.1 });
      setPlaced(placed.map((p, i) => (i === at ? item : p)));
      setHelp(null);
      setBad(false);
      return setSay(s.acts[item].right);
    }
    setShake(at);
    setBad(true);
    if (ALSO[item]?.includes(at)) {
      play('hmm');
      return setSay(s.also);
    }
    play('bad');
    const n = (misses.current[item] = (misses.current[item] ?? 0) + 1);
    // After a second miss the right time shows itself.
    if (n >= 2) {
      setHelp(act.at);
      setSay(`${s.acts[item].wrong} ${s.hint}`);
    } else setSay(s.acts[item].wrong);
  };

  const { drag, grab, chosen, setChosen } = useDrag<Item>((item, x, y) => {
    let best = -1;
    let near = Infinity;
    cols.current.forEach((el, i) => {
      if (!el || !over(el, x, y, 6)) return;
      const r = el.getBoundingClientRect();
      const d = Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2));
      if (d < near) [best, near] = [i, d];
    });
    if (best >= 0) return put(item, best);
    play('hmm');
    setBad(false);
    setSay(s.beside);
  });
  const tap = (at: number) => {
    if (chosen === null) return;
    put(chosen, at);
    // The glass stays in your hand: it goes to every time.
    if (chosen !== GLASS) setChosen(null);
  };

  const close = () => {
    engine.heat.dayDone(done);
    onClose();
  };
  const tray = ACTS.filter((a) => !placed.includes(a.id));
  const picking = !!drag?.moved || chosen !== null;

  return (
    <div className={`sci wheat wheat--day is-${step}`}>
      <header className="cp__head">
        <h2>{s.title}</h2>
        <button className="icon-btn" onClick={close} aria-label={s.back}>
          ✕
        </button>
      </header>
      <p className={bad ? 'cp__say is-bad' : 'cp__say'} key={say}>
        {say}
      </p>

      <div className="wheat-d__day">
        {TIMES.map((tm, i) => {
          const act = ACTS.find((a) => a.id === placed[i]);
          const open = picking && (drag?.item === GLASS || chosen === GLASS ? step === 'drink' && !drunk[i] : !placed[i]);
          return (
            <div
              key={i}
              ref={(el) => {
                cols.current[i] = el;
              }}
              className={['wheat-d__time', `is-t${i}`, shake === i && 'is-shake', help === i && 'is-hint', open && 'is-open'].filter(Boolean).join(' ')}
              onClick={() => tap(i)}
              data-to={step === 'drink' && i === drunk.indexOf(false) ? '' : undefined}
            >
              <div className="wheat-d__sky">
                <i className="wheat-d__sun" />
                <Clock hour={tm.hour} />
              </div>
              <div className="wheat-d__when">
                <b>{s.times[i]?.name}</b>
                <small>{s.times[i]?.clock}</small>
              </div>
              <div className="wheat-d__out">
                <Thermo deg={tm.out} />
                <span>
                  <small>{s.outside}</small>
                  <b>{tm.out}°</b>
                </span>
              </div>
              <div className={act ? 'wheat-d__slot is-full' : 'wheat-d__slot'}>{act && <Art id={act.art} label={s.acts[act.id].name} />}</div>
              <div className={act ? 'wheat-d__in is-cool' : 'wheat-d__in'} key={act ? 'cool' : 'warm'}>
                <Thermo deg={act ? tm.after : tm.before} />
                <span>
                  <small>{s.opa}</small>
                  <b>{act ? tm.after : tm.before}°</b>
                </span>
              </div>
              <div className={drunk[i] ? 'wheat-d__sip is-full' : 'wheat-d__sip'}>{drunk[i] && <Art id="dag-glas" label={s.glass} />}</div>
            </div>
          );
        })}
      </div>

      <div className="wheat-d__tray">
        {step === 'plan' &&
          tray.map((a, k) => (
            <button
              key={a.id}
              className={['wheat-d__act', chosen === a.id && 'is-chosen', drag?.moved && drag.item === a.id && 'is-lifted'].filter(Boolean).join(' ')}
              onPointerDown={grab(a.id)}
              // The first one still in the tray: which time it goes to is the child's to find, so only the picture is marked.
              data-use={k === 0 && chosen === null ? a.id : undefined}
              data-use-art={a.art}
            >
              <Art id={a.art} />
              <b>{s.acts[a.id].name}</b>
            </button>
          ))}
        {step === 'drink' && (
          <>
            <button className={['wheat-d__act is-glass', chosen === GLASS && 'is-chosen', drag?.moved && drag.item === GLASS && 'is-lifted'].filter(Boolean).join(' ')} onPointerDown={grab(GLASS)} data-use="glass" data-use-art="dag-glas">
              <Art id="dag-glas" />
              <b>{s.glass}</b>
            </button>
            <p className="wheat-d__drink">{s.drink}</p>
          </>
        )}
        {step === 'end' && (
          <button className="btn btn--big btn--green btn--pulse" onClick={close}>
            {s.close}
          </button>
        )}
      </div>

      {drag?.moved && (
        <div className="wheat-d__ghost sci__ghost" style={{ left: drag.x, top: drag.y }}>
          <Art id={drag.item === GLASS ? 'dag-glas' : (ACTS.find((a) => a.id === drag.item)?.art ?? 'dag-glas')} />
        </div>
      )}
      {debug && step !== 'end' && (
        <button
          className="btn btn--ghost cp__debug"
          onClick={() => {
            setPlaced(TIMES.map((_, i) => ACTS.find((a) => a.at === i)?.id ?? null));
            setHelp(null);
            setBad(false);
            setSay(s.drink);
          }}
        >
          Debug: dag
        </button>
      )}
    </div>
  );
}
