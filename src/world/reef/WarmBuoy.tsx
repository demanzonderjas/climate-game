import { useEffect, useMemo, useState } from 'react';
import { Art, artUrl } from '../../components/Art';
import { fmt } from '../../i18n';
import { play } from '../../lib/sound';
import type { BuoySpec, WarmText } from './warm';
import './warm.css';

// Read a thermometer against a line (job 6, warm): at a buoy of the snorkel trail a thermometer hangs in the
// water. The red rises and settles; read where it stops on the scale and pick the number. The coral's line is
// marked across it: is this buoy above it? Whole degrees for the youngest, half degrees for the others.

type Props = { spec: BuoySpec; text: WarmText['buoy']; onDone: (ok: boolean) => void; debug?: boolean };

/** The scale on the thermometer: from LOW to HIGH degrees, over the tube of the picture (thermometer-leeg). */
const LOW = 26;
const HIGH = 34;
/**
 * The picture (thermometer-leeg, 320 px), measured, in percent: the inside of the tube runs from 45 to 54.7
 * across; the scale goes where the picture's own marks were (from 55 up to 18.75); the bulb's red starts below
 * 58. The light glass right of the tube (where the marks were) is `GLASS`; the glass's outer edge is at 66.5.
 */
const TUBE = { x: 45, w: 9.7, bottom: 55, top: 18.75 };
const GLASS = { x: 57.4, w: 6, top: 17, bottom: 56.5, fill: '#f8f4dc' };
/** Where the numbers go: outside the glass, on the water. */
const NUM_X = 69;
const RED = '#e8322b';

/** Degrees as a child writes them: a half as ½. */
export const deg = (v: number) => (v % 1 ? `${Math.floor(v)}½` : `${v}`);

export const thermY = (v: number) => TUBE.bottom - ((v - LOW) / (HIGH - LOW)) * (TUBE.bottom - TUBE.top);

/** The numbers to choose from: the right one and its neighbours. */
function choicesFor(right: number, step: number): number[] {
  const set = new Set([right]);
  for (const d of [step, -step, 2 * step, -2 * step]) {
    if (set.size >= 3) break;
    const v = right + d;
    if (v >= LOW && v <= HIGH) set.add(v);
  }
  return [...set].sort((a, b) => a - b);
}

/** The thermometer with its scale and the coral's line, filled to `v` degrees. */
export function WarmTherm({ v, step, line, lineText }: { v: number; step: number; line: number; lineText?: string }) {
  const marks = useMemo(() => {
    const out: number[] = [];
    for (let d = LOW; d <= HIGH + 1e-6; d += step) out.push(Math.round(d * 10) / 10);
    return out;
  }, [step]);
  const y = thermY(Math.max(LOW - 0.6, v));
  return (
    <div className="wm-therm">
      <Art id="thermometer-leeg" />
      <svg viewBox="0 0 100 100">
        {/* The picture's own marks are painted over: this scale is the one to read. */}
        <rect x={GLASS.x} y={GLASS.top} width={GLASS.w} height={GLASS.bottom - GLASS.top} fill={GLASS.fill} />
        {/* The red fills the tube from wall to wall and runs on into the bulb: round on top only. */}
        <rect x={TUBE.x} y={y} width={TUBE.w} height={Math.max(0, 59 - y)} rx={TUBE.w / 2} fill={RED} />
        <rect x={TUBE.x} y={Math.min(59, y + TUBE.w / 2)} width={TUBE.w} height={Math.max(0, 61 - Math.min(59, y + TUBE.w / 2))} fill={RED} />
        {marks.map((d) => {
          const big = d % 2 === 0;
          const whole = d % 1 === 0;
          return (
            <g key={d}>
              <line x1={57.6} x2={big ? 63 : whole ? 61.2 : 59.8} y1={thermY(d)} y2={thermY(d)} className={big ? 'wm-therm__mark is-big' : 'wm-therm__mark'} />
              {big && (
                <text x={NUM_X} y={thermY(d)} className="wm-therm__num">
                  {d}
                </text>
              )}
            </g>
          );
        })}
        {/* The coral's line: across the glass, and on past the numbers to its tag. */}
        <line x1={44} x2={66} y1={thermY(line)} y2={thermY(line)} className="wm-line" />
        {lineText && <line x1={77} x2={80} y1={thermY(line)} y2={thermY(line)} className="wm-line wm-line--right" />}
        {/* Upright on a phone the tag hangs left of the tube (warm.css): the line leads there instead. */}
        {lineText && <line x1={40} x2={44} y1={thermY(line)} y2={thermY(line)} className="wm-line wm-line--left" />}
      </svg>
      {lineText && (
        <span className="wm-therm__line-tag" style={{ top: `${thermY(line)}%` }}>
          <Art id="koraal" />
          <span className="wm__tag">{lineText}</span>
        </span>
      )}
    </div>
  );
}

export function WarmBuoy({ spec, text, onDone, debug }: Props) {
  const [v, setV] = useState(LOW - 0.6);
  const [ready, setReady] = useState(false);
  const [right, setRight] = useState(false);
  const [shake, setShake] = useState<number | null>(null);
  const [say, setSay] = useState(text.how);
  const choices = useMemo(() => choicesFor(spec.value, spec.step), [spec.value, spec.step]);

  // The red climbs from the bulb and settles on the warmth of the water.
  useEffect(() => {
    play('slosh');
    // A timer rather than animation frames: it keeps going in a tab that is not in front.
    const t0 = performance.now();
    const from = LOW - 0.6;
    const id = window.setInterval(() => {
      const q = Math.min(1, (performance.now() - t0) / 1800);
      const e = 1 - (1 - q) ** 3;
      setV(from + (spec.value - from) * e);
      if (q >= 1) {
        window.clearInterval(id);
        setReady(true);
      }
    }, 33);
    return () => window.clearInterval(id);
  }, [spec.value]);

  const pick = (n: number) => {
    if (right) return;
    if (n !== spec.value) {
      play('hmm');
      setShake(n);
      setSay(text.wrong);
      window.setTimeout(() => setShake(null), 400);
      return;
    }
    play('good');
    if (spec.value > spec.line) play('hmm', { at: 0.5, vol: 0.5 });
    setRight(true);
    setSay(fmt(spec.value > spec.line ? text.above : spec.value < spec.line ? text.below : text.on, { n: deg(spec.value) }));
  };

  return (
    <div className="sci wm wm-buoy" style={{ backgroundImage: `url(${artUrl('boei-zee')})` }}>
      <header className="cp__head">
        <h2>{text.title}</h2>
        <button className="icon-btn" onClick={() => onDone(right)} aria-label={text.back}>
          ✕
        </button>
      </header>
      <p className="cp__say" key={say}>
        {say}
      </p>
      <div className="wm__stage">
        <div className="wm-buoy__hang">
          <Art id="duikboei" className="wm-buoy__buoy" />
          <i className="wm-buoy__rope" />
          <WarmTherm v={v} step={spec.step} line={spec.line} lineText={text.line} />
        </div>
      </div>
      {ready && !right && (
        <div className="sr__choices">
          {choices.map((n) => (
            <button key={n} className={shake === n ? 'sr__choice is-shake' : 'sr__choice'} onClick={() => pick(n)}>
              {deg(n)}
            </button>
          ))}
        </div>
      )}
      {right && (
        <button className="btn btn--big btn--green btn--pulse sci__go" onClick={() => onDone(true)}>
          {text.done}
        </button>
      )}
      {debug && !right && (
        <button className="btn btn--ghost cp__debug" onClick={() => pick(spec.value)}>
          Debug: {spec.value}
        </button>
      )}
    </div>
  );
}
