import { useEffect, useMemo, useRef, useState } from 'react';
import { Art, artUrl } from '../../components/Art';
import { play } from '../../lib/sound';
import { grade } from '../../state/age';
import type { WarmText } from './warm';
import { WarmTherm } from './WarmBuoy';
import './warm.css';

// The coral up close (job 6, warm): a dial with cause and effect. Under Lani's magnifier one coral polyp, full
// of tiny plants that give it its colour and its food. Turn the knob and the water warms: over the coral's line
// the polyp throws its tiny plants out, one after the other, and turns white. White is hungry, not dead: turn
// the knob back in time (the ring round the lens fills while it starves) and the plants come back, and the colour.
// Too long white and it starved: try again. The youngest get more time.

type Props = { text: WarmText['close']; line: number; onDone: (ok: boolean) => void; debug?: boolean };

const LOW = 26;
const HIGH = 34;
const START = 28;
/** The knob turns from -135 to 135 degrees. */
const TURN = 135;
const PLANTS = 26;

const tempOf = (a: number) => LOW + ((a + TURN) / (2 * TURN)) * (HIGH - LOW);
const angleOf = (t: number) => ((t - LOW) / (HIGH - LOW)) * 2 * TURN - TURN;

function seeded(n: number) {
  let a = n * 9301 + 49297;
  return () => {
    a = (a * 9301 + 49297) % 233280;
    return a / 233280;
  };
}

export function WarmClose({ text, line, onDone, debug }: Props) {
  const hungerSecs = grade() <= 1 ? 16 : 12;
  const [angle, setAngle] = useState(angleOf(START));
  const [white, setWhite] = useState(0);
  const [hunger, setHunger] = useState(0);
  const [phase, setPhase] = useState<'warm' | 'white' | 'lost' | 'back'>('warm');
  const [held, setHeld] = useState(false);
  const knob = useRef<HTMLDivElement>(null);
  const live = useRef({ angle: angleOf(START), white: 0, hunger: 0, phase: 'warm' as 'warm' | 'white' | 'lost' | 'back' });
  const temp = tempOf(angle);
  // The tiny plants, in the body and the tentacles of the polyp (percent of the lens), each with the way it goes when thrown out.
  const plants = useMemo(() => {
    const rnd = seeded(5);
    return Array.from({ length: PLANTS }, (_, i) => {
      const body = i % 3 !== 0;
      const px = body ? 33 + rnd() * 32 : 18 + rnd() * 62;
      const py = body ? 40 + rnd() * 42 : 14 + rnd() * 16;
      const a = Math.atan2(py - 50, px - 50) + (rnd() - 0.5) * 0.8;
      return { x: 8 + px * 0.84, y: 8 + py * 0.84, dx: `${Math.cos(a) * 900}%`, dy: `${Math.sin(a) * 900 - 400}%`, at: (i + 0.5) / PLANTS };
    });
  }, []);

  // The water warms or cools the polyp, a little at a time.
  useEffect(() => {
    let prev = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      const dt = Math.min(0.1, (now - prev) / 1000);
      prev = now;
      const L = live.current;
      if (L.phase === 'lost' || L.phase === 'back') return;
      const t = tempOf(L.angle);
      const before = L.white;
      if (t > line) L.white = Math.min(1, L.white + ((t - line) / 9) * dt);
      else if (L.phase === 'white') L.white = Math.max(0, L.white - 0.28 * dt);
      // A plant thrown out, or one coming back.
      if (Math.floor(before * PLANTS) !== Math.floor(L.white * PLANTS)) play(L.white > before ? 'pop' : 'bubble', { vol: 0.35 });
      if (L.phase === 'warm' && L.white >= 1) {
        L.phase = 'white';
        play('hmm');
        setPhase('white');
      }
      if (L.phase === 'white') {
        // Hungry for as long as the water stays too warm; cooled down, it can feed again.
        if (t > line) L.hunger = Math.min(1, L.hunger + dt / hungerSecs);
        if (L.hunger >= 1) {
          L.phase = 'lost';
          L.white = 1;
          play('bad');
          setPhase('lost');
        } else if (L.white <= 0) {
          L.phase = 'back';
          play('win');
          setPhase('back');
        }
      }
      setWhite(L.white);
      setHunger(L.hunger);
    }, 50);
    return () => window.clearInterval(id);
  }, [line, hungerSecs]);

  const turnTo = (e: React.PointerEvent) => {
    const r = knob.current!.getBoundingClientRect();
    const a = (Math.atan2(e.clientX - (r.left + r.width / 2), -(e.clientY - (r.top + r.height / 2))) * 180) / Math.PI;
    const prev = live.current.angle;
    // Not round the back of the knob in one go.
    if (Math.abs(a - prev) > 120) return;
    const next = Math.max(-TURN, Math.min(TURN, a));
    if (Math.round(tempOf(next)) !== Math.round(tempOf(prev))) play('click', { vol: 0.5 });
    live.current.angle = next;
    setAngle(next);
  };
  const onDown = (e: React.PointerEvent) => {
    if (phase === 'lost' || phase === 'back') return;
    try {
      (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
    } catch {
      // The pointer is gone already.
    }
    setHeld(true);
    turnTo(e);
  };
  const again = () => {
    live.current = { angle: angleOf(START), white: 0, hunger: 0, phase: 'warm' };
    setAngle(angleOf(START));
    setWhite(0);
    setHunger(0);
    setPhase('warm');
    play('rustle');
  };

  const say =
    phase === 'back' ? text.back2
    : phase === 'lost' ? text.lost
    : phase === 'white' ? (white > 0.9 ? `${text.white} ${text.hungry}` : text.hungry)
    : temp > line ? text.warm
    : text.how;
  const R = 49;
  const C = 2 * Math.PI * R;

  return (
    <div className="sci wm wm-close" style={{ backgroundImage: `url(${artUrl('riflab-warm')})` }}>
      <header className="cp__head">
        <h2>{text.title}</h2>
        <button className="icon-btn" onClick={() => onDone(phase === 'back')} aria-label={text.back}>
          ✕
        </button>
      </header>
      <p className={phase === 'lost' ? 'cp__say is-bad' : 'cp__say'} key={say}>
        {say}
      </p>
      <div className="wm__stage">
        <div className="wm-close__lens">
          <Art id="poliep" />
          <Art id="poliep-wit" className="wm-close__wit" style={{ opacity: white }} />
          {plants.map((p, i) => (
            <i
              key={i}
              className={white >= p.at ? 'wm-close__plant is-out' : 'wm-close__plant'}
              style={{ left: `${p.x}%`, top: `${p.y}%`, ['--dx' as string]: p.dx, ['--dy' as string]: p.dy }}
            />
          ))}
          {hunger > 0 && (
            <svg className="wm-close__hunger" viewBox="0 0 100 100">
              <circle cx={50} cy={50} r={R} strokeDasharray={`${hunger * C} ${C}`} />
            </svg>
          )}
        </div>
        <div className="wm-close__side">
          <div className="wm-close__meter">
            <WarmTherm v={temp} step={1} line={line} />
          </div>
          <div
            ref={knob}
            className={held ? 'wm-close__knob is-held' : 'wm-close__knob'}
            style={{ transform: `rotate(${angle}deg)` }}
            onPointerDown={onDown}
            onPointerMove={(e) => held && turnTo(e)}
            onPointerUp={() => setHeld(false)}
            onPointerCancel={() => setHeld(false)}
          >
            <Art id="warmteknop" />
          </div>
        </div>
      </div>
      {phase === 'lost' && (
        <button className="btn btn--big btn--green btn--pulse sci__go" onClick={again}>
          {text.again}
        </button>
      )}
      {phase === 'back' && (
        <button className="btn btn--big btn--green btn--pulse sci__go" onClick={() => onDone(true)}>
          {text.done}
        </button>
      )}
      {debug && phase !== 'back' && (
        <button
          className="btn btn--ghost cp__debug"
          onClick={() => {
            live.current.phase = 'back';
            setPhase('back');
          }}
        >
          Debug: back
        </button>
      )}
    </div>
  );
}
