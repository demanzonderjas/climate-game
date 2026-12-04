import './css/sr.css';
import { useEffect, useMemo, useRef, useState } from 'react';
import { fmt, getLocale, useT } from '../i18n';
import { isles as NL } from '../i18n/nl-isles';
import { play } from '../lib/sound';
import { nearby } from '../lib/util';
import type { StakeSpec } from './ice';

// Reading a melt stake on IJseiland's glacier. A pole with red and white stripes stands in the ice; count
// the stripes that stick out (tap them: each tap counts up to that stripe) and pick the number; after a second
// wrong number the stripes are counted for you, one by one. Then you see where the ice was a year ago: higher,
// so fewer stripes showed (the number stays on the line). Nothing moves on by a timer: "next" tells how much
// ice melted. Each stripe is half a metre.

type Props = { spec: StakeSpec; onDone: (read: boolean) => void; debug?: boolean };

/** Stripes that stay under the ice, seen through it. */
const BURIED = 2;

export function StakeRead({ spec, onDone, debug }: Props) {
  const t = useT();
  const s = (t.isles.ijs.ice ?? NL.ijs.ice!).stake;
  const { n, now, before } = spec;
  const d = now - before;
  const vars = { n, now, before, d, m: (d / 2).toLocaleString(getLocale()) };
  const [counted, setCounted] = useState(0);
  const [step, setStep] = useState<'count' | 'compare' | 'done'>('count');
  /** In `compare`: the "next" button is there (after a moment, or at once on a tap). */
  const [ready, setReady] = useState(false);
  /** Wrong numbers so far, and the timer that counts the stripes for you after the second. */
  const misses = useRef(0);
  const counting = useRef(0);
  useEffect(() => () => window.clearInterval(counting.current), []);
  const [say, setSay] = useState(s.count);
  const [bad, setBad] = useState(false);
  const [shake, setShake] = useState<number | null>(null);
  const choices = useMemo(() => nearby(now), [now]);

  const pick = (k: number) => {
    if (step !== 'count') return;
    if (k !== now) {
      play('bad');
      setShake(k);
      setBad(true);
      misses.current += 1;
      if (misses.current < 2) return setSay(s.wrong);
      // Wrong again: count the stripes together, from the bottom up, a number on each.
      setSay(s.together);
      window.clearInterval(counting.current);
      let c = 0;
      setCounted(0);
      counting.current = window.setInterval(() => {
        c += 1;
        play('tick', { rate: 1 + c * 0.03 });
        setCounted(c);
        if (c >= now) window.clearInterval(counting.current);
      }, 380);
      return;
    }
    window.clearInterval(counting.current);
    play('good');
    setCounted(now);
    setBad(false);
    // Right: where the ice was last year shows at once, and stays; how much melted comes on "next".
    setSay(`${fmt(s.right, vars)} ${fmt(s.before, vars)}`);
    setStep('compare');
  };
  // The "next" button comes after a moment, so the picture is looked at first; a tap brings it at once.
  useEffect(() => {
    if (step !== 'compare') return;
    const id = window.setTimeout(() => setReady(true), 2000);
    return () => window.clearTimeout(id);
  }, [step]);
  const next = () => {
    if (step !== 'compare') return;
    play('win');
    setSay(fmt(s.thinner, vars));
    setStep('done');
  };
  useEffect(() => {
    if (shake === null) return;
    const id = window.setTimeout(() => setShake(null), 450);
    return () => window.clearTimeout(id);
  }, [shake]);

  const tapStripe = (k: number) => {
    if (step !== 'count') return;
    window.clearInterval(counting.current);
    play('tick', { rate: 1 + (k + 1) * 0.03 });
    setCounted(k + 1);
  };

  // Stripes from the bottom: below 0 are under the ice.
  const stripes = Array.from({ length: now + BURIED }, (_, i) => i - BURIED);
  const showWas = step !== 'count';

  return (
    <div className="sci sci--glacier" onClick={() => step === 'compare' && setReady(true)}>
      <header className="cp__head">
        <h2>{fmt(s.title, vars)}</h2>
        <button className="icon-btn" onClick={() => onDone(step === 'done')} aria-label={s.back}>
          ✕
        </button>
      </header>

      <p className={bad ? 'cp__say is-bad' : 'cp__say'} key={say}>
        {say}
      </p>

      <div className="sr__scene" style={{ ['--rows' as string]: now + BURIED + 1.4 }}>
        <div className="sr__ice" />
        {/* Last year the ice reached up to here: the part in between has melted. */}
        {showWas && (
          <>
            <div className="sr__melt" style={{ height: `calc(var(--sh) * ${d})` }} />
            <div className="sr__was" style={{ bottom: `calc(var(--ice) + var(--sh) * ${d})` }}>
              <span>
                {t.isles.ijs.ice?.board.before ?? NL.ijs.ice!.board.before}: {before}
              </span>
            </div>
          </>
        )}
        <div className="sr__pole">
          <i className="sr__cap" />
          {[...stripes].reverse().map((k) => (
            <button
              key={k}
              className={['sr__stripe', k % 2 === 0 ? 'is-red' : 'is-white', k < 0 && 'is-under', k >= 0 && k < counted && 'is-counted'].filter(Boolean).join(' ')}
              onPointerDown={() => k >= 0 && tapStripe(k)}
              aria-label={k >= 0 ? String(k + 1) : undefined}
              disabled={k < 0}
              data-use={step === 'count' && counted === 0 && k === 0 ? 'stripe' : undefined}
            >
              {k >= 0 && k < counted && <b>{k + 1}</b>}
            </button>
          ))}
        </div>
        <div className="sr__front" />
      </div>

      {step === 'count' && (
        <div className="sr__choices">
          {choices.map((k) => (
            <button key={k} className={shake === k ? 'sr__choice is-shake' : 'sr__choice'} onClick={() => pick(k)}>
              {k}
            </button>
          ))}
        </div>
      )}
      {step === 'compare' && ready && (
        <button className="btn btn--big btn--green btn--pulse sci__go" onClick={next}>
          {s.next}
        </button>
      )}
      {step === 'done' && (
        <button className="btn btn--big btn--green btn--pulse sci__go" onClick={() => onDone(true)}>
          {s.write}
        </button>
      )}
      {debug && step === 'count' && (
        <button className="btn btn--ghost cp__debug" onClick={() => pick(now)}>
          Debug: {now}
        </button>
      )}
    </div>
  );
}
