import { useRef, useState } from 'react';
import { artUrl } from '../../components/Art';
import { play } from '../../lib/sound';
import type { TurtleText } from './turtle';
import { Pic, Stage, useDrag, useFrames, type Pt } from './TurtleKit';

// Light on the beach (job 9). Just-hatched turtles crawl to the brightest light they see; on a dark beach that is
// the moon on the sea. Here the village's three street lamps shine over the sand, and the little turtles crawl
// to them, away from the water. Drag a shield onto each lamp: it only shines down then. Once the last lamp has
// its shield, the turtles turn round and crawl down to the moonlit sea.

type Props = { text: TurtleText['lamps']; onDone: (ok: boolean) => void };

const LAMP_H = 46;
const LAMP_W = LAMP_H * (164 / 360);
const LAMPS = [30, 80, 130].map((x) => ({ x, y: 89 }));
/** The lamp's glass, where the shield goes and the light comes from. */
const headOf = (l: Pt) => ({ x: l.x, y: l.y - LAMP_H * 0.86 });
const PILE: Pt = { x: 150, y: 40 };
/** The moon's path on the sea. */
const MOON: Pt = { x: 84, y: 18 };
const KID = 6.4;

type Kid = { x: number; y: number; rot: number; gone: number };

function fresh(n: number): Kid[] {
  return Array.from({ length: n }, (_, k) => ({ x: 30 + ((k * 37) % 100), y: 38 + ((k * 13) % 14), rot: 0, gone: -1 }));
}

export function TurtleLamps({ text, onDone }: Props) {
  const svg = useRef<SVGSVGElement>(null);
  const [shield, setShield] = useState<boolean[]>(() => LAMPS.map(() => false));
  const [say, setSay] = useState(text.how);
  const [done, setDone] = useState(false);
  const kids = useRef<Kid[]>(fresh(7));
  const [, setTick] = useState(0);
  const all = shield.every(Boolean);

  useFrames(!done, (dt, t) => {
    const lit = LAMPS.filter((_, i) => !shield[i]);
    for (const k of kids.current) {
      if (k.gone >= 0) continue;
      // To the brightest light: the nearest lamp still shining, else the moon on the water.
      const to = lit.length ? lit.sort((a, b) => Math.hypot(a.x - k.x, a.y - k.y) - Math.hypot(b.x - k.x, b.y - k.y))[0] : MOON;
      const dx = to.x - k.x;
      const dy = (lit.length ? to.y - 6 : to.y) - k.y;
      const d = Math.hypot(dx, dy) || 1;
      const v = (lit.length ? 6 : 9) * dt;
      k.x += (dx / d) * v + Math.sin(t * 9 + k.y) * 0.05;
      k.y += (dy / d) * v;
      k.rot = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
      // At a lamp they wander about, lost; at the water they swim away.
      if (lit.length && d < 4) {
        k.x = 30 + Math.random() * 100;
        k.y = 36 + Math.random() * 12;
      }
      if (!lit.length && k.y < 27) k.gone = t;
    }
    if (all && kids.current.every((k) => k.gone >= 0) && !done) {
      setDone(true);
      play('win');
      setSay(`${text.done} ${text.why}`);
    }
    setTick((n) => n + 1);
  });

  const { drag, picked, start, tap } = useDrag(svg, (_, at) => {
    const i = LAMPS.findIndex((l) => {
      const h = headOf(l);
      return !shield[LAMPS.indexOf(l)] && Math.abs(at.x - h.x) < 11 && Math.abs(at.y - h.y) < 13;
    });
    if (i < 0) return;
    const next = shield.map((s, n) => s || n === i);
    setShield(next);
    play('clang', { vol: 0.6 });
    if (next.every(Boolean)) {
      play('whoosh', { at: 0.3 });
      setSay(text.done);
    } else setSay(text.placed);
  });

  return (
    <div className="sci tt" style={{ backgroundImage: `url(${artUrl('schildpadstrand')})` }}>
      <header className="cp__head">
        <h2>{text.title}</h2>
        <button className="icon-btn" onClick={() => onDone(all)} aria-label={text.back}>
          ✕
        </button>
      </header>
      <p className="cp__say" key={say}>
        {say}
      </p>
      <Stage svgRef={svg} onTap={tap}>
        <defs>
          <radialGradient id="tt-glow">
            <stop offset="0" stopColor="#ffd678" stopOpacity="0.75" />
            <stop offset="1" stopColor="#ffd678" stopOpacity="0" />
          </radialGradient>
        </defs>
        {/* The night over the sand, and the lamps' light on it. */}
        <rect x={0} y={0} width={160} height={90} fill="rgba(10,20,56,0.3)" />
        {LAMPS.map((l, i) => {
          const h = headOf(l);
          return shield[i] ? (
            <ellipse key={i} cx={l.x} cy={l.y - 2} rx={9} ry={3} fill="url(#tt-glow)" />
          ) : (
            <circle key={i} cx={h.x} cy={h.y} r={34} fill="url(#tt-glow)" />
          );
        })}
        {kids.current.map((k, i) => {
          const fade = k.gone >= 0 ? 0 : 1;
          return fade ? <image key={i} href={artUrl('schildpadje')} x={k.x - KID / 2} y={k.y - KID / 2} width={KID} height={KID} transform={`rotate(${k.rot.toFixed(1)} ${k.x} ${k.y})`} /> : null;
        })}
        {LAMPS.map((l, i) => (
          <Pic key={i} id={shield[i] ? 'straatlamp-kap' : 'straatlamp'} x={l.x} y={l.y} h={LAMP_H} w={LAMP_W} />
        ))}
        {/* The shields, one to drag at a time. */}
        {!all && (
          <g>
            <Pic id="lampkap" x={PILE.x + 1.5} y={PILE.y - 1.5} h={8} w={12} />
            {drag ? null : <Pic id="lampkap" x={PILE.x} y={PILE.y} h={8} w={12} className={`tt__drag${picked ? ' tt__picked' : ''}`} onPointerDown={start('shield')} />}
          </g>
        )}
        {drag && <Pic id="lampkap" x={drag.at.x} y={drag.at.y + 4} h={9} w={13} className="tt__ghost" />}
      </Stage>
      {done && (
        <button className="btn btn--big btn--green btn--pulse sci__go" onClick={() => onDone(true)}>
          {text.back}
        </button>
      )}
    </div>
  );
}
