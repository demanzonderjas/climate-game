import './css/sr.css';
import './css/mt.css';
import { useEffect, useMemo, useRef, useState } from 'react';
import { artUrl } from '../components/Art';
import { fmt, useT } from '../i18n';
import { isles as NL } from '../i18n/nl-isles';
import { play } from '../lib/sound';
import { nearby } from '../lib/util';
import type { MeterSpec } from './waterland';

// Reading an instrument at Waterland's weather station: the rain gauge (millimetres) or the thermometer in
// the weather hut (degrees; it remembers the warmest day of the week). A scale with a number at every ten and
// a small mark at every five. Look where the water or the red line stands and pick the number. Tapping a mark
// shows its number, for who cannot read between the tens yet; after a second wrong number the right mark
// blinks. The rain gauge is poured empty afterwards, ready for the next shower.

type Props = { spec: MeterSpec; onDone: (ok: boolean) => void; debug?: boolean };

/** The scale: from 0 to this, a mark at every `STEP`, a number at every second mark. */
const TOP = 40;
const STEP = 5;

export function Meter({ spec, onDone, debug }: Props) {
  const t = useT();
  const all = (t.isles.water.water ?? NL.water.water!).meter;
  const rain = spec.kind === 'rain';
  const s = rain ? all.rain : all.temp;
  const vars = { n: spec.value, usual: spec.usual };
  const [step, setStep] = useState<'read' | 'right' | 'emptied'>('read');
  const [say, setSay] = useState(s.ask);
  const [bad, setBad] = useState(false);
  const [shake, setShake] = useState<number | null>(null);
  /** The mark that was tapped: its number shows. */
  const [shown, setShown] = useState<number | null>(null);
  const [help, setHelp] = useState(false);
  const misses = useRef(0);
  const choices = useMemo(() => {
    const by = rain ? 10 : STEP;
    const three = nearby(spec.value, by, STEP);
    // Only numbers that stand on the scale.
    const over = Math.max(0, Math.ceil((three[2] - TOP) / by));
    return three.map((k) => k - over * by);
  }, [spec.value, rain]);

  const pick = (k: number) => {
    if (step !== 'read') return;
    if (k !== spec.value) {
      play('bad');
      setShake(k);
      setBad(true);
      setSay(all.wrong);
      misses.current += 1;
      if (misses.current >= 2) setHelp(true);
      return;
    }
    play('good');
    setBad(false);
    setHelp(false);
    setShown(spec.value);
    setSay(fmt(s.right, vars));
    setStep('right');
  };
  useEffect(() => {
    if (shake === null) return;
    const id = window.setTimeout(() => setShake(null), 450);
    return () => window.clearTimeout(id);
  }, [shake]);
  const empty = () => {
    play('pour', { dur: 0.8 });
    setShown(null);
    setSay(all.rain.emptied);
    setStep('emptied');
  };

  const marks = Array.from({ length: TOP / STEP + 1 }, (_, i) => i * STEP);
  const level = step === 'emptied' ? 0 : spec.value;
  const finished = rain ? step === 'emptied' : step === 'right';

  return (
    <div className="sci sci--meadow" style={{ backgroundImage: `url(${artUrl('weerweide')})` }}>
      <header className="cp__head">
        <h2>{s.title}</h2>
        <button className="icon-btn" onClick={() => onDone(step !== 'read')} aria-label={all.back}>
          ✕
        </button>
      </header>

      <p className={bad ? 'cp__say is-bad' : 'cp__say'} key={say}>
        {say}
      </p>

      {/* The instrument on its white board, out in Sami's weather meadow. */}
      <div className="mt__board">
      <div className={`mt__scene is-${spec.kind}`} style={{ ['--marks' as string]: marks.length - 1 }}>
        {rain && <i className="mt__funnel" />}
        <div className="mt__tube">
          <i className="mt__fill" style={{ height: `calc(var(--sh) * ${level / STEP})` }} />
        </div>
        {!rain && <i className="mt__bulb" />}
        <div className="mt__scale">
          {marks.map((m) => (
            <button
              key={m}
              className={['mt__mark', m % 10 === 0 && 'is-ten', shown === m && 'is-shown', help && m === spec.value && 'is-help'].filter(Boolean).join(' ')}
              style={{ bottom: `calc(var(--sh) * ${m / STEP})` }}
              onPointerDown={() => {
                if (step !== 'read') return;
                play('tick');
                setShown(m);
              }}
              aria-label={String(m)}
            >
              <i />
              {(m % 10 === 0 || shown === m) && <b>{m}</b>}
            </button>
          ))}
        </div>
        <span className="mt__unit">{s.unit}</span>
      </div>
      </div>

      {step === 'read' && (
        <div className="sr__choices">
          {choices.map((k) => (
            <button key={k} className={shake === k ? 'sr__choice is-shake' : 'sr__choice'} onClick={() => pick(k)}>
              {k}
            </button>
          ))}
        </div>
      )}
      {rain && step === 'right' && (
        <button className="btn btn--big btn--green btn--pulse sci__go" onClick={empty}>
          {all.rain.empty}
        </button>
      )}
      {finished && (
        <button className="btn btn--big btn--green btn--pulse sci__go" onClick={() => onDone(true)}>
          {all.done}
        </button>
      )}
      {debug && step === 'read' && (
        <button className="btn btn--ghost cp__debug" onClick={() => pick(spec.value)}>
          Debug: {spec.value}
        </button>
      )}
    </div>
  );
}
