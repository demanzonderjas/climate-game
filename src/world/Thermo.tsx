import './Thermo.css';
import { useState } from 'react';
import { artUrl } from '../components/Art';
import { fmt, useT } from '../i18n';
import { isles as NL } from '../i18n/nl-isles';
import { play } from '../lib/sound';

// The thermometer by IJseiland's station. Tap a time (when grandpa was little, when mum was little, now) and
// the red line rises to how cold the winter was here then. Each time you pick stays marked on the scale, so
// you see the line climb. The far north warms almost four times as fast as the world as a whole
// (winters on Svalbard went from about -16 to about -9 degrees since the 1970s).

type Props = { onDone: () => void };

type Era = 'opa' | 'mama' | 'nu';
const ERAS: { key: Era; t: number; year: number }[] = [
  { key: 'opa', t: -16, year: 1975 },
  { key: 'mama', t: -13, year: 2000 },
  { key: 'nu', t: -9, year: new Date().getFullYear() },
];
/** The scale on the tube. */
const LO = -25;
const HI = 5;
const at = (t: number) => ((t - LO) / (HI - LO)) * 100;
const deg = (t: number) => `${t < 0 ? '−' : t > 0 ? '+' : ''}${Math.abs(t)}°`;

export function Thermo({ onDone }: Props) {
  const t = useT();
  const s = (t.isles.ijs.ice ?? NL.ijs.ice!).thermo;
  const [seen, setSeen] = useState<Era[]>([]);
  const [now, setNow] = useState<Era | null>(null);
  const all = seen.length === ERAS.length;
  const d = ERAS[2].t - ERAS[0].t;
  const era = ERAS.find((e) => e.key === now);
  const level = era ? era.t : LO + 2;
  // The question at the start is a guess: the first time you pick says whether you guessed the coldest one.
  const guess = seen.length === 1 ? ` ${seen[0] === 'opa' ? s.guess.right : s.guess.other}` : '';
  const say = era ? `${fmt(s.eras[era.key].say, { t: deg(era.t).replace('°', '') })}${guess}` : s.intro;

  const pick = (e: (typeof ERAS)[number]) => {
    const next = seen.includes(e.key) ? seen : [...seen, e.key];
    // A tick that is higher the warmer it was.
    play('tick', { rate: 0.8 + (e.t - LO) / (HI - LO) });
    if (next.length === ERAS.length && !all) play('win', { at: 0.12 });
    setNow(e.key);
    setSeen(next);
  };

  return (
    <div className="sci sci--glacier th">
      <header className="cp__head">
        <h2>{s.title}</h2>
        <button className="icon-btn" onClick={onDone} aria-label={s.back}>
          ✕
        </button>
      </header>

      <p className="cp__say" key={`${say}${all}`}>
        {say}
        {/* What it all means stays next to the last thing you read, it does not replace it. */}
        {all && <strong className="th__fact">{fmt(s.done.join(' '), { d })}</strong>}
      </p>

      <div className="th__scene">
        <div className="th__board">
          <div className="th__scale">
            {/* A line for every degree, a number every 5. */}
            {Array.from({ length: HI - LO + 1 }, (_, i) => LO + i).map((v) => (
              <i key={v} className={v % 5 === 0 ? 'th__line is-five' : 'th__line'} style={{ bottom: `${at(v)}%` }} />
            ))}
            {Array.from({ length: (HI - LO) / 5 + 1 }, (_, i) => LO + i * 5).map((v) => (
              <span key={v} className={v === 0 ? 'th__tick is-zero' : 'th__tick'} style={{ bottom: `${at(v)}%` }}>
                {deg(v)}
              </span>
            ))}
            <div className="th__glass" />
            <div className="th__red" style={{ height: `calc(${at(level)}% + 8px)` }} />
            {all && (
              <div className="th__diff" style={{ bottom: `${at(ERAS[0].t)}%`, height: `${at(ERAS[2].t) - at(ERAS[0].t)}%` }}>
                <b>+{d}°</b>
              </div>
            )}
            {/* Every time you picked stays marked, so you see the line climb. */}
            {ERAS.filter((e) => seen.includes(e.key)).map((e) => (
              <span key={e.key} className={['th__mark', `is-${e.key}`, now === e.key && 'is-now'].filter(Boolean).join(' ')} style={{ bottom: `${at(e.t)}%` }}>
                {e.year}
              </span>
            ))}
          </div>
          <div className="th__bulb" />
        </div>
        <div className="th__side">
          {era && (
            <b key={era.key} className={`th__read is-${era.key}`}>
              {deg(era.t)}
            </b>
          )}
          <img className="th__bear" src={artUrl(now === 'nu' ? 'polarbear-sad' : now === 'opa' ? 'polarbear-happy' : 'polarbear')} alt="" draggable={false} />
        </div>
      </div>

      <div className="th__eras">
        {ERAS.map((e) => (
          <button key={e.key} className={['th__era', `is-${e.key}`, now === e.key && 'is-on', seen.includes(e.key) && 'is-seen'].filter(Boolean).join(' ')} onClick={() => pick(e)}>
            <b>{s.eras[e.key].label}</b>
            <span>{e.year}</span>
          </button>
        ))}
      </div>
      {all && (
        <button className="btn btn--big btn--green" onClick={onDone}>
          {s.close}
        </button>
      )}
    </div>
  );
}
