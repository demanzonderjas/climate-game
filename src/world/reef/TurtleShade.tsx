import { useRef, useState } from 'react';
import { artUrl } from '../../components/Art';
import { play } from '../../lib/sound';
import { HOT, type TurtleShadeSpec, type TurtleText } from './turtle';
import { Pic, Stage, useDrag, type Pt } from './TurtleKit';

// Shade for the hot nests (job 9). The three moved nests, each with the warmth you measured. Drag palm-leaf
// shades from the pile onto the nests that are too hot (30 degrees or more): their sand cools down, and boys
// hatch there again too. A nest that is cool enough needs none: the shade goes back to the pile.

type Props = { spec: TurtleShadeSpec; text: TurtleText['shade']; onDone: (ok: boolean) => void };

const NESTS: Pt[] = [{ x: 34, y: 62 }, { x: 80, y: 66 }, { x: 124, y: 60 }];
const PILE: Pt = { x: 148, y: 86 };
/** How much cooler the sand is under the shade. */
const COOLER = 4;

export function TurtleShade({ spec, text, onDone }: Props) {
  const svg = useRef<SVGSVGElement>(null);
  const [shaded, setShaded] = useState<boolean[]>(() => NESTS.map(() => false));
  const [say, setSay] = useState(text.how);
  const [bounce, setBounce] = useState(false);
  const hot = (k: number) => spec.warmth[k] >= HOT;
  const done = NESTS.every((_, k) => !hot(k) || shaded[k]);

  const { drag, picked, start, tap } = useDrag(svg, (_, at) => {
    if (done) return;
    const k = NESTS.findIndex((n) => Math.abs(at.x - n.x) < 16 && Math.abs(at.y - (n.y - 4)) < 14);
    if (k < 0 || shaded[k]) return;
    if (!hot(k)) {
      play('hmm');
      setSay(text.cool);
      setBounce(true);
      window.setTimeout(() => setBounce(false), 400);
      return;
    }
    play('leaves');
    const next = shaded.map((s, n) => s || n === k);
    setShaded(next);
    if (NESTS.every((_, n) => !hot(n) || next[n])) {
      play('good', { at: 0.3 });
      setSay(text.done);
    } else setSay(text.placed);
  });

  return (
    <div className="sci tt" style={{ backgroundImage: `url(${artUrl('schildpadstrand')})` }}>
      <header className="cp__head">
        <h2>{text.title}</h2>
        <button className="icon-btn" onClick={() => onDone(done)} aria-label={text.back}>
          ✕
        </button>
      </header>
      <p className="cp__say" key={say}>
        {say}
      </p>
      <Stage svgRef={svg} onTap={tap}>
        <Pic id="palm" x={NESTS[0].x - 24} y={NESTS[0].y + 6} h={66} />
        {NESTS.map((n, k) => {
          const deg = spec.warmth[k] - (shaded[k] ? COOLER : 0);
          const red = deg >= HOT;
          return (
            <g key={k}>
              <Pic id="nestheuvel" x={n.x} y={n.y + 4} h={12} w={28} />
              {shaded[k] && <Pic id="palmscherm" x={n.x} y={n.y + 8} h={24} w={30} />}
              <rect x={n.x - 9} y={n.y - 19} width={18} height={8} rx={4} className={red ? 'tt__tag is-hot' : 'tt__tag'} />
              <text x={n.x} y={n.y - 14.8} className="tt__label" fontSize={4.6}>
                {deg}°
              </text>
              {red && (
                <text x={n.x} y={n.y - 22.5} className="tt__label tt__label--light" fontSize={3.4}>
                  {text.hot}
                </text>
              )}
            </g>
          );
        })}
        {/* The pile of shades: always one more on top to drag. */}
        {!done && (
          <g>
            <Pic id="palmscherm" x={PILE.x + 3} y={PILE.y - 2} h={18} w={22} />
            {drag ? null : (
              <Pic id="palmscherm" x={PILE.x} y={PILE.y} h={18} w={22} className={`tt__drag${picked ? ' tt__picked' : ''}${bounce ? ' tt__bounce' : ''}`} onPointerDown={start('shade')} />
            )}
          </g>
        )}
        {drag && <Pic id="palmscherm" x={drag.at.x} y={drag.at.y + 9} h={22} w={28} className="tt__ghost" />}
      </Stage>
      {done && (
        <button className="btn btn--big btn--green btn--pulse sci__go" onClick={() => onDone(true)}>
          {text.back}
        </button>
      )}
    </div>
  );
}
