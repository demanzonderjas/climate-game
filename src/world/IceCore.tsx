import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Art, artUrl } from '../components/Art';
import { fmt, useT } from '../i18n';
import { isles as NL } from '../i18n/nl-isles';
import { play } from '../lib/sound';
import type { CoreSpec } from './ice';

// Ice cores on IJseiland's glacier, in two parts:
//
//   drill  turn the handle of the ice drill round and round (drag in circles, or tap it): the drill goes
//          down through the layers of old snow. Deep enough, drag the core up out of the hole (it stays
//          where you let go, and a tap lifts it a bit too): halfway up is enough.
//   look   in the freezer: the core lies before you, full of tiny air bubbles from long ago. Tap each
//          bubble to hear what it tells. Each core you drill comes from deeper, so its air is older, and
//          each has its own five facts. After a bubble the others wait a moment, so the fact can be read.

type Props = { spec: CoreSpec; onDone: (ok: boolean) => void; debug?: boolean };

/** Whole turns of the handle to get to the bottom. */
const TURNS = 4;
/** A tap on the handle counts as this part of a turn. */
const TAP = 0.25;
/** A tap on the core lifts it this far (part of the way up), and from this far up it comes out when you let go. */
const LIFT_TAP = 0.34;
const LIFT_OUT = 0.5;
/** Seconds the other bubbles wait after one was tapped. */
const READ = 1.2;
/** The picture of the glacier cut open: its size, where the snow surface is, the hole and the core in it. */
const W = 375;
const H = 500;
const TOP = 118;
const FLOOR = H - 12;
/** Three layers of ice, each older than the one above: every next core comes from one layer deeper. */
const LAYERS = 3;
const BAND = (FLOOR - TOP) / LAYERS;
const HX = 236;
const HOLE_W = 58;
const CORE_W = 42;
const INK = '#1f3350';
const ICE = ['#eef9ff', '#cfe9f8', '#a8d2ec'];
/** The bubbles in the core: where they sit (parts of its width and height) and how big. */
const BUBBLES: [number, number, number][] = [[0.4, 0.36, 1], [0.5, 0.64, 0.8], [0.61, 0.4, 1.15], [0.71, 0.66, 0.9], [0.81, 0.46, 1]];

export function IceCore({ spec, onDone, debug }: Props) {
  const t = useT();
  const c = (t.isles.ijs.ice ?? NL.ijs.ice!).core;
  const look = spec.mode === 'look';
  const [step, setStep] = useState<'turn' | 'pull' | 'got' | 'look' | 'done'>(look ? 'look' : 'turn');
  const [say, setSay] = useState(look ? c.look : c.turn);
  const [turned, setTurned] = useState(0);
  const [angle, setAngle] = useState(0);
  const [lift, setLift] = useState(0);
  const [popped, setPopped] = useState<boolean[]>(() => BUBBLES.map(() => false));
  const wheel = useRef<HTMLDivElement>(null);
  const hole = useRef<HTMLDivElement>(null);
  const spin = useRef<{ a: number; moved: number } | null>(null);
  /** The handle is held: the drill runs from the moment you grab it. */
  const [held, setHeld] = useState(false);
  /** A drag just ended: the click that follows it is not a tap. */
  const dragged = useRef(false);
  const pull = useRef<{ y0: number; h: number; from: number; moved: boolean } | null>(null);
  const liftRef = useRef(0);
  /** A bubble was just tapped: the others wait until its fact has had a moment. */
  const [wait, setWait] = useState(false);
  const waitT = useRef(0);
  const depth = Math.min(1, turned / TURNS);
  /** This core's layer: the drill has to get down into it (the yellow line), and that is how long the core is. */
  const layer = Math.max(0, Math.min(LAYERS - 1, spec.core));
  const goal = TOP + (layer + 1) * BAND - 22;
  const deep = depth * (goal - TOP);
  /** While the handle turns, the drill tower shudders; chips of ice fly out of the hole. */
  const [busy, setBusy] = useState(false);
  const [chips, setChips] = useState<{ id: number; dx: number }[]>([]);
  const chipNo = useRef(0);
  const idle = useRef(0);
  useEffect(
    () => () => {
      window.clearTimeout(idle.current);
      window.clearTimeout(waitT.current);
    },
    [],
  );

  // ---------- drilling ----------

  const turnedRef = useRef(0);
  const turn = (by: number) => {
    if (step !== 'turn') return;
    const v = turnedRef.current;
    const n = Math.min(TURNS, v + by);
    turnedRef.current = n;
    setAngle((a) => a + by * Math.PI * 2);
    setTurned(n);
    setBusy(true);
    window.clearTimeout(idle.current);
    idle.current = window.setTimeout(() => setBusy(false), 180);
    // A crunch each quarter turn, as the drill bites into the ice, and a spray of chips.
    if (Math.floor(n * 4) > Math.floor(v * 4)) {
      // Deeper down the ice is harder: the crunch gets a little higher.
      play('crunch', { vol: 0.6, rate: 0.9 + 0.35 * (n / TURNS) });
      const id = chipNo.current++;
      const add = [0, 1, 2].map((k) => ({ id: id * 3 + k, dx: (Math.random() * 2 - 1) * 60 }));
      setChips((cs) => [...cs.slice(-9), ...add]);
      window.setTimeout(() => setChips((cs) => cs.filter((ch) => !add.includes(ch))), 700);
    }
    if (n >= TURNS && v < TURNS) {
      play('good', { at: 0.15 });
      setStep('pull');
      setSay(c.pull);
    }
  };
  const angleAt = (x: number, y: number) => {
    const r = wheel.current!.getBoundingClientRect();
    return Math.atan2(y - (r.top + r.height / 2), x - (r.left + r.width / 2));
  };
  const grabWheel = (e: ReactPointerEvent) => {
    if (step !== 'turn') return;
    try {
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      // As above.
    }
    spin.current = { a: angleAt(e.clientX, e.clientY), moved: 0 };
    setHeld(true);
    play('click');
  };
  const moveWheel = (e: ReactPointerEvent) => {
    const s = spin.current;
    if (!s) return;
    const a = angleAt(e.clientX, e.clientY);
    let da = a - s.a;
    if (da > Math.PI) da -= Math.PI * 2;
    if (da < -Math.PI) da += Math.PI * 2;
    s.a = a;
    s.moved += Math.abs(da);
    // Either way round drills.
    turn(Math.abs(da) / (Math.PI * 2));
  };
  const dropWheel = () => {
    dragged.current = (spin.current?.moved ?? 0) > 0.3;
    spin.current = null;
    setHeld(false);
  };

  // ---------- pulling the core up ----------

  // The whole hole is the grip, not just the narrow core: press anywhere on it and drag up.
  const liftTo = (q: number) => {
    liftRef.current = q;
    setLift(q);
  };
  const grabCore = (e: ReactPointerEvent) => {
    if (step !== 'pull') return;
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      // Not a live pointer: the moves still come while the finger stays on the hole.
    }
    pull.current = { y0: e.clientY, h: hole.current?.getBoundingClientRect().height ?? 300, from: liftRef.current, moved: false };
  };
  const moveCore = (e: ReactPointerEvent) => {
    const p = pull.current;
    if (!p) return;
    if (!p.moved && Math.abs(e.clientY - p.y0) > 6) {
      p.moved = true;
      // The core slides up out of the hole.
      play('whoosh', { vol: 0.5 });
    }
    const q = Math.max(0, Math.min(1, p.from + (p.y0 - e.clientY) / (p.h * 0.7)));
    liftTo(q);
    if (q >= 1) {
      pull.current = null;
      got();
    }
  };
  const dropCore = () => {
    const p = pull.current;
    if (!p) return;
    pull.current = null;
    // It stays where you let go. A tap without dragging lifts it a bit; from halfway it comes out.
    let q = liftRef.current;
    if (!p.moved) {
      play('whoosh', { vol: 0.5 });
      q = Math.min(1, q + LIFT_TAP);
      liftTo(q);
    }
    if (q >= LIFT_OUT) got();
  };
  const got = () => {
    play('ice-clink');
    play('win', { at: 0.15 });
    liftTo(1);
    setStep('got');
    setSay(c.got);
  };

  // ---------- looking at the bubbles ----------

  const n = popped.filter(Boolean).length;
  /** This core's own facts: each core comes from deeper, so its air tells something else. */
  const facts = c.bubbles[Math.max(0, Math.min(spec.core, c.bubbles.length - 1))];
  const tapBubble = (i: number) => {
    if (step !== 'look' || popped[i] || wait) return;
    const next = popped.map((p, k) => p || k === i);
    setPopped(next);
    const m = next.filter(Boolean).length;
    play('pop');
    setSay(facts[(m - 1) % facts.length]);
    if (m >= BUBBLES.length) return;
    setWait(true);
    window.clearTimeout(waitT.current);
    waitT.current = window.setTimeout(() => setWait(false), READ * 1000);
  };
  /** Every bubble tapped and the last fact read: how old this core's air is. */
  const sumUp = () => {
    play('win');
    setStep('done');
    setSay(c.done[Math.min(spec.core, c.done.length - 1)]);
  };
  const finished = step === 'got' || step === 'done';

  return (
    <div className={look ? 'sci sci--freezer' : 'sci sci--glacier li'} style={look ? { backgroundImage: `url(${artUrl('vriezer-binnen')})` } : undefined}>
      <header className="cp__head">
        <h2>{c.title}</h2>
        <button className="icon-btn" onClick={() => onDone(look || step === 'got')} aria-label={c.back}>
          ✕
        </button>
      </header>

      <p className="cp__say" key={say}>
        {say}
      </p>

      {!look && (
        <div className="li__main">
          {/* The glacier cut open: old snow in layers, each older than the one above, and the hole the drill makes. */}
          <div
            className="li__scene ic__scene"
            ref={hole}
            onPointerDown={grabCore}
            onPointerMove={moveCore}
            onPointerUp={dropCore}
            onPointerCancel={dropCore}
            style={step === 'pull' ? { touchAction: 'none', cursor: 'grab' } : undefined}
          >
            <svg viewBox={`0 0 ${W} ${H}`} className="li__svg" preserveAspectRatio="xMidYMid slice">
              <defs>
                <linearGradient id="ic-deep" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#2c6fa8" stopOpacity="0" />
                  <stop offset="1" stopColor="#2c6fa8" stopOpacity="0.28" />
                </linearGradient>
                <linearGradient id="ic-hole" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0" stopColor="#2f5f80" />
                  <stop offset="0.5" stopColor="#5b8fb0" />
                  <stop offset="1" stopColor="#2f5f80" />
                </linearGradient>
                <linearGradient id="ic-core" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
                  <stop offset="0.3" stopColor="#ffffff" stopOpacity="0.5" />
                  <stop offset="0.55" stopColor="#ffffff" stopOpacity="0" />
                  <stop offset="1" stopColor="#3f82b0" stopOpacity="0.35" />
                </linearGradient>
                <pattern id="ic-thread" width="14" height="16" patternUnits="userSpaceOnUse" patternTransform={`translate(0 ${(angle / (Math.PI * 2)) * 32}) skewY(-28)`}>
                  <rect width="14" height="16" fill="#c3ccd6" />
                  <rect width="14" height="6" fill="#77838f" />
                </pattern>
                <clipPath id="ic-core-clip">
                  <rect x={HX - CORE_W / 2} y={TOP + 6} width={CORE_W} height={Math.max(8, goal - TOP - 10)} rx="12" />
                </clipPath>
              </defs>
              <image href={artUrl('gletsjer-lucht')} x="0" y={TOP - 152} width={W} height="161" preserveAspectRatio="xMidYMax slice" />
              {/* The layers, lightest and youngest on top. */}
              {ICE.map((fill, k) => (
                <rect key={k} x="-4" y={TOP + k * BAND} width={W + 8} height={BAND + (k === LAYERS - 1 ? 20 : 1)} fill={fill} />
              ))}
              <rect x="-4" y={TOP} width={W + 8} height={H - TOP} fill="url(#ic-deep)" />
              {ICE.map((_, k) => (
                <g key={k} fill="none" strokeLinecap="round">
                  <path d={`M-10 ${TOP + k * BAND + BAND * 0.38} q90 -8 180 0 t200 0`} stroke="#ffffff" strokeWidth="3" opacity="0.6" />
                  <path d={`M-10 ${TOP + k * BAND + BAND * 0.72} q80 7 170 0 t210 2`} stroke="#ffffff" strokeWidth="2" opacity="0.4" />
                  {k > 0 && <path d={`M-4 ${TOP + k * BAND} H${W + 4}`} stroke="#5f95b8" strokeWidth="2.5" strokeDasharray="2 9" />}
                </g>
              ))}
              {[[0.08, 0.2, 3], [0.9, 0.31, 2.4], [0.84, 0.52, 3], [0.1, 0.64, 2.2], [0.92, 0.78, 2.6], [0.8, 0.92, 2]].map(([bx, by, r], k) => (
                <circle key={k} cx={bx * W} cy={TOP + (H - TOP) * by} r={r} fill="#ffffff" opacity="0.85" />
              ))}
              {/* The hole, as deep as the drill is. */}
              {deep > 0 && (
                <>
                  <rect x={HX - HOLE_W / 2} y={TOP} width={HOLE_W} height={deep} fill="url(#ic-hole)" />
                  <path d={`M${HX - HOLE_W / 2} ${TOP} V${TOP + deep} H${HX + HOLE_W / 2} V${TOP}`} stroke={INK} strokeWidth="3" fill="none" strokeLinejoin="round" />
                </>
              )}
              <path d={`M-4 ${TOP} H${deep > 0 ? HX - HOLE_W / 2 : W + 4} M${deep > 0 ? HX + HOLE_W / 2 : W + 4} ${TOP} H${W + 4}`} stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
              {/* How old each layer is. */}
              {ICE.map((_, k) => (
                <g key={k} className={k === layer ? 'ic__age is-goal' : 'ic__age'}>
                  <rect x="10" y={TOP + k * BAND + BAND / 2 - 18} width="156" height="36" rx="18" />
                  <text x="88" y={TOP + k * BAND + BAND / 2 + 6} textAnchor="middle">
                    {c.ages[k]}
                  </text>
                </g>
              ))}
              {/* Drill down to here. */}
              {step === 'turn' && (
                <g className="ic__goal">
                  <path d={`M${HX - HOLE_W / 2 - 16} ${goal} H${HX + HOLE_W / 2 + 16}`} />
                  <path d={`M${HX + HOLE_W / 2 + 34} ${goal - 9} L${HX + HOLE_W / 2 + 20} ${goal} L${HX + HOLE_W / 2 + 34} ${goal + 9} Z`} />
                </g>
              )}
              {/* The auger: its thread runs down as the wheel turns, so it screws itself into the ice. */}
              {step === 'turn' && (
                <g>
                  <rect x={HX - 8} y={TOP - 40} width="16" height={deep + 40} fill="url(#ic-thread)" stroke={INK} strokeWidth="3" />
                  <path d={`M${HX - 23} ${TOP + deep - 12} h46 l-6 12 h-34 Z`} fill="#8b949b" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
                </g>
              )}
              {/* The core: it comes up out of the hole, striped like the layers it came through. */}
              {step !== 'turn' && !finished && (
                <g style={{ transform: `translateY(${-lift * (goal - TOP) * 0.92}px)` }} className="ic__plug">
                  <g clipPath="url(#ic-core-clip)">
                    {ICE.map((fill, k) => (
                      <rect key={k} x={HX - CORE_W / 2} y={TOP + k * BAND} width={CORE_W} height={BAND + 1} fill={fill} />
                    ))}
                    {ICE.map((_, k) => k > 0 && <path key={k} d={`M${HX - CORE_W / 2} ${TOP + k * BAND} h${CORE_W}`} stroke="#5f95b8" strokeWidth="3" />)}
                    <rect x={HX - CORE_W / 2} y={TOP} width={CORE_W} height={H} fill="url(#ic-core)" />
                    {[0.2, 0.42, 0.6, 0.83].map((q, k) => (
                      <circle key={k} cx={HX + (k % 2 ? 8 : -7)} cy={TOP + (goal - TOP) * q} r="3.2" fill="#ffffff" stroke="#7fb4d6" strokeWidth="1.2" />
                    ))}
                  </g>
                  <rect x={HX - CORE_W / 2} y={TOP + 6} width={CORE_W} height={Math.max(8, goal - TOP - 10)} rx="12" fill="none" stroke={INK} strokeWidth="3" />
                </g>
              )}
              {/* The drill stands over the hole; once the core comes up it steps back. */}
              <image href={artUrl('ijsboor')} x={HX - 66} y={TOP - 114} width="132" height="132" className={['ic__rig', (held || busy) && 'is-busy', step !== 'turn' && 'is-done'].filter(Boolean).join(' ')} />
              {/* Out of the hole, the core lies on the snow. */}
              {finished && <image href={artUrl('ijskern')} x="14" y={TOP - 70} width="170" height="96" className="ic__out" />}
              {step === 'pull' && (
                <path className="ic__lift" d={`M${HX + 52} ${TOP + 64} l18 -20 l18 20 M${HX + 52} ${TOP + 40} l18 -20 l18 20`} />
              )}
            </svg>
            {chips.map((ch) => (
              <i key={ch.id} className="ic__chip" style={{ ['--dx' as string]: `${ch.dx}px`, left: `${(HX / W) * 100}%`, top: `${(TOP / H) * 100}%` }} />
            ))}
          </div>

          <div className="li__side ic__side">
            {step === 'turn' && (
              <div
                ref={wheel}
                className={['ic__wheel', held && 'is-held', turned === 0 && !held && 'is-new'].filter(Boolean).join(' ')}
                onPointerDown={grabWheel}
                onPointerMove={moveWheel}
                onPointerUp={dropWheel}
                onPointerCancel={dropWheel}
                onClick={() => (dragged.current ? (dragged.current = false) : turn(TAP))}
                style={{ touchAction: 'none' }}
              >
                <img src={artUrl('handwiel')} alt="" draggable={false} style={{ transform: `rotate(${angle}rad)` }} />
              </div>
            )}
            {step === 'turn' && (
              <div className="ic__turns" aria-hidden>
                <i style={{ width: `${depth * 100}%` }} />
              </div>
            )}
            {step === 'got' && (
              <button className="btn btn--big btn--green btn--pulse" onClick={() => onDone(true)}>
                {c.take}
              </button>
            )}
          </div>
        </div>
      )}

      {look && (
        <div className="ic__look">
          <div className="ic__big">
            <Art id="ijskern" />
            {BUBBLES.map(([x, y, s], i) => (
              <button
                key={i}
                className={popped[i] ? 'ic__bubble is-popped' : wait ? 'ic__bubble is-wait' : 'ic__bubble'}
                style={{ left: `${x * 100}%`, top: `${y * 100}%`, ['--s' as string]: s }}
                onPointerDown={() => tapBubble(i)}
                aria-label={String(i + 1)}
              >
                {popped[i] && <b>✓</b>}
              </button>
            ))}
          </div>
          <div className="cp__meter">
            <div className="cp__bar">
              <i style={{ width: `${(n / BUBBLES.length) * 100}%` }} />
            </div>
            <span>{fmt(c.count, { n, of: BUBBLES.length })}</span>
          </div>
        </div>
      )}

      {step === 'look' && n >= BUBBLES.length && (
        <button className="btn btn--big btn--green btn--pulse sci__go" onClick={sumUp}>
          {c.next}
        </button>
      )}
      {step === 'done' && (
        <button className="btn btn--big btn--green btn--pulse sci__go" onClick={() => onDone(true)}>
          {c.back}
        </button>
      )}
      {debug && step === 'turn' && (
        <button className="btn btn--ghost cp__debug" onClick={() => turn(TURNS)}>
          Debug: drill
        </button>
      )}
      {debug && step === 'pull' && (
        <button className="btn btn--ghost cp__debug" onClick={got}>
          Debug: pull
        </button>
      )}
    </div>
  );
}
