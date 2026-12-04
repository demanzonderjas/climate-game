import './css/li.css';
import { useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { artUrl } from '../components/Art';
import { fmt, useT } from '../i18n';
import { isles as NL } from '../i18n/nl-isles';
import { play } from '../lib/sound';
import { nearby } from '../lib/util';
import type { LakeSpec } from './ice';

// Is the lake ice thick enough to skate on? Measured the way people really do it, in four numbered steps,
// at two places: first close to the bank, where the ice is too thin, then out in the middle.
//
// 1 Drill: drag the hand drill down through the ice until it is through and water comes up.
// 2 Measure: drag the measuring stick down into the hole. Once its hook is under the ice it clicks out and
//   catches on the underside by itself.
// 3 Read: the stick's 0 is at the hook, so where the stick comes out of the ice is how thick the ice is.
// 4 Is it safe? The rule on the sign: at least 10 cm. By the bank the answer is no, in the middle yes.
// Everything you drag can also be tapped: each tap moves it a bit further.

type Props = { spec: LakeSpec; onDone: (ok: boolean) => void; debug?: boolean };
type Step = 'drill' | 'lower' | 'read' | 'rule' | 'next' | 'done';

/** The rule on the sign, and how thick the ice is close to the bank (always too thin). */
const SAFE = 10;
const EDGE = 6;
/** The stick shows this many centimetres. */
const STICK = 24;
/** The picture shows this many centimetres from top to bottom, with the ice's top surface here (cm from the top). */
const SCENE = 50;
const SURFACE = 18;
/** The picture: units per cm, its size, the hole through the ice, and the stick with its hook. */
const U = 10;
const W = 375;
const H = SCENE * U;
const HOLE_L = 153;
const HOLE_R = 223;
const STICK_W = 40;
const STICK_X = (HOLE_L + HOLE_R) / 2 - STICK_W / 2;
const HOOK = HOLE_R - (STICK_X + STICK_W) + 22;
const INK = '#1f3350';
/** The drill's picture is square, with its point this far down it. */
const DRILL = 176;
const DRILL_TIP = 0.975;
/** Where the drill and the stick start (cm below the ice's top surface: negative is above it). */
const DRILL_START = -1;
const STICK_START = -6;
/** How far one tap moves the drill or the stick (cm). */
const TAP = 4;

/** Specks of air frozen into the ice: across (0-1), down the slab (0-1), size. */
const BUBBLES: [number, number, number][] = [[0.08, 0.3, 3], [0.2, 0.72, 2.2], [0.3, 0.42, 1.8], [0.74, 0.25, 2.4], [0.82, 0.66, 3.2], [0.93, 0.4, 2]];

export function LakeIce({ spec, onDone, debug }: Props) {
  const t = useT();
  const l = (t.isles.ijs.ice ?? NL.ijs.ice!).lake;
  /** The first hole is by the bank, the second in the middle. Who measured before goes straight to the middle. */
  const [round, setRound] = useState(spec.again ? 1 : 0);
  const cm = round === 0 ? EDGE : spec.cm;
  const [step, setStep] = useState<Step>('drill');
  const [say, setSay] = useState(spec.again ? l.second : l.first);
  const [bad, setBad] = useState(false);
  /** How deep the drill's tip is, and the stick's hook, in cm below the ice's top surface. */
  const [bit, setBit] = useState(DRILL_START);
  const [hook, setHook] = useState(STICK_START);
  /** The hook clicked out under the ice. */
  const [out, setOut] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);
  const [turning, setTurning] = useState(false);
  const scene = useRef<HTMLDivElement>(null);
  const grip = useRef<{ y0: number; v0: number; moved: boolean } | null>(null);
  /** Three numbers to pick from: the right one and two near it, in order. */
  const choices = useMemo(() => nearby(cm, 4, 2), [cm]);

  /** How deep the hole is so far. */
  const hole = Math.max(0, Math.min(cm, bit));
  const through = bit >= cm;

  const setDrill = (v: number) => {
    const d = Math.max(DRILL_START, Math.min(cm + 3, v));
    // A crunch for every few centimetres of ice.
    if (Math.floor(d / 3) > Math.floor(bit / 3) && d > 0 && d < cm) play('crunch', { vol: 0.6 });
    setBit(d);
    if (d >= cm + 2) {
      grip.current = null;
      setTurning(false);
      // Through: the last of the ice cracks and the drill drops into the water.
      play('crack');
      play('splash', { at: 0.15, vol: 0.7 });
      setStep('lower');
      setSay(l.lower);
    }
  };
  const setStick = (v: number) => {
    const d = Math.max(STICK_START, Math.min(cm + 3, v));
    setHook(d);
    if (d >= cm + 2) {
      // Under the ice: the hook clicks out and the stick settles with the hook against the underside.
      grip.current = null;
      play('click');
      play('good', { at: 0.15 });
      setOut(true);
      setHook(cm);
      setStep('read');
      setSay(l.read);
    }
  };

  const pxPerCm = () => (scene.current?.getBoundingClientRect().height ?? H) / SCENE;
  const grab = (e: ReactPointerEvent) => {
    if (step !== 'drill' && step !== 'lower') return;
    try {
      (e.currentTarget as Element).setPointerCapture(e.pointerId);
    } catch {
      // A pointer that is not live: the moves still come while it stays on the drill or the stick.
    }
    grip.current = { y0: e.clientY, v0: step === 'drill' ? bit : hook, moved: false };
  };
  const move = (e: ReactPointerEvent) => {
    const g = grip.current;
    if (!g) return;
    if (Math.abs(e.clientY - g.y0) > 6) g.moved = true;
    const v = g.v0 + (e.clientY - g.y0) / pxPerCm();
    if (step === 'drill') {
      setTurning(g.moved);
      setDrill(v);
    } else if (step === 'lower') setStick(v);
  };
  const drop = () => {
    const g = grip.current;
    grip.current = null;
    setTurning(false);
    // A tap without dragging: a bit further down.
    if (g && !g.moved) {
      play('tap');
      if (step === 'drill') setDrill(bit + TAP);
      else if (step === 'lower') setStick(hook + TAP);
    }
  };

  const pick = (n: number) => {
    if (step !== 'read') return;
    setPicked(n);
    if (n !== cm) {
      play('bad');
      setBad(true);
      setSay(l.wrong);
      return;
    }
    play('good');
    setBad(false);
    setStep('rule');
    setSay(`${fmt(l.right, { n: cm })} ${l.rule}`);
  };
  const decide = (yes: boolean) => {
    if (step !== 'rule') return;
    const safe = cm >= SAFE;
    if (yes !== safe) {
      // Not a telling-off: the sign is the help.
      play('tap');
      setBad(true);
      setSay(fmt(safe ? l.tooCareful : l.tooBold, { n: cm }));
      return;
    }
    setBad(false);
    if (!safe) {
      play('good');
      setStep('next');
      setSay(fmt(l.thin, { n: cm }));
      return;
    }
    play('win');
    setStep('done');
    setSay(l.done.join(' '));
  };
  /** On to the second hole, out in the middle of the lake. */
  const onward = () => {
    play('tap');
    setRound(1);
    setBit(DRILL_START);
    setHook(STICK_START);
    setOut(false);
    setPicked(null);
    setStep('drill');
    setSay(l.second);
  };

  /** Where something at `d` cm below the ice's top surface is, in the picture. */
  const y = (d: number) => (SURFACE + d) * U;
  const order: Step[] = ['drill', 'lower', 'read', 'rule'];
  const now = step === 'done' || step === 'next' ? order.length : order.indexOf(step);
  const live = step === 'drill' || step === 'lower';
  const cx = (HOLE_L + HOLE_R) / 2;
  const top = y(0);
  const under = y(cm);
  const hookPath = out
    ? `M${STICK_W - 9} ${STICK * U - 3} v11 q0 7 7 7 h${HOOK - 14} q7 0 7 -7 v-8`
    : `M${STICK_W - 9} ${STICK * U - 3} v12 q0 7 -7 7 h-5`;
  /** How much ice the drill has thrown up beside the hole so far (0-1). */
  const chips = Math.min(1, hole / cm);

  return (
    <div className="sci sci--glacier li">
      <header className="cp__head">
        <h2>{l.title}</h2>
        <button className="icon-btn" onClick={() => onDone(step === 'done')} aria-label={l.back}>
          ✕
        </button>
      </header>
      <ol className="li__steps">
        {l.steps.map((s, k) => (
          <li key={k} className={k < now ? 'is-done' : k === now ? 'is-now' : ''}>
            <b>{k < now ? '✓' : k + 1}</b>
            <span>{s}</span>
          </li>
        ))}
      </ol>
      <p className={bad ? 'cp__say is-bad' : 'cp__say'} key={say}>
        {say}
      </p>

      <div className="li__main">
        <div className="li__scene" ref={scene} key={round}>
          <svg viewBox={`0 0 ${W} ${H}`} className="li__svg">
            <defs>
              <linearGradient id="li-ice" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#e6f5fd" />
                <stop offset="0.5" stopColor="#bfe3f7" />
                <stop offset="1" stopColor="#86c5ea" />
              </linearGradient>
              <linearGradient id="li-deep" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#3f8fce" />
                <stop offset="1" stopColor="#1c4f8c" />
              </linearGradient>
              <linearGradient id="li-shade" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#0d2a4d" stopOpacity="0.55" />
                <stop offset="1" stopColor="#0d2a4d" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="li-wood" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#ffe08a" />
                <stop offset="0.55" stopColor="#ffd05a" />
                <stop offset="1" stopColor="#eeaa32" />
              </linearGradient>
              <clipPath id="li-slab">
                <rect x="0" y={top} width={W} height={cm * U} />
              </clipPath>
            </defs>

            {/* The lake from above the ice: the far shore, and snow on the ice up to where it is cut open. */}
            <image href={artUrl('meer-lucht')} x="0" y="0" width={W} height={top + 2} preserveAspectRatio="xMidYMax slice" />

            {/* The water under the ice, darker close under the slab. */}
            <rect x="0" y={under} width={W} height={H - under} fill="url(#li-deep)" />
            <image href={artUrl('meer-onder')} x="0" y={under} width={W} height={H - under} preserveAspectRatio="xMidYMax slice" />
            <rect x="0" y={under} width={W} height="46" fill="url(#li-shade)" />

            {/* The ice, cut through: light on top, bluer below, with frozen air, a sheen and fine cracks. */}
            <rect x="-4" y={top} width={W + 8} height={cm * U} fill="url(#li-ice)" />
            <g clipPath="url(#li-slab)">
              <path d={`M-10 ${top + cm * U * 0.34} q90 -9 180 0 t190 0`} stroke="#ffffff" strokeWidth="3" fill="none" opacity="0.55" />
              <path d={`M-10 ${top + cm * U * 0.7} q80 8 170 0 t200 2`} stroke="#ffffff" strokeWidth="2" fill="none" opacity="0.4" />
              <path d={`M20 ${top} L74 ${top} L26 ${under} L-28 ${under} Z M92 ${top} L108 ${top} L60 ${under} L44 ${under} Z`} fill="#ffffff" opacity="0.28" />
              {BUBBLES.map(([bx, by, r], k) => (
                <circle key={k} cx={bx * W} cy={top + cm * U * by} r={r} fill="#ffffff" opacity="0.9" />
              ))}
            </g>
            {/* The hole: a groove while the drill works, and open water once it is through. */}
            {through ? (
              <>
                <rect x={HOLE_L} y={top + 5} width={HOLE_R - HOLE_L} height={cm * U + 4} fill="#3f8fce" />
                <rect x={HOLE_L} y={top + 5} width="9" height={cm * U - 5} fill="#2c6fae" opacity="0.5" />
                <path d={`M${HOLE_L} ${top} V${under} M${HOLE_R} ${top} V${under}`} stroke={INK} strokeWidth="3" strokeLinecap="round" />
                <path d={`M${HOLE_L + 6} ${top + 6} q${(HOLE_R - HOLE_L - 12) / 2} 7 ${HOLE_R - HOLE_L - 12} 0`} stroke="#ffffff" strokeWidth="2.5" fill="none" strokeLinecap="round" opacity="0.8" />
              </>
            ) : (
              hole > 0 && (
                <>
                  <rect x={HOLE_L} y={top} width={HOLE_R - HOLE_L} height={hole * U} fill="#b9def3" />
                  <path d={`M${HOLE_L} ${top} V${top + hole * U} H${HOLE_R} V${top}`} stroke={INK} strokeWidth="3" fill="none" strokeLinejoin="round" strokeLinecap="round" />
                </>
              )
            )}
            {/* The top and the underside of the ice. */}
            <path d={`M-4 ${top} H${hole > 0 ? HOLE_L : W + 4} M${hole > 0 ? HOLE_R : W + 4} ${top} H${W + 4}`} stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
            {/* The underside: where the drill and the stick go down to (the screen guide's hand shows it). */}
            <path d={`M-4 ${under} H${through ? HOLE_L : W + 4} M${through ? HOLE_R : W + 4} ${under} H${W + 4}`} stroke={INK} strokeWidth="3.5" strokeLinecap="round" data-to={live ? '' : undefined} />
            {/* Ice the drill has thrown up, in two small heaps beside the hole. */}
            {chips > 0 && (
              <g fill="#ffffff" stroke={INK} strokeWidth="2.5" strokeLinejoin="round">
                <path d={`M${HOLE_L - 44} ${top} q${22} ${-26 * chips - 4} 44 0 Z`} />
                <path d={`M${HOLE_R} ${top} q${22} ${-22 * chips - 4} 44 0 Z`} />
              </g>
            )}

            {/* The names of the layers. */}
            <g className="li__tag">
              <rect x="12" y={top + (cm * U) / 2 - 13} width="50" height="26" rx="13" fill="#ffffff" stroke={INK} strokeWidth="2.5" />
              <text x="37" y={top + (cm * U) / 2 + 5} textAnchor="middle">
                {l.ice}
              </text>
            </g>
            <g className="li__tag is-water">
              <rect x="12" y={under + 20} width="72" height="26" rx="13" fill="#1c4f8c" stroke="#ffffff" strokeWidth="2.5" />
              <text x="48" y={under + 38} textAnchor="middle">
                {l.water}
              </text>
            </g>
            {/* Water comes up in the hole once the drill is through. */}
            {through && step === 'lower' && <ellipse cx={cx} cy={top - 3} rx="30" ry="7" fill="#8ec5ea" stroke={INK} strokeWidth="2" className="li__splash" />}

            {/* 1 The hand drill. Its point is where the hole ends. */}
            {step === 'drill' && (
              <g className="li__drag is-live" transform={`translate(${cx} ${y(bit)})`} data-use="drill" data-use-art="handboor" onPointerDown={grab} onPointerMove={move} onPointerUp={drop} onPointerCancel={drop}>
                <rect x="-64" y={-DRILL} width="128" height={DRILL + 14} fill="transparent" />
                <image href={artUrl('handboor')} x={-DRILL / 2} y={-DRILL * DRILL_TIP} width={DRILL} height={DRILL} className={turning ? 'li__bit is-turning' : 'li__bit'} />
              </g>
            )}

            {/* 3 Read here: where the stick comes out of the ice. The line runs behind the stick, so the number stays readable. */}
            {out && (
              <g className="li__read">
                <line x1={STICK_X - 46} x2={STICK_X + STICK_W + 46} y1={top} y2={top} />
                <path d={`M${STICK_X - 64} ${top - 9} L${STICK_X - 48} ${top} L${STICK_X - 64} ${top + 9} Z`} />
              </g>
            )}

            {/* 2 The measuring stick: wood with a red grip, 0 at the hook, a stripe every cm and a number every 2 cm. */}
            {step !== 'drill' && (
              <g
                className={['li__drag', step === 'lower' && 'is-live', out && 'is-caught'].filter(Boolean).join(' ')}
                style={{ transform: `translate(${STICK_X}px, ${y(hook) - STICK * U}px)` }}
                data-use={step === 'lower' ? 'stick' : undefined}
                onPointerDown={grab}
                onPointerMove={move}
                onPointerUp={drop}
                onPointerCancel={drop}
              >
                <rect x="-14" y="-40" width={STICK_W + 28} height={STICK * U + 60} fill="transparent" />
                {/* The hook: folded against the stick on the way down, out under the ice once it clicks. */}
                <path d={hookPath} fill="none" stroke={INK} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
                <path d={hookPath} fill="none" stroke="#c3ccd6" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
                <rect x="4" y="-30" width={STICK_W - 8} height="38" rx="9" fill="#e0402f" stroke={INK} strokeWidth="3" />
                <rect x="9" y="-25" width="5" height="22" rx="2.5" fill="#ffffff" opacity="0.45" />
                <rect width={STICK_W} height={STICK * U} rx="5" fill="url(#li-wood)" stroke={INK} strokeWidth="3" />
                {Array.from({ length: STICK }, (_, c) => {
                  const ty = (STICK - c) * U;
                  const ten = c % 10 === 0;
                  if (c === 0) return null;
                  return (
                    <g key={c}>
                      <line x1="1.5" x2={ten ? 15 : c % 2 === 0 ? 10 : 6} y1={ty} y2={ty} stroke={ten ? '#d9483b' : INK} strokeWidth={ten ? 2.6 : c % 2 === 0 ? 1.8 : 1.2} strokeLinecap="round" />
                      {c % 2 === 0 && (
                        <text x={STICK_W - 4} y={ty + (ten ? 5 : 4.2)} textAnchor="end" className={ten ? 'li__num is-ten' : 'li__num'}>
                          {c}
                        </text>
                      )}
                    </g>
                  );
                })}
              </g>
            )}

            {live && (
              <g className="li__hint" transform={`translate(${HOLE_R + 62} ${top - 78})`}>
                <path d="M-13 -10 L0 5 L13 -10" />
                <path d="M-13 7 L0 22 L13 7" />
              </g>
            )}
          </svg>
          <span className="li__where">
            <b>{fmt(l.hole, { n: round + 1 })}</b>
            {l.spots[round]}
          </span>
        </div>

        <div className="li__side">
          {/* 4 The rule, on the sign by the lake. */}
          <div className={step === 'rule' ? 'li__sign is-asked' : 'li__sign'}>
            <b>{l.sign}</b>
          </div>
          {step === 'read' && (
            <div className="li__choices">
              {choices.map((n) => (
                <button key={n} className={['btn btn--big', picked === n && n !== cm ? 'is-shake' : ''].join(' ')} onClick={() => pick(n)}>
                  {fmt(l.cm, { n })}
                </button>
              ))}
            </div>
          )}
          {step === 'rule' && (
            <div className="li__choices">
              <button className="btn btn--big" onClick={() => decide(true)}>
                {l.yes}
              </button>
              <button className="btn btn--big" onClick={() => decide(false)}>
                {l.no}
              </button>
            </div>
          )}
          {step === 'next' && (
            <div className="li__choices">
              <button className="btn btn--big btn--green btn--pulse" onClick={onward}>
                {l.onward}
              </button>
            </div>
          )}
          {/* The way out sits where every other button of this screen sat, under the sign and never on top of it. */}
          {step === 'done' && (
            <div className="li__choices">
              <button className="btn btn--big btn--green btn--pulse" onClick={() => onDone(true)}>
                {l.back}
              </button>
            </div>
          )}
        </div>
      </div>

      {debug && live && (
        <button
          className="btn btn--ghost cp__debug"
          onClick={() => {
            setBit(cm + 2);
            setOut(true);
            setHook(cm);
            setStep('read');
            setSay(l.read);
          }}
        >
          Debug: measure
        </button>
      )}
    </div>
  );
}
