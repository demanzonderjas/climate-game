import { useEffect, useMemo, useState } from 'react';
import { Art } from '../../components/Art';
import { fmt } from '../../i18n';
import { play } from '../../lib/sound';
import type { ScaleSpec } from './nets';
import type { ScaleText } from './types';
import './reef.css';

// The harbour scales (job 2): the net you towed in hangs on the hook, the pointer swings round and settles.
// Read the dial: a mark for every kilo, a number at every five. For the youngest the nets weigh 5, 10 and
// 15 kilos (on a number); older children read between the numbers. After the last net: how much did all
// three weigh together? So the child feels how much lost net there is, from just one lagoon.
//
// The dial is drawn over the picture's own dial (its face, marks and pointer), because it has to move.

type Props = { spec: ScaleSpec; text: ScaleText; onDone: (ok: boolean) => void };

/** Where the dial is on the picture (havenschaal, 420 × 420), and how big; the hook the net hangs on. */
const DIAL = { x: 168, y: 198, r: 75 };
const HOOK = { x: 152, y: 392 };
/** A full turn of the pointer: twenty kilos. */
const FULL = 20;

function choicesFor(right: number, step: number, max: number): number[] {
  const set = new Set([right]);
  for (const d of [step, -step, step * 2, -step * 2]) {
    if (set.size >= 3) break;
    const v = right + d;
    if (v > 0 && v <= max) set.add(v);
  }
  return [...set].sort((a, b) => a - b);
}

export function NetScale({ spec, text, onDone }: Props) {
  const last = spec.net >= 2;
  const [phase, setPhase] = useState<'swing' | 'read' | 'sum' | 'done'>('swing');
  const [shake, setShake] = useState<number | null>(null);
  const [say, setSay] = useState(text.read);
  const [angle, setAngle] = useState(0);
  const young = spec.grade <= 1;
  const readChoices = useMemo(() => choicesFor(spec.kilos, young ? 5 : 2, FULL), [spec.kilos, young]);
  const all = [...spec.before, spec.kilos];
  const total = all.reduce((a, b) => a + b, 0);
  const sumChoices = useMemo(() => choicesFor(total, young ? 5 : 3, 60), [total, young]);

  // The pointer swings past and settles on the weight.
  useEffect(() => {
    play('clank');
    play('creak', { at: 0.1, dur: 1 });
    let raf = 0;
    const t0 = performance.now();
    const to = (spec.kilos / FULL) * 360;
    const frame = (now: number) => {
      const q = (now - t0) / 1600;
      const settle = 1 - Math.exp(-q * 4) * Math.cos(q * 11);
      setAngle(to * Math.min(1.2, settle));
      if (q < 1.2) raf = requestAnimationFrame(frame);
      else {
        setAngle(to);
        setPhase('read');
      }
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [spec.kilos]);

  const pick = (n: number) => {
    if (phase === 'read') {
      if (n !== spec.kilos) {
        play('hmm');
        setShake(n);
        setSay(text.wrong);
        window.setTimeout(() => setShake(null), 400);
        return;
      }
      play('good');
      if (last) {
        setSay(`${fmt(text.right, { n })} ${fmt(text.sum, { a: all[0], b: all[1], c: all[2] })}`);
        setPhase('sum');
      } else {
        setSay(`${fmt(text.right, { n })} ${text.more}`);
        setPhase('done');
      }
      return;
    }
    if (phase === 'sum') {
      if (n !== total) {
        play('hmm');
        setShake(n);
        setSay(fmt(text.sumWrong, { a: all[0], b: all[1], c: all[2] }));
        window.setTimeout(() => setShake(null), 400);
        return;
      }
      play('win');
      setSay(`${fmt(text.sumRight, { n })} ${text.done}`);
      setPhase('done');
    }
  };

  const marks = Array.from({ length: FULL }, (_, k) => k);
  const choices = phase === 'sum' ? sumChoices : readChoices;

  return (
    <div className="sci sci--harbour ns">
      <header className="cp__head">
        <h2>{text.title}</h2>
        <button className="icon-btn" onClick={() => onDone(phase === 'done')} aria-label={text.back}>
          ✕
        </button>
      </header>
      <p className="cp__say" key={say}>
        {say}
      </p>
      <div className="ns__frame">
        <Art id="havenschaal" className="ns__scale" />
        <svg className="ns__dial" viewBox="0 0 420 420">
          <circle cx={DIAL.x} cy={DIAL.y} r={DIAL.r} className="ns__face" />
          {marks.map((k) => {
            const a = (k / FULL) * Math.PI * 2;
            const big = k % 5 === 0;
            const r1 = DIAL.r - (big ? 16 : 9);
            const r2 = DIAL.r - 3;
            return (
              <g key={k}>
                <line x1={DIAL.x + Math.sin(a) * r1} y1={DIAL.y - Math.cos(a) * r1} x2={DIAL.x + Math.sin(a) * r2} y2={DIAL.y - Math.cos(a) * r2} className={big ? 'ns__mark is-big' : 'ns__mark'} />
                {big && (
                  <text x={DIAL.x + Math.sin(a) * (DIAL.r - 30)} y={DIAL.y - Math.cos(a) * (DIAL.r - 30) + 7} className="ns__num">
                    {k}
                  </text>
                )}
              </g>
            );
          })}
          <text x={DIAL.x} y={DIAL.y + 34} className="ns__unit">
            {text.kg}
          </text>
          <g transform={`rotate(${angle} ${DIAL.x} ${DIAL.y})`}>
            <line x1={DIAL.x} y1={DIAL.y + 10} x2={DIAL.x} y2={DIAL.y - DIAL.r + 12} className="ns__needle" />
          </g>
          <circle cx={DIAL.x} cy={DIAL.y} r={6} className="ns__pin" />
        </svg>
        <div className="ns__net" style={{ left: `${(HOOK.x / 420) * 100}%`, top: `${(HOOK.y / 420) * 100}%` }}>
          <Art id="net" />
        </div>
      </div>
      {(phase === 'read' || phase === 'sum') && (
        <div className="sr__choices">
          {choices.map((n) => (
            <button key={n} className={shake === n ? 'sr__choice is-shake' : 'sr__choice'} onClick={() => pick(n)}>
              {n}
            </button>
          ))}
        </div>
      )}
      {phase === 'done' && (
        <button className="btn btn--big btn--green btn--pulse sci__go" onClick={() => onDone(true)}>
          {text.back}
        </button>
      )}
    </div>
  );
}
