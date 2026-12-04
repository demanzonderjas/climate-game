import { useRef, useState } from 'react';
import { artUrl } from '../../components/Art';
import { fmt } from '../../i18n';
import { play } from '../../lib/sound';
import type { ChartSpec, WarmText } from './warm';
import { deg } from './WarmBuoy';
import './warm.css';

// Lani's chart (job 6, warm): the five numbers read at the buoys become bars. Drag each bar up (or down) until it
// reaches its number; it snaps to the marks and turns green when it is right. The coral's line runs across the
// chart: then count the bars that reach over it. Lani ends with what the other islands did for the sea.

type Props = { spec: ChartSpec; text: WarmText['chart']; onDone: (ok: boolean) => void; debug?: boolean };

/** The chart in its own units: degrees LOW to HIGH from the foot (Y0) to the top (Y1), five columns. */
const LOW = 26;
const HIGH = 34;
const VW = 600;
const VH = 400;
const Y0 = 340;
const Y1 = 40;
const X0 = 90;
const COL = 100;
const BAR = 58;
const yOf = (v: number) => Y0 - ((v - LOW) / (HIGH - LOW)) * (Y0 - Y1);

export function WarmChart({ spec, text, onDone, debug }: Props) {
  const n = spec.values.length;
  const [bars, setBars] = useState<number[]>(() => spec.values.map(() => LOW + spec.step * 2));
  const [held, setHeld] = useState(-1);
  const [phase, setPhase] = useState<'set' | 'ask' | 'done'>('set');
  const [say, setSay] = useState(text.how);
  const [shake, setShake] = useState<number | null>(null);
  const board = useRef<SVGSVGElement>(null);
  const above = spec.values.filter((v) => v > spec.line).length;
  const ok = bars.map((b, i) => Math.abs(b - spec.values[i]) < 1e-6);

  /** The value at a point of the screen, snapped to the marks. */
  const valueAt = (clientY: number) => {
    const r = board.current!.getBoundingClientRect();
    const y = ((clientY - r.top) / r.height) * VH;
    const v = LOW + ((Y0 - y) / (Y0 - Y1)) * (HIGH - LOW);
    return Math.max(LOW, Math.min(HIGH, Math.round(v / spec.step) * spec.step));
  };
  const grab = (i: number) => (e: React.PointerEvent) => {
    if (phase !== 'set' || ok[i]) return;
    e.preventDefault();
    try {
      (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
    } catch {
      // The pointer is gone already.
    }
    setHeld(i);
    move(i, e.clientY);
  };
  const move = (i: number, clientY: number) => {
    const v = valueAt(clientY);
    if (bars[i] === v) return;
    play('tick', { vol: 0.4 });
    setBars((b) => b.map((x, k) => (k === i ? v : x)));
  };
  const release = () => {
    const i = held;
    setHeld(-1);
    if (i < 0) return;
    if (Math.abs(bars[i] - spec.values[i]) < 1e-6) {
      play('good');
      const left = ok.filter((x, k) => !x && k !== i).length;
      if (!left) {
        play('write', { at: 0.2 });
        setPhase('ask');
        setSay(text.ask);
      } else setSay(fmt(text.set, { n: left }));
    } else play('hmm', { vol: 0.5 });
  };

  const answer = (k: number) => {
    if (k !== above) {
      play('hmm');
      setShake(k);
      setSay(text.wrong);
      window.setTimeout(() => setShake(null), 400);
      return;
    }
    play('win');
    setPhase('done');
    setSay(`${fmt(text.right, { n: above })} ${spec.cooler ? text.cooler : text.warmer}`);
  };

  const ticks: number[] = [];
  for (let d = LOW; d <= HIGH; d += 1) ticks.push(d);

  return (
    <div className="sci wm wm-chart" style={{ backgroundImage: `url(${artUrl('riflab-warm')})` }}>
      <header className="cp__head">
        <h2>{text.title}</h2>
        <button className="icon-btn" onClick={() => onDone(phase === 'done')} aria-label={text.back}>
          ✕
        </button>
      </header>
      <p className="cp__say" key={say}>
        {say}
      </p>
      <div className="wm__stage">
        <div className="wm-chart__board">
          <svg ref={board} viewBox={`0 0 ${VW} ${VH}`} onPointerMove={(e) => held >= 0 && move(held, e.clientY)} onPointerUp={release} onPointerCancel={release}>
            {ticks.map((d) => (
              <g key={d}>
                <line x1={X0 - 10} x2={X0 + COL * n} y1={yOf(d)} y2={yOf(d)} className="wm-chart__grid" />
                <text x={X0 - 16} y={yOf(d)} className="wm-chart__num">
                  {d}
                </text>
              </g>
            ))}
            {bars.map((b, i) => {
              const x = X0 + COL * i + (COL - BAR) / 2;
              return (
                <g key={i}>
                  <rect x={x - 18} y={Y1 - 20} width={BAR + 36} height={Y0 - Y1 + 20} className="wm-chart__col" onPointerDown={grab(i)} />
                  <rect x={x} y={yOf(b)} width={BAR} height={Math.max(0, Y0 - yOf(b))} rx={6} className={['wm-chart__bar', ok[i] && 'is-right', held === i && 'is-held'].filter(Boolean).join(' ')} onPointerDown={grab(i)} />
                  <text x={x + BAR / 2} y={Y0 + 30} className="wm-chart__want">
                    {deg(spec.values[i])}
                  </text>
                  <image href={artUrl('duikboei')} x={x + BAR / 2 - 16} y={Y0 + 34} width={32} height={32} />
                </g>
              );
            })}
            <line x1={X0 - 10} x2={X0 + COL * n + 10} y1={yOf(spec.line)} y2={yOf(spec.line)} className="wm-chart__line" />
            <text x={X0 + COL * n + 8} y={yOf(spec.line) - 10} className="wm-chart__label">
              {text.line}
            </text>
          </svg>
        </div>
      </div>
      {phase === 'ask' && (
        <div className="sr__choices">
          {[0, 1, 2, 3, 4, 5].map((k) => (
            <button key={k} className={shake === k ? 'sr__choice is-shake' : 'sr__choice'} onClick={() => answer(k)}>
              {k}
            </button>
          ))}
        </div>
      )}
      {phase === 'done' && (
        <button className="btn btn--big btn--green btn--pulse sci__go" onClick={() => onDone(true)}>
          {text.done}
        </button>
      )}
      {debug && phase === 'set' && (
        <button
          className="btn btn--ghost cp__debug"
          onClick={() => {
            setBars([...spec.values]);
            setPhase('ask');
            setSay(text.ask);
          }}
        >
          Debug: bars
        </button>
      )}
    </div>
  );
}
