import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Art, artUrl } from '../../components/Art';
import { useT } from '../../i18n';
import NL from '../../i18n/water/nl-dike';
import { play } from '../../lib/sound';
import { useDrag } from '../sciDrag';
import type { ScreenProps, Screens } from './kit';
import './dike.css';

// The learning screens of look after the dike: five weak spots, the sheep, building the dike in cross-section.
// Each one is a component that gets { engine, debug, onClose } (see ./kit.ts) and is opened by the engine with
// `openScreen('dike.<name>')`.
//
// DikeBuild, "build and test": the land cut through (public/art/dijkbouw.webp), with the river on the left, the
// house on the right and in between the place where the new dike comes. The dike is drawn here, over the
// picture: three shapes inside each other (inside, around it, outside). You drag the sand, the clay and the
// grass into them, each where you think it goes, and you drag the yellow knob at its foot to make the dike
// narrow and steep or wide and gentle. Then you test it: the river rises to the dashed line and a wave rolls
// in. Sand inside, clay around it, grass outside, on a wide foot: the wave runs out on the slope and the dike
// holds. Anything else and you see what goes wrong and hear why; then you change it and test again. After a
// second miss the screen shows how it should be. Nothing moves on by a timer: you press to test and to go on.

type Part = 'sand' | 'clay' | 'grass';
type Zone = 'core' | 'coat' | 'skin';
type Cause = 'skinSand' | 'skinClay' | 'coatSand' | 'steep';
type Step = 'build' | 'wave' | 'broke' | 'held';
/** As they lie at the side: not in the order they go into the dike. */
const PARTS: Part[] = ['grass', 'sand', 'clay'];
const ZONES: Zone[] = ['core', 'coat', 'skin'];
const PART_ART: Record<Part, string> = { sand: 'dijkzand', clay: 'kleihoop', grass: 'dijkgras' };
const RIGHT: Record<Zone, Part> = { core: 'sand', coat: 'clay', skin: 'grass' };

// Everything below is in the picture's own points (1200 × 900).
/** The ground line, the river when it is low and when it is high, and the bank where the land begins. */
const GROUND = 713;
const LOW = 700;
const HIGH = 578;
/** Where the house begins: the water never gets further. */
const HOUSE = 945;
/** The dike: its middle, how high its crest is, how wide its top, and how wide its foot can be. */
const CX = 615;
const CREST = 486;
const TOP = 110;
const FOOT_MIN = 300;
const FOOT_MAX = 580;
/** From this wide on the slope is gentle enough for the wave. */
const FOOT_OK = 470;
const FOOT_STEP = 70;
/** How thick the outside layer and the layer under it are. */
const SKIN = 30;
const COAT = 44;
/** The old dike that is too low now: only its outline is left. */
const OLD = { foot: 250, top: 70, crest: 618 };
/** The part of the picture that always has to be in view (the rest shows when there is room for it). */
const VIEW = { x: 205, y: 372, w: 800, h: 418 };
/** How long the test takes, and when in it the water is up and the wave hits. */
const WAVE_SECS = 3.6;
const RISEN = 0.34;
const HIT = 0.62;

type Pt = [number, number];
const H = GROUND - CREST;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (v: number) => {
  const q = clamp(v);
  return q * q * (3 - 2 * q);
};
/** A bump that is 1 at 0 and gone at ±1. */
const bell = (v: number) => Math.exp(-4.5 * v * v);

/** The dike with a foot this wide, moved `d` inwards from its outside: left foot, left top, right top, right foot. */
function shape(foot: number, d: number): Pt[] {
  const run = (foot - TOP) / 2;
  const dx = (d * Math.hypot(run, H)) / H;
  const half = foot / 2 - dx;
  const top = Math.max(4, half - (run * (H - d)) / H);
  const y = top > 4 || run <= 0 ? CREST + d : GROUND - ((half - 4) * H) / run;
  return [[CX - half, GROUND], [CX - top, y], [CX + top, y], [CX + half, GROUND]];
}
const points = (p: Pt[]) => p.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
/** Whether a point lies in a shape like the ones `shape` makes. */
function inside(p: Pt[], x: number, y: number): boolean {
  const [[lx], [tlx, ty], [trx], [rx]] = p;
  if (y < ty || y > GROUND + 24) return false;
  const k = clamp((GROUND - y) / (GROUND - ty));
  return x > lx + (tlx - lx) * k && x < rx + (trx - rx) * k;
}
/** Where the water meets the dike's slope to the river, when it stands at `y`. */
const slopeX = (foot: number, y: number) => CX - foot / 2 + (((foot - TOP) / 2) * clamp((GROUND - y) / H));

function DikeBuild({ engine, debug, onClose }: ScreenProps) {
  const t = useT();
  const s = (t.isles.water.water?.parts.dike ?? NL).build;
  const [spec] = useState(() => engine.dike.buildSpec());
  const [step, setStep] = useState<Step>('build');
  const [put, setPut] = useState<Record<Zone, Part | null>>({ core: null, coat: null, skin: null });
  const [foot, setFoot] = useState(FOOT_MIN);
  const [say, setSay] = useState(s.intro);
  const [bad, setBad] = useState(false);
  /** What was wrong at the last test, how often a test went wrong, and whether the way is shown now. */
  const [cause, setCause] = useState<Cause | null>(null);
  const [fails, setFails] = useState(0);
  const [help, setHelp] = useState<'order' | 'foot' | null>(null);
  /** How far the test is, from 0 to 1. */
  const [q, setQ] = useState(0);
  const svg = useRef<SVGSVGElement>(null);
  const timer = useRef(0);
  const pulling = useRef(false);
  useEffect(() => () => window.clearInterval(timer.current), []);

  const building = step === 'build';
  const full = ZONES.every((z) => put[z]);
  const where = (part: Part) => ZONES.find((z) => put[z] === part) ?? null;
  const outer = shape(foot, 0);
  const coat = shape(foot, SKIN);
  const core = shape(foot, SKIN + COAT);

  /** A place on the screen, in the picture's points. */
  const toPic = (x: number, y: number): Pt | null => {
    const el = svg.current;
    const m = el?.getScreenCTM();
    if (!el || !m) return null;
    const p = new DOMPoint(x, y).matrixTransform(m.inverse());
    return [p.x, p.y];
  };
  /** The part of the dike a place on the screen is in: the outside counts from a little way off, so it is easy to hit. */
  const zoneAt = (x: number, y: number): Zone | null => {
    const p = toPic(x, y);
    if (!p) return null;
    if (inside(core, p[0], p[1])) return 'core';
    if (inside(coat, p[0], p[1])) return 'coat';
    return inside(shape(foot + 70, -36), p[0], p[1]) ? 'skin' : null;
  };

  const settle = (next: Record<Zone, Part | null>) => {
    setPut(next);
    setBad(false);
    // The way that was shown stays until the layers lie right.
    const keep = help === 'order' && ZONES.some((z) => next[z] !== RIGHT[z]);
    setHelp(keep ? 'order' : null);
    setSay(keep ? s.hintOrder : ZONES.every((z) => next[z]) ? s.foot : s.intro);
  };
  /** A part goes into a part of the dike; what lay there changes places with it (or goes back to the side). */
  const place = (part: Part, zone: Zone) => {
    const from = where(part);
    if (from === zone) return;
    const next = { ...put };
    if (from) next[from] = put[zone];
    next[zone] = part;
    play('thud');
    settle(next);
  };
  const takeOut = (part: Part) => {
    const from = where(part);
    if (!from) return;
    play('flip');
    settle({ ...put, [from]: null });
  };
  const { drag, grab, chosen, setChosen } = useDrag<Part>((part, x, y) => {
    if (!building) return;
    const zone = zoneAt(x, y);
    if (zone) return place(part, zone);
    // Let go beside the dike: out of it again, or a word about where it goes.
    if (where(part)) return takeOut(part);
    setBad(false);
    setSay(s.other);
  });
  // A tap is as good as a drag: tap a part to pick it (it lights up), then tap the place in the dike where it
  // goes. A part that lies in the dike can be picked the same way, and a tap on the side takes it out again.
  const picked = building ? chosen : null;
  const tapDike = (e: { clientX: number; clientY: number }) => {
    if (picked === null) return;
    const zone = zoneAt(e.clientX, e.clientY);
    if (!zone || where(picked) === zone) return;
    place(picked, zone);
    setChosen(null);
  };
  const tapSide = () => {
    if (picked === null || !where(picked)) return;
    takeOut(picked);
    setChosen(null);
  };
  useEffect(() => {
    if (picked !== null && !where(picked)) {
      setBad(false);
      setSay(s.pick);
    }
    // Only when another part is picked.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [picked]);

  const widen = (to: number) => {
    const next = clamp(Math.round(to), FOOT_MIN, FOOT_MAX);
    if (next === foot) return;
    if (Math.floor(next / 35) !== Math.floor(foot / 35)) play('tick');
    setFoot(next);
    if (help === 'foot') setHelp(null);
  };
  /** The yellow knob at the foot of the dike: drag it away from the dike and the foot gets wider. */
  const pull = (e: ReactPointerEvent<SVGGElement>) => {
    if (!building) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    pulling.current = true;
  };
  const pullOn = (e: ReactPointerEvent<SVGGElement>) => {
    if (!pulling.current || !building) return;
    const p = toPic(e.clientX, e.clientY);
    if (p) widen((p[0] - CX) * 2);
  };
  const pullEnd = () => {
    pulling.current = false;
  };

  const verdict = (): Cause | null => (put.skin === 'sand' ? 'skinSand' : put.skin === 'clay' ? 'skinClay' : put.coat === 'sand' ? 'coatSand' : foot < FOOT_OK ? 'steep' : null);
  const test = () => {
    if (!building || !full) return;
    const why = verdict();
    setCause(why);
    setBad(false);
    setHelp(null);
    setSay(s.wave);
    setQ(0);
    setStep('wave');
    // The water comes up, the wave rolls in and hits.
    play('slosh');
    play('whoosh', { at: WAVE_SECS * (HIT - 0.2) });
    play('splash', { at: WAVE_SECS * HIT });
    const t0 = performance.now();
    window.clearInterval(timer.current);
    timer.current = window.setInterval(() => {
      const v = Math.min(1, (performance.now() - t0) / (WAVE_SECS * 1000));
      setQ(v);
      if (v < 1) return;
      window.clearInterval(timer.current);
      if (why) {
        play('bad');
        setBad(true);
        setSay(s.why[why]);
        setFails((n) => n + 1);
        setStep('broke');
      } else {
        play('win');
        setSay(s.held);
        setStep('held');
      }
    }, 33);
  };
  /** Back to building, with everything as you left it. After a second miss the way is shown. */
  const again = () => {
    play('tap');
    setQ(0);
    setStep('build');
    if (fails < 2 || !cause) return;
    const kind = cause === 'steep' ? 'foot' : 'order';
    setHelp(kind);
    setBad(false);
    setSay(kind === 'foot' ? s.hintFoot : s.hintOrder);
  };
  const close = (ok: boolean) => {
    engine.dike.buildDone(ok);
    onClose();
  };

  // ---- the test, as it stands at `q` ----
  const testing = step !== 'build';
  const level = testing ? LOW + (HIGH - LOW) * smooth(q / RISEN) : LOW;
  /** How far the dike has given way. */
  const hurt = testing && cause ? smooth((q - HIT) / (1 - HIT)) : 0;
  const pushed = cause === 'steep';
  /** The wave: a hump that runs to the dike and, on a gentle slope, up it and back. */
  const meet = slopeX(foot, level);
  const waveAt = -160 + (meet + 160) * smooth((q - RISEN * 0.6) / (HIT - RISEN * 0.6));
  const waveTall = testing && q < 0.95 ? 62 * smooth((q - 0.15) / 0.2) * (1 - smooth((q - HIT) / 0.14)) : 0;
  const runUp = testing && !cause ? 58 * bell((q - HIT - 0.08) / 0.12) : 0;
  /** The dike gives way: pushed over to the land side when it is too steep, washed down when its layers are wrong. */
  const sunk = pushed ? 0.5 : 0.6;
  const give = pushed
    ? `translate(${CX} ${GROUND}) skewX(${(-25 * hurt).toFixed(2)}) scale(1 ${(1 - sunk * hurt).toFixed(3)}) translate(${-CX} ${-GROUND})`
    : `translate(${CX} ${GROUND}) scale(${(1 + 0.16 * hurt).toFixed(3)} ${(1 - sunk * hurt).toFixed(3)}) translate(${-CX} ${-GROUND})`;
  /** The river: once the dike gives way it sinks a little, to just over what is left of the dike. */
  const wet = level + (Math.max(HIGH, GROUND - H * (1 - sunk) - 12) - level) * hurt;
  const top = (x: number) => wet - waveTall * bell((x - waveAt) / 80) - 3 * Math.sin(x * 0.045 + q * 30);
  const water: string[] = [`M0 ${GROUND + 2}`, `L0 ${top(0).toFixed(1)}`];
  for (let x = 20; x < meet; x += 20) water.push(`L${x} ${top(x).toFixed(1)}`);
  const toe = CX - foot / 2;
  if (hurt > 0) {
    // Over what is left of the dike and onto the land: up to the ankles, as far as the house.
    const end = toe + (HOUSE - toe) * hurt;
    const mid = (meet + end) / 2;
    water.push(`L${meet.toFixed(1)} ${wet.toFixed(1)}`, `C${mid.toFixed(1)} ${wet.toFixed(1)} ${mid.toFixed(1)} ${(GROUND - 30 * hurt).toFixed(1)} ${end.toFixed(1)} ${(GROUND - 15 * hurt).toFixed(1)}`, `L${end.toFixed(1)} ${GROUND + 2}`, 'Z');
  } else {
    const lip = slopeX(foot, level - runUp);
    water.push(`L${meet.toFixed(1)} ${top(meet).toFixed(1)}`, `L${lip.toFixed(1)} ${(level - runUp).toFixed(1)}`, `L${toe.toFixed(1)} ${GROUND + 2}`, 'Z');
  }
  /** The layer the wave took: it is what went wrong. */
  const lost: Zone | null = cause === 'coatSand' ? 'coat' : cause === 'skinSand' || cause === 'skinClay' ? 'skin' : null;
  const fill = (zone: Zone) => (put[zone] ? `url(#wdike-${put[zone]})` : 'rgba(255,255,255,.62)');
  const zoneClass = (zone: Zone) =>
    ['wdike-zone', !put[zone] && 'is-empty', (drag || picked !== null) && building && 'is-ready', picked !== null && put[zone] === picked && 'is-picked', step === 'broke' && lost === zone && 'is-lost', help === 'order' && put[zone] !== RIGHT[zone] && 'is-help']
      .filter(Boolean)
      .join(' ');
  /** A press on a part that lies in the dike picks it up; with another part picked, the tap puts that one here instead. */
  const zoneGrab = (zone: Zone) => (building && put[zone] && (picked === null || picked === put[zone]) ? grab(put[zone]!) : undefined);
  const knobX = CX + foot / 2;

  return (
    <div className="sci sci--town wdike">
      <header className="cp__head">
        <h2>{s.title}</h2>
        <button className="icon-btn" onClick={() => close(step === 'held')} aria-label={s.back}>
          ✕
        </button>
      </header>

      <p className={bad ? 'cp__say is-bad' : 'cp__say'} key={say}>
        {say}
      </p>

      <div className="wdike-main">
        <div className={`wdike-frame is-${step}`}>
          <svg ref={svg} className="wdike-svg" viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`} preserveAspectRatio="xMidYMid meet" onClick={tapDike}>
            <defs>
              <pattern id="wdike-sand" width="26" height="22" patternUnits="userSpaceOnUse">
                <rect width="26" height="22" fill="#f3d37e" />
                <circle cx="5" cy="6" r="2" fill="#d9b25a" />
                <circle cx="17" cy="14" r="2.4" fill="#e4bf66" />
                <circle cx="22" cy="4" r="1.5" fill="#c9a04c" />
                <circle cx="10" cy="18" r="1.6" fill="#d9b25a" />
              </pattern>
              <pattern id="wdike-clay" width="44" height="30" patternUnits="userSpaceOnUse">
                <rect width="44" height="30" fill="#9c9284" />
                <path d="M4 9 q9 -5 18 0 M24 23 q8 -4 16 0" fill="none" stroke="#b3aa9c" strokeWidth="3.5" strokeLinecap="round" />
                <path d="M30 8 q4 -2 8 0" fill="none" stroke="#857b6e" strokeWidth="3" strokeLinecap="round" />
              </pattern>
              <pattern id="wdike-grass" width="30" height="24" patternUnits="userSpaceOnUse">
                <rect width="30" height="24" fill="#6cc24a" />
                <path d="M6 16 l-2 -8 M6 16 l3 -7 M21 9 l-2 -7 M21 9 l3 -6 M15 23 l2 -6" fill="none" stroke="#4aa63a" strokeWidth="2.6" strokeLinecap="round" />
              </pattern>
              <linearGradient id="wdike-water" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#7fd0f5" />
                <stop offset="1" stopColor="#3f9bd8" />
              </linearGradient>
            </defs>
            <image href={artUrl('dijkbouw')} x="0" y="0" width="1200" height="900" preserveAspectRatio="none" />

            {/* As high as the water will come: higher than the old dike was. */}
            <g className="wdike-mark">
              <line x1="0" y1={HIGH} x2={HOUSE} y2={HIGH} />
            </g>

            {/* The dike: outside, the layer under it, and the inside. */}
            <g transform={hurt > 0 ? give : undefined} className="wdike-dike">
              <polygon points={points(outer)} fill={fill('skin')} className={zoneClass('skin')} onPointerDown={zoneGrab('skin')}>
                <title>{s.zones.skin}</title>
              </polygon>
              <polygon points={points(coat)} fill={fill('coat')} className={zoneClass('coat')} onPointerDown={zoneGrab('coat')}>
                <title>{s.zones.coat}</title>
              </polygon>
              <polygon points={points(core)} fill={fill('core')} className={zoneClass('core')} onPointerDown={zoneGrab('core')}>
                <title>{s.zones.core}</title>
              </polygon>
              {/* The old dike, too low now: its outline stays inside the new one while you build. */}
              {building && <polygon className="wdike-old" points={points([[CX - OLD.foot / 2, GROUND], [CX - OLD.top / 2, OLD.crest], [CX + OLD.top / 2, OLD.crest], [CX + OLD.foot / 2, GROUND]])} />}
              {/* Shown the way: each layer says what belongs in it. */}
              {help === 'order' &&
                ZONES.filter((zone) => put[zone] !== RIGHT[zone]).map((zone) => {
                  const y = zone === 'core' ? GROUND - 96 : zone === 'coat' ? CREST + SKIN - 8 : CREST - 62;
                  return <image key={zone} className="wdike-tip" href={artUrl(PART_ART[RIGHT[zone]])} x={CX - 31} y={y} width="62" height="62" />;
                })}
              {step === 'held' && <image href={artUrl('schaap')} x={CX - 44} y={CREST - 80} width="88" height="88" className="wdike-sheep" />}
            </g>
            {/* The words by the line stay readable in front of a wide dike. */}
            <g className="wdike-mark">
              <text x={VIEW.x + 14} y={HIGH - 14}>
                {s.mark}
              </text>
            </g>
            {/* What the wave took with it. */}
            {hurt > 0 &&
              [0, 1, 2, 3, 4, 5].map((k) => {
                const part = pushed ? put.skin : put[lost ?? 'skin'];
                const x = meet + 30 + k * 62 * hurt + 150 * hurt;
                const y = GROUND - 14 - ((k * 37) % 50) * (1 - hurt);
                return <circle key={k} cx={Math.min(x, HOUSE - 20)} cy={y} r={9 - k} fill={part === 'sand' ? '#e4bf66' : part === 'clay' ? '#9c9284' : '#5cb040'} stroke="#22304f" strokeWidth="2.5" opacity={hurt} />;
              })}
            {/* Shown the way: this wide. */}
            {help === 'foot' && <polygon className="wdike-wide" points={points(shape(FOOT_MAX - 20, 0))} />}

            {/* The river, as high as it stands now, with the wave on it. */}
            {testing && <path className="wdike-water" d={water.join(' ')} fill="url(#wdike-water)" style={hurt > 0 ? { opacity: 0.9 - 0.22 * hurt } : undefined} />}
            {/* The wave breaks against the dike. */}
            {testing && q > HIT - 0.02 && q < HIT + 0.2 &&
              [0, 1, 2, 3, 4].map((k) => {
                const a = clamp((q - HIT + 0.02) / 0.2);
                return <circle key={k} className="wdike-drop" cx={meet - 34 + k * 22 + (k - 2) * 26 * a} cy={level - 20 - (70 + k * 13) * Math.sin(Math.PI * a) * (cause ? 1 : 0.6)} r={7 - k * 0.7} opacity={1 - a} />;
              })}

            {/* The knob at the foot: drag it to make the dike wider or narrower. */}
            {building && (
              <g className={help === 'foot' ? 'wdike-knob is-help' : 'wdike-knob'} transform={`translate(${knobX} ${GROUND + 2})`} data-use={full ? 'knob' : undefined} onPointerDown={pull} onPointerMove={pullOn} onPointerUp={pullEnd} onPointerCancel={pullEnd} onClick={(e) => e.stopPropagation()}>
                <circle r="56" className="wdike-knob__room" />
                <circle r="30" className="wdike-knob__face" />
                <path d="M-19 0 l10 -9 v18 z M19 0 l-10 -9 v18 z" className="wdike-knob__arrows" />
              </g>
            )}
          </svg>
        </div>

        <div className="wdike-side">
          {building && (
            <div className="wdike-tray" onClick={tapSide}>
              {PARTS.map((part) => {
                const gone = where(part) !== null || (!!drag?.moved && drag.item === part);
                /** The first part still at the side: where it goes is the child's to find, so only the part is marked. */
                const next = picked === null && !drag && part === PARTS.find((p) => where(p) === null);
                return (
                  <button key={part} className={['wdike-part', gone && 'is-gone', picked === part && 'is-chosen', help === 'order' && !where(part) && 'is-help'].filter(Boolean).join(' ')} onPointerDown={gone ? undefined : grab(part)} aria-label={s.parts[part]} disabled={gone} data-use={next ? part : undefined} data-use-art={PART_ART[part]}>
                    <Art id={PART_ART[part]} />
                    <span>{s.parts[part]}</span>
                  </button>
                );
              })}
            </div>
          )}
          {building && (
            <div className="wdike-foot">
              <button className="btn btn--ghost" onClick={() => widen(foot - FOOT_STEP)} disabled={foot <= FOOT_MIN}>
                {s.narrower}
              </button>
              <button className="btn btn--ghost" onClick={() => widen(foot + FOOT_STEP)} disabled={foot >= FOOT_MAX}>
                {s.wider}
              </button>
            </div>
          )}
          {building && (
            <button className={full ? 'btn btn--green btn--pulse wdike-go' : 'btn btn--green wdike-go'} onClick={test} disabled={!full}>
              {s.test}
            </button>
          )}
          {step === 'broke' && (
            <button className="btn btn--green btn--pulse wdike-go" onClick={again}>
              {s.again}
            </button>
          )}
          {step === 'held' && (
            <button className="btn btn--green btn--pulse wdike-go" onClick={() => close(true)}>
              {s.done}
            </button>
          )}
        </div>
      </div>

      {drag && (
        <div className="cp__ghost wdike-ghost" style={{ left: drag.x, top: drag.y }}>
          <Art id={PART_ART[drag.item]} />
        </div>
      )}
      {debug && building && (
        <button
          className="btn btn--ghost cp__debug"
          onClick={() => {
            settle({ ...RIGHT });
            setFoot(FOOT_MAX - 20);
          }}
        >
          Debug: {spec.again ? 'again' : 'right'}
        </button>
      )}
    </div>
  );
}

export const DIKE_SCREENS: Screens = { 'dike.build': DikeBuild };
