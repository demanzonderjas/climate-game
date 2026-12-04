import { useMemo, useRef, useState } from 'react';
import { artUrl } from '../../components/Art';
import { fmt } from '../../i18n';
import { play } from '../../lib/sound';
import type { TurtleTideSpec, TurtleText } from './turtle';
import { Pic, Stage, useDrag, useFrames, VW, type Pt } from './TurtleKit';

// Marking the tide line (job 9). The turtle beach from above, the sea at the top. Four waves come up the beach,
// each a little further or less far; where each one came, it leaves a line of seaweed (for the youngest only the
// highest wave does). Then drag the three sticks onto the highest line: that is how far the sea comes now.
// Three nests lie below it: the highest wave ran right over them. At the end the line of long ago is shown too,
// lower down: the sea has risen (the ice of IJseiland), and the beach got narrower.

type Props = { spec: TurtleTideSpec; text: TurtleText['tide']; onDone: (ok: boolean) => void };

/** Where the sea's edge lies when calm, how long a wave takes (s), and where the line of long ago was. */
const CALM = 25;
const WAVE = 3;
const PAST = 31;
/** The nests that lie too low. */
const NESTS: Pt[] = [{ x: 38, y: 50 }, { x: 84, y: 48 }, { x: 124, y: 51 }];
/** Where the sticks lie before they are placed. */
const TRAY: Pt[] = [{ x: 136, y: 86 }, { x: 144, y: 86 }, { x: 152, y: 86 }];

/** The wavy edge of the water at this height, as a path from the top of the stage down to it. */
function waterPath(edge: number, t: number): string {
  let d = `M -2 -2 L ${VW + 2} -2 `;
  for (let x = VW + 2; x >= -2; x -= 4) {
    const y = edge + Math.sin(x * 0.11 + t * 1.6) * 1.2 + Math.sin(x * 0.043 - t) * 1.5;
    d += `L ${x} ${y.toFixed(2)} `;
  }
  return `${d}Z`;
}

/** A line of seaweed along the beach at this height. */
function weedPath(y: number, seed: number): string {
  let d = '';
  for (let x = 2; x <= VW - 2; x += 3) d += `${x === 2 ? 'M' : 'L'} ${x} ${(y + Math.sin(x * 0.21 + seed) * 0.9).toFixed(2)} `;
  return d;
}

export function TurtleTide({ spec, text, onDone }: Props) {
  const young = spec.grade <= 1;
  // How far each wave comes up the beach; the third is the highest (it reaches the nests).
  const tops = useMemo(() => [34, 44, 55, 40], []);
  const highest = Math.max(...tops);
  const tol = young ? 4 : 2.6;
  const svg = useRef<SVGSVGElement>(null);
  const [phase, setPhase] = useState<'watch' | 'mark' | 'show'>('watch');
  const [say, setSay] = useState(text.watch);
  const [lines, setLines] = useState<number[]>([]);
  const [sticks, setSticks] = useState<(Pt | null)[]>([null, null, null]);
  const [bounce, setBounce] = useState(-1);
  const [now, setNow] = useState(0);
  const splashed = useRef(-1);

  // The waves come up and go back; each leaves its line where it turned.
  useFrames(true, (_, t) => {
    setNow(t);
    if (phase !== 'watch') return;
    const k = Math.floor(t / WAVE);
    const local = (t % WAVE) / WAVE;
    if (k < tops.length && local > 0.5 && !lines.includes(k)) {
      setLines((l) => [...l, k]);
      if (tops[k] === highest && splashed.current !== k) {
        splashed.current = k;
        play('splash', { vol: 0.5 });
      } else play('slosh', { vol: 0.5 });
    }
    if (k >= tops.length) {
      setPhase('mark');
      setSay(text.mark);
      play('tap');
    }
  });

  const k = Math.floor(now / WAVE);
  const local = (now % WAVE) / WAVE;
  const edge = phase === 'watch' && k < tops.length ? CALM + (tops[k] - CALM) * Math.sin(local * Math.PI) ** 1.4 : CALM + Math.sin(now * 0.8) * 1.5;

  const { drag, picked, start, tap } = useDrag(svg, (id, at) => {
    const i = Number(id);
    if (phase !== 'mark' || sticks[i]) return;
    // Only on the beach counts; dropped elsewhere it goes back.
    if (at.y < 20 || at.y > 84 || at.x < 4 || at.x > VW - 4) return;
    if (Math.abs(at.y - highest) > tol) {
      play('hmm');
      setSay(at.y < highest ? text.tooLow : text.tooHigh);
      setBounce(i);
      window.setTimeout(() => setBounce(-1), 400);
      return;
    }
    play('thud');
    const next = sticks.map((s, n) => (n === i ? { x: at.x, y: highest } : s));
    setSticks(next);
    const left = next.filter((s) => !s).length;
    if (left) return setSay(fmt(text.placed, { n: left }));
    play('good', { at: 0.2 });
    // One thing at a time: the nests, then why, then what to do. Each its own card, or it does not fit.
    setSay(text.below);
    setPhase('show');
  });

  // What the card says after the sticks stand, page by page; the last page ends the screen.
  const after = [text.below, text.why, text.done];
  const ends = say === text.done;
  const shown = young ? lines.filter((n) => tops[n] === highest) : lines;

  return (
    <div className="sci tt" style={{ backgroundImage: `url(${artUrl('schildpadstrand')})` }}>
      <header className="cp__head">
        <h2>{text.title}</h2>
        <button className="icon-btn" onClick={() => onDone(phase === 'show')} aria-label={text.back}>
          ✕
        </button>
      </header>
      <p className="cp__say" key={say}>
        {say}
      </p>
      <Stage svgRef={svg} onTap={tap}>
        {/* The nests, under the water when a wave runs over them. */}
        {NESTS.map((n, i) => (
          <Pic key={i} id="nestheuvel" x={n.x} y={n.y + 3} h={7} w={14} />
        ))}
        {/* The lines of seaweed the waves left. */}
        {shown.map((n) => (
          <path key={n} d={weedPath(tops[n], n)} className={tops[n] === highest ? 'tt__weed' : 'tt__weed is-faint'} />
        ))}
        <path d={waterPath(edge, now)} fill="rgba(46, 118, 196, 0.72)" stroke="#fff" strokeWidth={0.9} strokeLinejoin="round" />
        {phase === 'show' && (
          <g>
            {/* The line of long ago comes with the why: the sea has risen since. */}
            {say !== text.below && (
              <>
                <path d={`M 2 ${PAST} L ${VW - 2} ${PAST}`} className="tt__line" />
                <text x={10} y={PAST - 2.6} className="tt__label tt__label--light" fontSize={3.6}>
                  {text.past}
                </text>
              </>
            )}
            <text x={10} y={highest + 3.4} className="tt__label tt__label--light" fontSize={3.6}>
              {text.now}
            </text>
            {NESTS.map((n, i) => (
              <ellipse key={i} cx={n.x} cy={n.y} rx={9} ry={5} className="tt__ring" />
            ))}
          </g>
        )}
        {/* The sticks: in the tray, or standing on the line. */}
        {sticks.map((s, i) => {
          if (s) return <Pic key={i} id="getijstok" x={s.x} y={s.y + 1} h={12} w={7} />;
          if (drag?.id === String(i)) return null;
          const at = TRAY[i];
          const cls = [phase === 'mark' ? 'tt__drag' : '', picked === String(i) ? 'tt__picked' : '', bounce === i ? 'tt__bounce' : ''].join(' ');
          return <Pic key={i} id="getijstok" x={at.x} y={at.y} h={12} w={7} className={cls} onPointerDown={phase === 'mark' ? start(String(i)) : undefined} />;
        })}
        {drag && <Pic id="getijstok" x={drag.at.x} y={drag.at.y + 1} h={12} w={7} className="tt__ghost" />}
      </Stage>
      {phase === 'show' && (
        <button className="btn btn--big btn--green btn--pulse sci__go" onClick={() => (ends ? onDone(true) : (play('tap'), setSay(after[after.indexOf(say) + 1])))}>
          {ends ? text.back : text.next}
        </button>
      )}
    </div>
  );
}
