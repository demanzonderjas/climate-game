import { useMemo, useRef, useState } from 'react';
import { artUrl } from '../../components/Art';
import { fmt } from '../../i18n';
import { play } from '../../lib/sound';
import { girlsOf, type TurtleProbeSpec, type TurtleText } from './turtle';
import { Choices, choicesOf, Pic, Stage, useDrag, useFrames } from './TurtleKit';

// How warm is the nest? (job 9). Drag the probe thermometer onto the nest: it goes into the sand and the pointer
// on its dial swings round (the dial is shown big beside it). Read it: a mark for every degree, a number at every
// second (every fourth for older children). Then the ten hatchlings this warmth gives: the warmth of the sand
// decides boy or girl, and hot sand gives almost only girls.

type Props = { spec: TurtleProbeSpec; text: TurtleText['probe']; onDone: (ok: boolean) => void };

const MOUND = { x: 36, y: 84, w: 64, h: 30 };
const REST = { x: 94, y: 84 };
const PROBE_H = 46;
const PROBE_W = PROBE_H * (176 / 320);
/** Where the dial is on the probe's picture (from its top left, parts of its height), and the big dial. */
const HEAD = { x: 0.0, y: 0.215, r: 0.13 };
const DIAL = { x: 126, y: 42, r: 19 };
/** The dial's scale: from LO to HI degrees over 240 degrees of turn. */
const LO = 24;
const HI = 36;
const TURN = 240;
/** Where the row of ten hatchlings goes: under the dial. */
const ROW = { x: 72, y: 75 };
const angleOf = (deg: number) => -TURN / 2 + ((deg - LO) / (HI - LO)) * TURN;

export function TurtleProbe({ spec, text, onDone }: Props) {
  const young = spec.grade <= 1;
  const svg = useRef<SVGSVGElement>(null);
  const [phase, setPhase] = useState<'place' | 'sink' | 'read' | 'split'>('place');
  const [say, setSay] = useState(text.how);
  const [shake, setShake] = useState<number | null>(null);
  const [run, setRun] = useState(0);
  const choices = useMemo(() => choicesOf(spec.warmth, young ? [2, -2] : [1, -1]), [spec.warmth, young]);

  useFrames(phase === 'sink', (dt) => {
    setRun((r) => {
      const next = r + dt;
      if (next > 1.8) {
        setPhase('read');
        setSay(text.read);
      }
      return next;
    });
  });

  const { drag, picked, start, tap } = useDrag(svg, (_, at) => {
    if (phase !== 'place') return;
    if (Math.abs(at.x - MOUND.x) > MOUND.w / 2 + 4 || at.y < MOUND.y - MOUND.h - 30 || at.y > MOUND.y + 4) return;
    play('crunch');
    play('tick', { at: 0.5 });
    setRun(0);
    setPhase('sink');
  });

  const pick = (n: number) => {
    if (n !== spec.warmth) {
      play('hmm');
      setShake(n);
      setSay(text.wrong);
      window.setTimeout(() => setShake(null), 400);
      return;
    }
    play('good');
    const g = girlsOf(n);
    setSay(`${fmt(text.right, { n })} ${fmt(text.split, { n, g, b: 10 - g })} ${text.why}${spec.shade ? ` ${text.cool}` : ''}`);
    setPhase('split');
  };

  // In the sand: the probe sinks in, then its pointer swings to the warmth.
  const placed = phase !== 'place';
  const sink = Math.min(1, run / 0.6);
  const swing = Math.max(0, Math.min(1, (run - 0.5) / 1.1));
  const shown = LO + (spec.warmth - LO) * (1 - Math.exp(-swing * 4) * Math.cos(swing * 9));
  const needle = placed ? angleOf(shown) : angleOf(LO);
  const foot = placed ? { x: MOUND.x, y: MOUND.y - 16 + sink * 10 } : drag ? { x: drag.at.x, y: drag.at.y + PROBE_H * 0.3 } : REST;
  const head = { x: foot.x + HEAD.x * PROBE_H, y: foot.y - PROBE_H + HEAD.y * PROBE_H };
  const g = girlsOf(spec.warmth);
  const step = young ? 2 : 4;

  // The probe: lying ready, under the finger, or in the nest (the nest's sand in front of its spike).
  const probe = (
    <g className={!placed && !drag ? `tt__drag${picked ? ' tt__picked' : ''}` : 'tt__ghost'} onPointerDown={phase === 'place' ? start('probe') : undefined}>
      <Pic id="prikthermometer" x={foot.x} y={foot.y} h={PROBE_H} w={PROBE_W} />
      <line
        x1={head.x}
        y1={head.y}
        x2={head.x + Math.sin((needle * Math.PI) / 180) * PROBE_H * HEAD.r * 0.8}
        y2={head.y - Math.cos((needle * Math.PI) / 180) * PROBE_H * HEAD.r * 0.8}
        className="tt__needle"
        strokeWidth={0.6}
      />
    </g>
  );

  return (
    <div className="sci tt" style={{ backgroundImage: `url(${artUrl('schildpadstrand')})` }}>
      <header className="cp__head">
        <h2>{text.title}</h2>
        <button className="icon-btn" onClick={() => onDone(phase === 'split')} aria-label={text.back}>
          ✕
        </button>
      </header>
      <p className="cp__say" key={say}>
        {say}
      </p>
      <Stage svgRef={svg} onTap={tap}>
        {spec.shade && <Pic id="palm" x={MOUND.x - 30} y={MOUND.y + 2} h={70} />}
        {placed && probe}
        <Pic id="nestheuvel" x={MOUND.x} y={MOUND.y} h={MOUND.h} w={MOUND.w} />
        {!placed && probe}
        {/* The dial, big. */}
        {placed && (
          <g>
            <line x1={head.x + 3} y1={head.y} x2={DIAL.x - DIAL.r} y2={DIAL.y} className="tt__line" />
            <circle cx={DIAL.x} cy={DIAL.y} r={DIAL.r} className="tt__dial" />
            {Array.from({ length: HI - LO + 1 }, (_, k) => {
              const deg = LO + k;
              const a = (angleOf(deg) * Math.PI) / 180;
              const big = (deg - LO) % step === 0;
              const r1 = DIAL.r - (big ? 4 : 2.4);
              const r2 = DIAL.r - 0.8;
              return (
                <g key={deg}>
                  <line x1={DIAL.x + Math.sin(a) * r1} y1={DIAL.y - Math.cos(a) * r1} x2={DIAL.x + Math.sin(a) * r2} y2={DIAL.y - Math.cos(a) * r2} className={big ? 'tt__mark is-big' : 'tt__mark'} />
                  {big && (
                    <text x={DIAL.x + Math.sin(a) * (DIAL.r - 7.4)} y={DIAL.y - Math.cos(a) * (DIAL.r - 7.4)} className="tt__label" fontSize={3.4}>
                      {deg}
                    </text>
                  )}
                </g>
              );
            })}
            <text x={DIAL.x} y={DIAL.y + 9} className="tt__label" fontSize={3.4}>
              °C
            </text>
            <line x1={DIAL.x} y1={DIAL.y + 2} x2={DIAL.x + Math.sin((needle * Math.PI) / 180) * (DIAL.r - 3)} y2={DIAL.y - Math.cos((needle * Math.PI) / 180) * (DIAL.r - 3)} className="tt__needle" />
            <circle cx={DIAL.x} cy={DIAL.y} r={1.4} fill="#1f3350" />
          </g>
        )}
        {/* Ten hatchlings from this nest: the girls, then the boys. */}
        {phase === 'split' && (
          <g>
            {Array.from({ length: 10 }, (_, k) => {
              const girl = k < g;
              const x = ROW.x + k * 7.6 + (girl ? 0 : 5);
              return (
                <g key={k}>
                  <circle cx={x} cy={ROW.y} r={3.6} className={girl ? 'tt__girl' : 'tt__boy'} />
                  <image href={artUrl('schildpadje')} x={x - 3.2} y={ROW.y - 3.2} width={6.4} height={6.4} />
                </g>
              );
            })}
            {g > 0 && (
              <text x={ROW.x + ((g - 1) * 7.6) / 2} y={ROW.y + 7.6} className="tt__label tt__label--light" fontSize={3.4}>
                {g} {g === 1 ? text.girl : text.girls}
              </text>
            )}
            {g < 10 && (
              <text x={ROW.x + 5 + ((g + 9) * 7.6) / 2} y={ROW.y + 7.6} className="tt__label tt__label--light" fontSize={3.4}>
                {10 - g} {g === 9 ? text.boy : text.boys}
              </text>
            )}
          </g>
        )}
      </Stage>
      {phase === 'read' && <Choices list={choices} shake={shake} pick={pick} />}
      {phase === 'split' && (
        <button className="btn btn--big btn--green btn--pulse sci__go" onClick={() => onDone(true)}>
          {text.done}
        </button>
      )}
    </div>
  );
}
