import { useEffect, useRef, useState } from 'react';
import { Art, artUrl } from '../../components/Art';
import { fmt, useT } from '../../i18n';
import { isles as NL } from '../../i18n/nl-isles';
import { play } from '../../lib/sound';
import { over, useDrag } from '../sciDrag';
import type { SpongePourSpec } from './sponge';

// The pour test in Waterland's school yard: predict, then test. Three glass trays stand side by side, cut
// through so you can look into the ground: paving tiles on sand, grass, and soil with plants. First you say
// where a puddle will stay (a tap on a tray: your guess gets a flag). Then you pour: drag the watering can to
// each tray (or tap the tray) and watch. On the tiles the water stays standing, under them the sand stays
// dry. The grass drinks it slowly. In the planted soil it is gone at once: you see it sink down along the
// roots. Then you hear whether your guess was right, and one question is left: where was the water gone the
// fastest? After a second wrong tray the right one blinks. Nothing moves on by a timer.

type Props = { spec: SpongePourSpec; onDone: (ok: boolean) => void; debug?: boolean };

type Tray = 'tiles' | 'grass' | 'plants';
const TRAYS: Tray[] = ['tiles', 'grass', 'plants'];
/** How long one pour takes to watch (seconds), and which part of it the can is pouring. */
const POUR_T = 4.4;
const POURING = 0.4;
/** The tray's drawing (viewBox 120 x 150): where the ground begins, and how deep the tray is. */
const TOP = 62;
const DEEP = 80;
const INK = '#1f3350';

/** What the water does on a tray, `q` of the way through the pour: how high the puddle stands (0-1) and how deep the ground is wet (0-1). */
function water(tray: Tray, q: number): { puddle: number; wet: number } {
  const p = Math.min(1, q / POURING);
  const after = Math.max(0, (q - POURING) / (1 - POURING));
  if (tray === 'tiles') return { puddle: p, wet: 0 };
  if (tray === 'grass') return { puddle: 0.72 * p * (1 - after), wet: 0.5 * (0.25 * p + 0.75 * after) };
  return { puddle: 0.32 * p * Math.max(0, 1 - after * 4), wet: 0.45 * p + 0.55 * Math.min(1, after * 1.6) };
}

function TrayPic({ tray, q, running }: { tray: Tray; q: number; running: boolean }) {
  const { puddle, wet } = water(tray, q);
  const ph = puddle * 13;
  const depth = wet * DEEP;
  const clip = `wsponge-clip-${tray}`;
  return (
    <svg viewBox="0 0 120 150" className="wsponge-pour__pic" aria-hidden>
      <defs>
        <clipPath id={clip}>
          <rect x="10" y={TOP} width="100" height={DEEP} />
        </clipPath>
      </defs>
      {/* The glass, from behind. */}
      <rect x="8" y="44" width="104" height="100" rx="6" fill="rgba(255,255,255,.6)" />
      {/* The ground in the tray. */}
      {tray === 'tiles' ? (
        <>
          <rect x="10" y={TOP} width="100" height={DEEP} fill="#ecd9a2" />
          {[18, 37, 52, 71, 86, 99, 30, 64, 92].map((x, i) => (
            <circle key={i} cx={x} cy={TOP + 22 + ((i * 17) % 50)} r="1.6" fill="#c9b47a" />
          ))}
        </>
      ) : (
        <>
          <rect x="10" y={TOP} width="100" height={DEEP} fill="#8a6238" />
          {[20, 44, 58, 80, 97, 33, 70].map((x, i) => (
            <ellipse key={i} cx={x} cy={TOP + 26 + ((i * 19) % 46)} rx="3.2" ry="2" fill="#74512d" />
          ))}
        </>
      )}
      {/* Where the water went into the ground: a wet front going down, and drops on their way. */}
      <g clipPath={`url(#${clip})`}>
        {depth > 0.5 && <rect x="10" y={TOP} width="100" height={depth + 3} fill="rgba(46,32,30,.5)" />}
        {/* Wet earth is dark, and the water sits in it as little drops. */}
        {[16, 30, 47, 63, 78, 94, 23, 39, 55, 71, 87, 103].map((x, i) => {
          const y = 10 + ((i * 23) % 62);
          return y < depth - 2 ? <ellipse key={`w${i}`} cx={x} cy={TOP + y} rx="1.9" ry="2.6" fill="#5cc8f4" opacity=".85" /> : null;
        })}
        {depth > 0.5 && <path d={`M10 ${TOP + depth} q12.5 6 25 0 t25 0 t25 0 t25 0`} fill="none" stroke="rgba(255,255,255,.5)" strokeWidth="1.5" />}
        {running && depth > 4 && [22, 41, 60, 79, 98].map((x, i) => {
          const at = (q * 5 + i * 0.37) % 1;
          return <ellipse key={i} cx={x} cy={TOP + at * depth} rx="2.2" ry="3.4" fill="#2f9bff" opacity={0.9 * (1 - at)} />;
        })}
      </g>
      {tray === 'plants' && (
        <>
          {/* Roots: the way down for the water. */}
          {[32, 60, 88].map((x, i) => (
            <path key={i} d={`M${x} ${TOP} q-4 12 1 22 M${x} ${TOP + 4} q7 9 5 24 M${x} ${TOP + 2} q-9 6 -10 18`} fill="none" stroke="#f0e2c4" strokeWidth="2" strokeLinecap="round" opacity=".85" />
          ))}
          <image href={artUrl('g-daisy')} x="12" y={TOP - 39} width="40" height="40" />
          <image href={artUrl('g-kingcup')} x="40" y={TOP - 39} width="40" height="40" />
          <image href={artUrl('g-cornflower')} x="68" y={TOP - 39} width="40" height="40" />
        </>
      )}
      {tray === 'grass' && (
        <>
          <rect x="10" y={TOP - 1} width="100" height="9" fill="#63c24a" />
          <path d={`M10 ${TOP} ${Array.from({ length: 20 }, (_, i) => `l2.5 ${i % 2 ? -8 : -11} l2.5 ${i % 2 ? 8 : 11}`).join(' ')} z`} fill="#63c24a" stroke={INK} strokeWidth="1.2" strokeLinejoin="round" />
        </>
      )}
      {tray === 'tiles' && [0, 1, 2, 3].map((i) => <rect key={i} x={10 + i * 25} y={TOP} width="25" height="12" rx="1.5" fill="#d3cec2" stroke={INK} strokeWidth="1.6" />)}
      {/* The puddle: water that could not get into the ground. */}
      {ph > 0.4 && (
        <>
          <rect x="10.5" y={TOP - ph} width="99" height={ph + 0.5} rx="2" fill="#5cc8f4" opacity=".92" />
          <path d={`M16 ${TOP - ph + 2.2} h26 M50 ${TOP - ph + 2.2} h9`} stroke="#fff" strokeWidth="1.8" strokeLinecap="round" opacity=".8" />
        </>
      )}
      {/* The glass, in front. */}
      <rect x="8" y="44" width="104" height="100" rx="6" fill="none" stroke={INK} strokeWidth="3.2" />
      {/* Where pointing counts: the glass itself (well inside its edge), and the flowers on top. Not the air above. */}
      <rect className="wsponge-pour__hit" x="14" y="50" width="92" height="88" />
      {tray === 'plants' && <rect className="wsponge-pour__hit" x="18" y="28" width="84" height="24" />}
      <path d="M15 52 v22" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".7" />
      {/* The water from the can. */}
      {running && q < POURING && <path className="wsponge-pour__stream" d={`M52 15 Q46 30 46 ${TOP - ph}`} fill="none" stroke="#5cc8f4" strokeWidth="5" strokeLinecap="round" />}
    </svg>
  );
}

export function SpongePour({ spec, onDone, debug }: Props) {
  const t = useT();
  const s = (t.isles.water.water ?? NL.water.water!).parts.sponge.pour;
  const [step, setStep] = useState<'guess' | 'pour' | 'seen' | 'ask' | 'done'>('guess');
  const [guess, setGuess] = useState<Tray | null>(null);
  const [say, setSay] = useState(s.ask);
  const [bad, setBad] = useState(false);
  const [shake, setShake] = useState<Tray | null>(null);
  const [help, setHelp] = useState(false);
  /** The trays that got their water, and the one that is getting it now (with how far that is, 0-1). */
  const [poured, setPoured] = useState<Tray[]>([]);
  const [now, setNow] = useState<{ tray: Tray; q: number } | null>(null);
  const misses = useRef(0);
  const timer = useRef(0);
  const refs = useRef<Record<Tray, HTMLButtonElement | null>>({ tiles: null, grass: null, plants: null });
  useEffect(() => () => window.clearInterval(timer.current), []);
  useEffect(() => {
    if (shake === null) return;
    const id = window.setTimeout(() => setShake(null), 450);
    return () => window.clearTimeout(id);
  }, [shake]);

  const pour = (tray: Tray) => {
    if (step !== 'pour' || now) return;
    setBad(false);
    if (poured.includes(tray)) return setSay(s.wet);
    play('pour', { dur: POUR_T * POURING });
    if (tray !== 'tiles') play('gurgle', { at: POUR_T * POURING });
    const t0 = performance.now();
    setNow({ tray, q: 0 });
    window.clearInterval(timer.current);
    // A timer rather than animation frames: it keeps going in a tab that is not in front.
    timer.current = window.setInterval(() => {
      const q = Math.min(1, (performance.now() - t0) / (POUR_T * 1000));
      setNow({ tray, q });
      if (q < 1) return;
      window.clearInterval(timer.current);
      const next = [...poured, tray];
      setNow(null);
      setPoured(next);
      play(tray === 'tiles' ? 'plop' : 'drip');
      if (next.length < TRAYS.length) return setSay(`${s.saw[tray]} ${s.more}`);
      setSay(s.saw[tray]);
      setStep('seen');
    }, 33);
  };
  const { drag, grab, chosen, setChosen } = useDrag<'can'>((_, x, y) => {
    const tray = TRAYS.find((k) => over(refs.current[k], x, y, 6));
    if (tray) return pour(tray);
    setBad(false);
    setSay(s.miss);
  });

  const tap = (tray: Tray) => {
    if (step === 'guess') {
      play('tap');
      setGuess(tray);
      setSay(fmt(s.guessed, { tray: s.the[tray] }));
      return setStep('pour');
    }
    if (step === 'pour') {
      // A tap is as good as a drag: the can goes to the tray by itself.
      setChosen(null);
      return pour(tray);
    }
    if (step !== 'ask') return;
    if (tray !== 'plants') {
      play('bad');
      setShake(tray);
      setBad(true);
      misses.current += 1;
      if (misses.current >= 2) setHelp(true);
      return setSay(misses.current >= 2 ? s.help2 : s.wrong2);
    }
    play('win');
    setBad(false);
    setHelp(false);
    setSay(s.right2);
    setStep('done');
  };
  /** After the third tray: was the guess right? And the question that is left. */
  const sumUp = () => {
    play(guess === 'tiles' ? 'good' : 'tap');
    setSay(`${guess === 'tiles' ? s.rightGuess : fmt(s.wrongGuess, { tray: s.the[guess ?? 'grass'] })} ${s.ask2}`);
    setStep('ask');
  };

  const canFree = step === 'pour' && !now;
  /** Whether a tap on a tray does something now: then the tray under the mouse lights up. */
  const live = step === 'guess' || step === 'ask' || canFree;
  /** While the can is dragged: the tray it would be poured on. */
  const under = drag ? TRAYS.find((k) => over(refs.current[k], drag.x, drag.y, 6)) : undefined;
  return (
    <div className="sci sci--town wsponge-pour">
      <header className="cp__head">
        <h2>{s.title}</h2>
        <button className="icon-btn" onClick={() => onDone(step === 'done')} aria-label={s.back}>
          ✕
        </button>
      </header>

      <p className={bad ? 'cp__say is-bad' : 'cp__say'} key={say}>
        {say}
      </p>

      <div className={['wsponge-pour__bench', `is-${step}`, live && !drag && 'is-live', under && 'has-over'].filter(Boolean).join(' ')}>
        {TRAYS.map((tray) => {
          const running = now?.tray === tray;
          const q = running ? now.q : poured.includes(tray) ? 1 : 0;
          return (
            <button
              key={tray}
              ref={(el) => void (refs.current[tray] = el)}
              className={['wsponge-pour__tray', shake === tray && 'is-shake', help && tray === 'plants' && 'is-hint', under === tray && 'is-over'].filter(Boolean).join(' ')}
              onClick={() => tap(tray)}
              data-to={canFree && tray === TRAYS.find((t) => !poured.includes(t)) ? '' : undefined}
              aria-label={s.names[tray]}
            >
              <TrayPic tray={tray} q={q} running={running} />
              {running && <Art id="watering-can" className={now.q < POURING ? 'wsponge-pour__pourer is-pouring' : 'wsponge-pour__pourer'} />}
              <span className="wsponge-pour__name">{s.names[tray]}</span>
              {guess === tray && <span className="wsponge-pour__flag">{s.mine}</span>}
            </button>
          );
        })}
      </div>

      {/* The watering can: drag it to a tray. */}
      <div className="wsponge-pour__shelf">
        {(step === 'guess' || step === 'pour') && (
          <button
            className={['wsponge-pour__can', !canFree && 'is-off', now && 'is-gone', drag && 'is-lifted', chosen && 'is-chosen', canFree && !drag && poured.length === 0 && 'is-beckon'].filter(Boolean).join(' ')}
            onPointerDown={canFree ? grab('can') : undefined}
            data-use={canFree ? 'can' : undefined}
            data-use-art="watering-can"
            aria-label={s.can}
          >
            <Art id="watering-can" />
          </button>
        )}
      </div>
      {drag && <Art id="watering-can" className="sci__ghost wsponge-pour__ghost" style={{ left: drag.x, top: drag.y }} />}

      {step === 'seen' && (
        <button className="btn btn--big btn--green btn--pulse sci__go" onClick={sumUp}>
          {s.next}
        </button>
      )}
      {step === 'done' && (
        <button className="btn btn--big btn--green btn--pulse sci__go" onClick={() => onDone(true)}>
          {s.done}
        </button>
      )}
      {debug && step !== 'done' && (
        <button
          className="btn btn--ghost cp__debug"
          onClick={() => {
            window.clearInterval(timer.current);
            setNow(null);
            setPoured(TRAYS);
            setGuess(guess ?? 'tiles');
            setSay(s.right2);
            setStep('done');
          }}
        >
          Debug: {spec.again ? 'again' : 'done'}
        </button>
      )}
    </div>
  );
}
