import './Radio.css';
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Art, artUrl } from '../components/Art';
import { fmt, useT } from '../i18n';
import { isles as NL } from '../i18n/nl-isles';
import { hold, play } from '../lib/sound';
import { playerFace, useDollReady } from './doll';
import { RADIO_ISLES, type RadioSpec } from './ice';
import { ISLES } from './isles';

// The radio post at the end of IJseiland: send Noor's report out to the other islands.
//
// Drag the needle along the dial (or turn the knob). Away from a station the screen only crackles; the closer
// you get, the more bars light up (a soft tick for each) and the fainter the crackle. On a station it locks: you see the island and
// who is listening there. Press the button: you read out the report, and they answer with what their island
// does, and how that helps the ice too. Everything is connected.

/** `onCall` as soon as an island heard the report (so it is saved), `onDone` when the screen closes. */
type Props = { spec: RadioSpec; onCall: (calls: boolean[]) => void; onDone: (calls: boolean[]) => void; debug?: boolean };

/** Where each island is on the dial (0 to 100), in the order of RADIO_ISLES; and who answers there. */
const FREQ = [12, 37, 63, 88];
const WHO: Record<string, string> = { stad: 'mo', boer: 'bram', water: 'jet', koraal: 'kai' };
/** How close the needle must come for a station to lock, and from how far it starts to come through. */
const LOCK = 3;
const HEAR = 20;
const START = 50;
/** Seconds you read the report out before the answer comes. */
const READ = 1.8;
/** Degrees the knob turns for one step on the dial: 0 to 100 is a little under a full turn. */
const KNOB = 3.2;

type Phase = 'tune' | 'locked' | 'sending' | 'reply';

export function Radio({ spec, onCall, onDone, debug }: Props) {
  const t = useT();
  const r = (t.isles.ijs.ice ?? NL.ijs.ice!).radio;
  useDollReady();
  const [calls, setCalls] = useState<boolean[]>(spec.calls);
  const [f, setF] = useState(START);
  const [phase, setPhase] = useState<Phase>('tune');
  const [at, setAt] = useState(-1);
  const [say, setSay] = useState(spec.again ? r.done.join(' ') : r.intro);
  const dial = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const all = calls.every(Boolean);
  /** The last island answered: its own words first, the closing words after a tap on "next". */
  const [closing, setClosing] = useState(false);

  /** The nearest island that has not heard the report yet, and how far away it is on the dial. */
  const open = FREQ.map((q, i) => ({ i, d: Math.abs(q - f) })).filter((s) => !calls[s.i]);
  const near = open.reduce<{ i: number; d: number } | null>((a, s) => (!a || s.d < a.d ? s : a), null);
  const signal = near ? Math.max(0, 1 - near.d / HEAR) : 0;
  const noise = phase === 'tune' ? 1 - signal * 0.85 : 0.08;

  const tune = (v: number) => {
    if (phase !== 'tune' && phase !== 'reply') return;
    const q = Math.max(0, Math.min(100, v));
    setF(q);
    if (phase === 'reply') setPhase('tune');
    const hit = FREQ.findIndex((fq, i) => !calls[i] && Math.abs(fq - q) <= LOCK);
    if (hit >= 0) {
      dragging.current = false;
      setF(FREQ[hit]);
      setAt(hit);
      setPhase('locked');
      play('good');
      setSay(fmt(r.found, { isle: t.isles[RADIO_ISLES[hit]]?.name ?? RADIO_ISLES[hit] }));
      return;
    }
    // Getting warmer: while the needle moves the noise clears, and the tone of the station comes through.
    const d = Math.min(Infinity, ...FREQ.filter((_, i) => !calls[i]).map((fq) => Math.abs(fq - q)));
    const clear = Math.max(0, 1 - d / HEAR);
    hold('static', 1 - clear, 1, 0.35);
    hold('carrier', clear, 0.7 + 0.3 * clear, 0.35);
    if (d < HEAR * 0.5) setSay(r.near);
  };
  const fromPointer = (e: { clientX: number }) => {
    const b = dial.current?.getBoundingClientRect();
    if (!b) return;
    tune(((e.clientX - b.left) / b.width) * 100);
  };
  const press = (e: ReactPointerEvent) => {
    if (phase !== 'tune' && phase !== 'reply') return;
    dragging.current = true;
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      // Not a live pointer: the moves still come while it stays on the dial.
    }
    fromPointer(e);
  };
  const move = (e: ReactPointerEvent) => dragging.current && fromPointer(e);
  const lift = () => {
    dragging.current = false;
  };
  /** The knob: turn it round like a real one. Its mark follows the finger's angle around the middle,
   *  so a full turn of the finger is a full turn of the knob (KNOB degrees per step on the dial). */
  const knob = useRef<{ cx: number; cy: number; a: number; f: number } | null>(null);
  const angle = (k: { cx: number; cy: number }, e: { clientX: number; clientY: number }) =>
    (Math.atan2(e.clientY - k.cy, e.clientX - k.cx) * 180) / Math.PI;
  const knobPress = (e: ReactPointerEvent) => {
    if (phase !== 'tune' && phase !== 'reply') return;
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      // As above.
    }
    const b = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const c = { cx: b.left + b.width / 2, cy: b.top + b.height / 2 };
    knob.current = { ...c, a: angle(c, e), f };
  };
  const knobMove = (e: ReactPointerEvent) => {
    const k = knob.current;
    if (!k) return;
    // Right on the middle the angle jumps about: wait until the finger is a little way out.
    if (Math.hypot(e.clientX - k.cx, e.clientY - k.cy) < 6) return;
    const a = angle(k, e);
    // The turn since the last move, taken the short way round (so crossing the left side does not jump).
    const d = ((a - k.a + 540) % 360) - 180;
    k.a = a;
    k.f = Math.max(0, Math.min(100, k.f + d / KNOB));
    tune(k.f);
  };
  const knobLift = () => {
    knob.current = null;
  };

  const send = () => {
    if (phase !== 'locked') return;
    play('morse');
    setPhase('sending');
    setSay(fmt(r.sending, { home: t.isles.ijs.name }));
  };
  // Read out, then the answer comes back.
  useEffect(() => {
    if (phase !== 'sending') return;
    const id = window.setTimeout(() => {
      const next = calls.map((c, i) => c || i === at);
      setCalls(next);
      onCall(next);
      setPhase('reply');
      const reply = (r.calls[RADIO_ISLES[at]] ?? []).join(' ');
      // The answer comes back in a higher tone.
      play('morse', { rate: 1.3 });
      if (next.every(Boolean)) {
        play('win', { at: 0.45 });
        setSay(reply);
        setClosing(true);
      } else {
        play('good', { at: 0.45 });
        setSay(`${reply} ${r.next}`);
      }
    }, READ * 1000);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, at, calls, r]);

  // The scope on the screen: a jumpy scribble far from a station, a calm wave close to one. It moves while you search.
  const [beat, setBeat] = useState(0);
  useEffect(() => {
    if (phase !== 'tune') return;
    const timer = window.setInterval(() => setBeat((b) => b + 1), 90);
    return () => window.clearInterval(timer);
  }, [phase]);
  const scope = Array.from({ length: 41 }, (_, k) => {
    const x = k * 5;
    const wave = Math.sin(k * 0.55 + beat * 0.7) * 20 * signal;
    // A cheap scatter that changes with every beat (no need for real randomness).
    const jitter = (((Math.sin(k * 91.7 + beat * 37.3) * 43758.5453) % 1) * 2 - 1) * 26 * (1 - signal);
    return `${k ? 'L' : 'M'}${x} ${(50 + wave + jitter).toFixed(1)}`;
  }).join(' ');

  const id = at >= 0 ? RADIO_ISLES[at] : null;
  const def = id ? ISLES.find((d) => d.id === id) : null;
  const npc = def?.npcs?.find((p) => p.id === WHO[id!]);
  const who = id ? t.isles[id]?.npcs?.[WHO[id]]?.name : '';
  const showIsle = phase !== 'tune' && id;
  const bars = phase === 'tune' ? Math.round(signal * 5) : 5;

  return (
    <div className="sci sci--radio" style={{ backgroundImage: `url(${artUrl('radiohut')})` }}>
      <header className="cp__head">
        <h2>{r.title}</h2>
        <button className="icon-btn" onClick={() => onDone(calls)} aria-label={r.back}>
          ✕
        </button>
      </header>
      <p className="cp__say" key={say}>
        {say}
      </p>

      <div className="rd__main">
        {/* The radio set on the desk: a wooden cabinet with a speaker, a round screen, the dial and the knob. */}
        <div className="rd__set">
          <div className="rd__top">
            <div className={phase === 'reply' ? 'rd__speaker is-talking' : 'rd__speaker'} aria-hidden>
              <i />
            </div>
            {/* The screen: a scribble while searching, the island once a station is in. */}
            <div className={showIsle ? 'rd__screen is-in' : 'rd__screen'}>
              {!showIsle && (
                <svg className="rd__scope" viewBox="0 0 200 100" preserveAspectRatio="none" aria-hidden>
                  <path d="M0 50 H200 M50 0 V100 M100 0 V100 M150 0 V100 M0 25 H200 M0 75 H200" className="rd__grid" />
                  <path d={scope} className="rd__wave" style={{ opacity: 0.55 + signal * 0.45 }} />
                </svg>
              )}
              <i className="rd__static" style={{ opacity: noise * 0.5 }} />
              {/* Who still has to hear the report: a shadow until they answered. */}
              <div className="rd__list" aria-hidden>
                {RADIO_ISLES.map((isle, i) => (
                  <img key={isle} className={calls[i] ? 'is-done' : ''} src={artUrl(`map-${isle}`)} alt="" draggable={false} />
                ))}
              </div>
              {showIsle && (
                <div className="rd__isle">
                  <img src={artUrl(`map-${id}`)} alt="" draggable={false} />
                  {npc && (
                    <figure className={phase === 'reply' ? 'rd__who is-talking' : 'rd__who'}>
                      <img src={playerFace(npc.look)} alt="" draggable={false} />
                      <figcaption>{who}</figcaption>
                    </figure>
                  )}
                </div>
              )}
              {phase === 'sending' && (
                <div className="rd__waves" aria-hidden>
                  <i />
                  <i />
                  <i />
                </div>
              )}
              <div className="rd__bars" aria-hidden>
                {[0, 1, 2, 3, 4].map((k) => (
                  <i key={k} className={k < bars ? 'is-on' : ''} style={{ height: `${30 + k * 17}%` }} />
                ))}
              </div>
            </div>
          </div>

          {/* The dial: drag the needle along it. Islands that heard the report keep their flag on it. */}
          <div className="rd__dial" ref={dial} onPointerDown={press} onPointerMove={move} onPointerUp={lift} onPointerCancel={lift} style={{ touchAction: 'none' }}>
            {Array.from({ length: 21 }, (_, k) => (
              <i key={k} className={k % 5 === 0 ? 'rd__tick is-big' : 'rd__tick'} style={{ left: `${k * 5}%` }} />
            ))}
            {FREQ.map((q, i) =>
              calls[i] ? (
                <img key={i} className="rd__done" src={artUrl(`map-${RADIO_ISLES[i]}`)} alt="" draggable={false} style={{ left: `${q}%` }} />
              ) : null,
            )}
            <b className="rd__needle" style={{ left: `${f}%` }} data-use={!all && (phase === 'tune' || phase === 'reply') ? 'needle' : undefined} />
          </div>
          <div className="rd__controls">
            <span className="rd__knob" onPointerDown={knobPress} onPointerMove={knobMove} onPointerUp={knobLift} onPointerCancel={knobLift} onLostPointerCapture={knobLift} style={{ touchAction: 'none', transform: `rotate(${f * KNOB}deg)` }}>
              <i />
            </span>
            <i className={phase === 'sending' ? 'rd__lamp is-on' : phase === 'locked' ? 'rd__lamp is-ready' : 'rd__lamp'} aria-hidden />
            {phase === 'locked' && (
              <button className="btn btn--big btn--green btn--pulse rd__send" onClick={send} data-use="send">
                <Art id="logboek" />
                <span>{r.send}</span>
              </button>
            )}
            {all && phase !== 'sending' && closing && (
              <button
                className="btn btn--big btn--green btn--pulse"
                onClick={() => {
                  play('tap');
                  setClosing(false);
                  setSay(r.done.join(' '));
                }}
              >
                {r.more}
              </button>
            )}
            {all && phase !== 'sending' && !closing && (
              <button className="btn btn--big btn--green btn--pulse" onClick={() => onDone(calls)}>
                {r.back}
              </button>
            )}
          </div>
        </div>
      </div>

      {!all && (
        <div className="cp__meter">
          <div className="cp__bar">
            <i style={{ width: `${(calls.filter(Boolean).length / calls.length) * 100}%` }} />
          </div>
          <span>{fmt(r.count, { n: calls.filter(Boolean).length, of: calls.length })}</span>
        </div>
      )}

      {debug && !all && (phase === 'tune' || phase === 'reply') && (
        <button className="btn btn--ghost cp__debug" onClick={() => tune(FREQ[calls.findIndex((c) => !c)])}>
          Debug: find
        </button>
      )}
    </div>
  );
}
