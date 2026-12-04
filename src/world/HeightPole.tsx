import './css/sr.css';
import './HeightPole.css';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Art } from '../components/Art';
import { fmt, useT } from '../i18n';
import { isles as NL } from '../i18n/nl-isles';
import { play } from '../lib/sound';
import { nearby } from '../lib/util';
import type { PoleSpec } from './waterland';

// The height pole on Waterland's square, in a cut through the land: the sea on the left, the dike, and the low
// street where you stand next to a striped pole. First you count the stripes up to your own head (every tap on
// the pole counts one stripe further), then the stripes from your head up to the blue sign: that is as high as
// the sea. After a second wrong number the stripes are counted for you. Then you see it: without the dike the
// street would be deep under water (you float up with it), and with the dike the sea stays behind it. Nothing
// moves on by a timer.
//
// The two pictures (public/art/dijk-droog.webp and dijk-weg.webp, 4:3) are the same place with and without
// the dike. You and the pole are laid over them; the numbers below say where the street and the sea are in
// the pictures, so the blue sign stands exactly as high as the water.

type Props = { spec: PoleSpec; onDone: (ok: boolean) => void; debug?: boolean };

/** The stripes on the pole, the one your head reaches, the one the sea reaches, and how high the dike is. */
const STRIPES = 10;
const HEAD = 3;
const SEA = 7;
/** In the pictures, as a part of their height from the top: the street and the surface of the sea. */
const STREET_Y = 0.798;
const SEA_Y = 0.424;
/** Where on the street you and the pole stand, as a part of the pictures' width. */
const POLE_X = 0.705;
const KID_X = 0.632;

type Step = 'me' | 'sea' | 'ready' | 'flood' | 'dike';

export function HeightPole({ spec, onDone, debug }: Props) {
  const t = useT();
  const s = (t.isles.water.water ?? NL.water.water!).pole;
  const [step, setStep] = useState<Step>('me');
  const [counted, setCounted] = useState(0);
  const [say, setSay] = useState(s.count);
  const [bad, setBad] = useState(false);
  const [shake, setShake] = useState<number | null>(null);
  const misses = useRef(0);
  const counting = useRef(0);
  useEffect(() => () => window.clearInterval(counting.current), []);

  /** Counting from the ground to your head, then from your head to the sea. */
  const base = step === 'me' ? 0 : HEAD;
  const answer = step === 'me' ? HEAD : SEA - HEAD;
  const asking = step === 'me' || step === 'sea';
  const choices = useMemo(() => nearby(answer), [answer]);
  const vars = { n: HEAD, d: SEA - HEAD };

  const pick = (k: number) => {
    if (!asking) return;
    if (k !== answer) {
      play('bad');
      setShake(k);
      setBad(true);
      misses.current += 1;
      if (misses.current < 2) return setSay(step === 'me' ? s.wrong : s.seaWrong);
      // Wrong again: count the stripes together, a number on each.
      setSay(s.together);
      window.clearInterval(counting.current);
      let c = 0;
      setCounted(0);
      counting.current = window.setInterval(() => {
        c += 1;
        play('tick');
        setCounted(c);
        if (c >= answer) window.clearInterval(counting.current);
      }, 420);
      return;
    }
    window.clearInterval(counting.current);
    play('good');
    setBad(false);
    misses.current = 0;
    if (step === 'me') {
      setCounted(0);
      setSay(fmt(s.sea, vars));
      setStep('sea');
    } else {
      setCounted(answer);
      setSay(fmt(s.seaRight, vars));
      setStep('ready');
    }
  };
  useEffect(() => {
    if (shake === null) return;
    const id = window.setTimeout(() => setShake(null), 450);
    return () => window.clearTimeout(id);
  }, [shake]);

  /** A tap on the pole counts one stripe further; past the top it starts again. */
  const tapPole = () => {
    if (!asking) return;
    window.clearInterval(counting.current);
    play('tick');
    setCounted((c) => (c >= STRIPES - base ? 1 : c + 1));
  };
  const show = () => {
    // The sea comes in, and stands there.
    play('splash');
    play('slosh', { at: 0.35 });
    setSay(s.flood);
    setStep('flood');
  };
  const next = () => {
    // The dike holds.
    play('thump');
    play('win', { at: 0.15 });
    setSay(s.dike);
    setStep('dike');
  };

  const stripes = Array.from({ length: STRIPES }, (_, i) => i);
  /** The stripes that carry a number now: the ones counted, and your own once you know how tall you are. */
  const numberOf = (k: number) => (k >= base && k < base + counted ? k - base + 1 : 0);

  return (
    <div className="sci sci--town">
      <header className="cp__head">
        <h2>{s.title}</h2>
        <button className="icon-btn" onClick={() => onDone(step === 'dike')} aria-label={s.back}>
          ✕
        </button>
      </header>

      <p className={bad ? 'cp__say is-bad' : 'cp__say'} key={say}>
        {say}
      </p>

      <div
        className={`hp__frame is-${step}`}
        style={{
          ['--street' as string]: 1 - STREET_Y,
          ['--unit' as string]: (STREET_Y - SEA_Y) / SEA,
          ['--sea' as string]: SEA,
          ['--head' as string]: HEAD,
          ['--pole-x' as string]: POLE_X,
          ['--kid-x' as string]: KID_X,
        }}
      >
        <div className="hp__pic">
          <Art id="dijk-droog" className="hp__bg" />
          {/* Without the dike: the same street, as deep under water as the sea is high. */}
          <Art id="dijk-weg" className="hp__bg hp__bg--flood" />
          {/* As high as the sea: one line from the water to the blue sign. */}
          <i className="hp__level" />
          <span className="hp__name">{s.signs.dike}</span>
          <img className="hp__kid" src={spec.kid} alt="" draggable={false} />
          {/* While counting, the screen guide points at the pole to tap. */}
          <button className="hp__pole" onPointerDown={tapPole} disabled={!asking} aria-label={s.title} data-use={asking ? 'pole' : undefined}>
            <i className="hp__cap" />
            {[...stripes].reverse().map((k) => {
              const n = numberOf(k);
              return (
                <span
                  key={k}
                  className={['hp__stripe', k % 2 === 0 ? 'is-red' : 'is-white', n > 0 && 'is-counted', step !== 'me' && k < HEAD && 'is-mine', k < SEA && 'is-low']
                    .filter(Boolean)
                    .join(' ')}
                >
                  {n > 0 && <b key={n}>{n}</b>}
                </span>
              );
            })}
            <span className="hp__sign">
              <i />
              {s.signs.sea}
            </span>
          </button>
        </div>
      </div>

      {asking && (
        <div className="sr__choices">
          {choices.map((k) => (
            <button key={k} className={shake === k ? 'sr__choice is-shake' : 'sr__choice'} onClick={() => pick(k)}>
              {k}
            </button>
          ))}
        </div>
      )}
      {step === 'ready' && (
        <button className="btn btn--big btn--green btn--pulse sci__go" onClick={show}>
          {s.show}
        </button>
      )}
      {step === 'flood' && (
        <button className="btn btn--big btn--green btn--pulse sci__go" onClick={next}>
          {s.next}
        </button>
      )}
      {step === 'dike' && (
        <button className="btn btn--big btn--green btn--pulse sci__go" onClick={() => onDone(true)}>
          {s.done}
        </button>
      )}
      {debug && asking && (
        <button className="btn btn--ghost cp__debug" onClick={() => pick(answer)}>
          Debug: {answer}
        </button>
      )}
    </div>
  );
}
