import '../world/css/chip.css';
import '../world/css/feedback.css';
import './Lab.css';
import '../world/css/option.css';
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type RefObject } from 'react';
import { Art, artUrl } from '../components/Art';
import { IconCheck } from '../components/Icons';
import { fmt, useT } from '../i18n';
import { play } from '../lib/sound';
import { lerp, type Stars } from '../lib/util';
import type { GameProps } from './types';

// The climate lab: a little island in a glass case. First it shows how NOT to do it: factories and
// cars pop onto the island one by one, smog thickens into a "blanket", the ice on the land far away
// melts into the sea and the sea climbs up the beach (the polar bear's floe melts too, but floating ice
// does not raise the sea: see the ice cube test in src/world/Glass.tsx). Then the child takes over and
// drags things on and off the island. It is a little puzzle: every spot must be filled, the houses need
// 4 lamps of power and 4 children must get to school, nothing may smoke, and it must not get too warm.
// The tray has only so many of each thing, so the child has to work out which mix fits.
// After that: three questions.

type Kind = 'factory' | 'wind' | 'paneel' | 'car' | 'bus' | 'bike' | 'tree';
type Need = 'power' | 'travel';
type Zone = 'good' | 'warm' | 'hot';

/** CO₂ each thing adds (a tree takes some away), what it gives the people on the island and how much of it. */
const KINDS: Record<Kind, { co2: number; gives?: Need; n?: number; h: number }> = {
  factory: { co2: 3, gives: 'power', n: 3, h: 74 },
  car: { co2: 2, gives: 'travel', n: 2, h: 52 },
  bus: { co2: 1, gives: 'travel', n: 3, h: 58 },
  wind: { co2: 0, gives: 'power', n: 2, h: 84 },
  paneel: { co2: 0, gives: 'power', n: 1, h: 56 },
  bike: { co2: 0, gives: 'travel', n: 1, h: 50 },
  tree: { co2: -1, h: 78 },
};
const TRAY: Kind[] = ['factory', 'car', 'wind', 'paneel', 'bus', 'bike', 'tree'];
/**
 * How many of each thing the lab has. With these the only clean way to 4 power is the turbine and both
 * panels, and the only clean way to 4 children is the bus (a little CO₂, but many children) with a bike.
 * The last spot then takes a tree or the second bike.
 */
const STOCK: Record<Kind, number> = { factory: 2, car: 2, wind: 1, paneel: 2, bus: 1, bike: 2, tree: 1 };
/** What the people on the island need: lamps of power and children to bring to school. */
const NEED: Record<Need, number> = { power: 4, travel: 4 };
const NEED_ICON: Record<Need, string> = { power: 'lamp', travel: 'kid-1' };
/** "How not to do it": at the start these pop onto the island one by one, until it is far too warm. */
const INTRO: [number, Kind][] = [[0, 'factory'], [4, 'car'], [3, 'factory'], [5, 'car']];
const INTRO_STEP_MS = 1100;

/** Where things can stand on the island: the foot of each thing, in scene units. */
const SLOTS: [number, number][] = [
  [118, 252], [196, 238], [412, 238], [488, 252], [226, 290], [384, 290],
];
const HOT_AT = 8;
/** From here on it is too warm: one factory or one car is already too much, a bus is not. */
const WARM_AT = 2;
const MAX_CO2 = 12;
// Index of the right answer for each question in the language files.
const ANSWER_KEY = [1, 0, 2];

const zoneOf = (co2: number): Zone => (co2 >= HOT_AT ? 'hot' : co2 >= WARM_AT ? 'warm' : 'good');
const co2Of = (slots: (Kind | null)[]) => slots.reduce((sum, k) => sum + (k ? KINDS[k].co2 : 0), 0);
const amount = (slots: (Kind | null)[], need: Need) => slots.reduce((sum, k) => sum + (k && KINDS[k].gives === need ? KINDS[k].n! : 0), 0);
const has = (slots: (Kind | null)[], need: Need) => amount(slots, need) >= NEED[need];
const filled = (slots: (Kind | null)[]) => slots.every((k) => k !== null);
const left = (slots: (Kind | null)[], kind: Kind) => STOCK[kind] - slots.filter((k) => k === kind).length;
/** Something on the island still smokes. Trees can make up for its CO₂, but that is not the way out. */
const smokes = (slots: (Kind | null)[]) => slots.some((k) => k === 'factory' || k === 'car');
const isSolved = (slots: (Kind | null)[]) =>
  zoneOf(co2Of(slots)) === 'good' && has(slots, 'power') && has(slots, 'travel') && !smokes(slots) && filled(slots);

/** A row of little pictures: how much something gives (or needs), and how much of that is there already. */
function Pips({ icon, n, of, className = '' }: { icon: string; n: number; of?: number; className?: string }) {
  return (
    <span className={`lab__pips ${className}`}>
      {Array.from({ length: of ?? n }, (_, i) => (
        <Art key={i} id={icon} className={i < n ? 'lab__pip' : 'lab__pip is-empty'} />
      ))}
    </span>
  );
}

type RGB = [number, number, number];
const mix = (a: RGB, b: RGB, p: number) => `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], p))).join(',')})`;

/** Smog clouds in the sky, from left to right; more of them show up as the CO₂ goes up. */
const SMOG: [number, number, number][] = [
  [250, 46, 92], [380, 30, 80], [120, 52, 78], [500, 54, 86], [330, 70, 70],
  [40, 36, 74], [600, 34, 78], [190, 22, 66], [450, 14, 70], [560, 80, 64],
];

/** What is being dragged: a thing from the tray (`from` null) or from a spot on the island. */
type Drag = { kind: Kind; from: number | null; x: number; y: number; sx: number; sy: number; moved: boolean; over: number | null };

/** Turns a point on the screen into scene units. */
function toScene(svg: SVGSVGElement | null, x: number, y: number) {
  const m = svg?.getScreenCTM();
  if (!m) return null;
  const p = new DOMPoint(x, y).matrixTransform(m.inverse());
  return { x: p.x, y: p.y };
}

/** The spot a thing dropped at this screen point goes to: the nearest one, if the point is on (or just above) the island. */
function spotAt(svg: SVGSVGElement | null, x: number, y: number): number | null {
  const p = toScene(svg, x, y);
  if (!p) return null;
  // Things are held by their middle, so aim a little lower than the finger.
  const fx = p.x;
  const fy = p.y + 24;
  if (((fx - 300) / 285) ** 2 + ((fy - 262) / 100) ** 2 > 1) return null;
  let best = 0;
  SLOTS.forEach(([sx, sy], i) => {
    if (Math.hypot(sx - fx, sy - fy) < Math.hypot(SLOTS[best][0] - fx, SLOTS[best][1] - fy)) best = i;
  });
  return best;
}

type SceneProps = {
  slots: (Kind | null)[];
  co2: number;
  svgRef: RefObject<SVGSVGElement | null>;
  drag: Drag | null;
  onGrab: (i: number, e: ReactPointerEvent) => void;
  onTap: (i: number) => void;
  solved: boolean;
};

/** The polar bear shows how the island is doing. */
const BEAR: Record<Zone, string> = { good: 'polarbear', warm: 'polarbear-worried', hot: 'polarbear-sad' };

function Scene({ slots, co2, svgRef, drag, onGrab, onTap, solved }: SceneProps) {
  const dragging = drag?.moved ? drag : null;
  const t = Math.max(0, Math.min(1, co2 / MAX_CO2));
  const seaY = lerp(318, 262, t);
  const ice = lerp(1, 0.22, t);
  const smog = Math.round(Math.max(0, co2 - 2) * (SMOG.length / (MAX_CO2 - 2)));
  const sick = Math.max(0, t - 0.35) / 0.65;

  return (
    <svg className="lab__scene" viewBox="0 0 640 340" role="img" ref={svgRef}>
      <defs>
        <linearGradient id="lab-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={mix([126, 200, 255], [255, 170, 120], t)} />
          <stop offset="1" stopColor={mix([206, 238, 255], [255, 224, 170], t)} />
        </linearGradient>
        <linearGradient id="lab-far" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5cc8f4" />
          <stop offset="1" stopColor="#2f9be6" />
        </linearGradient>
      </defs>

      {/* sky and the sea far away; wider than the picture, so a wide screen never shows an edge */}
      <rect x="-800" y="-200" width="2240" height="370" fill="url(#lab-sky)" />
      <rect x="-800" y="168" width="2240" height="400" fill="url(#lab-far)" />
      <path d="M-800 168H1440" stroke="#fff" strokeWidth="3" opacity="0.6" />

      {/* the sun: it glares more as it gets hotter */}
      <circle cx="62" cy="58" r={44 + t * 30} fill="#ffd23f" opacity={0.18 + t * 0.3} className="lab__glare" />
      <image href={artUrl('sun')} x="22" y="18" width="80" height="80" className="lab__sun" />

      {/* friendly white clouds, which fade as the smog comes */}
      <g opacity={1 - t} className="lab__drift">
        <Cloud x={170} y={44} s={1} />
        <Cloud x={470} y={34} s={0.8} />
      </g>

      {/* the CO₂ "blanket": smog clouds that pile up in the sky */}
      <g className="lab__drift lab__drift--slow">
        {SMOG.slice(0, smog).map(([x, y, w], i) => (
          <image key={i} href={artUrl('smoke')} x={x - w / 2} y={y - w / 3} width={w} height={w} opacity="0.82" className="lab__smog" />
        ))}
      </g>

      {/* land far away, with a mountain and a thick sheet of ice on it: that ice melts into the sea */}
      <ellipse cx="318" cy="170" rx="150" ry="8" fill="#a9c7a2" stroke="#1f3350" strokeWidth="3" />
      <image href={artUrl('berg')} x="232" y="98" width="78" height="78" />
      <g style={{ transform: `translate(372px, 171px) scale(${ice})` }} className="lab__floe">
        <image href={artUrl('landijs')} x="-54" y="-81" width="110" height="110" />
      </g>

      {/* the ice floe with the polar bear: it melts as well, but it floats, so it does not raise the sea */}
      <g style={{ transform: `translate(580px, 214px) scale(${ice})` }} className="lab__floe">
        <image href={artUrl('ijsschots')} x="-58" y="-30" width="116" height="116" />
      </g>
      <image
        key={solved ? 'happy' : zoneOf(co2)}
        href={artUrl(solved ? 'polarbear-happy' : BEAR[zoneOf(co2)])}
        x={552}
        y={lerp(164, 172, t)}
        width="56"
        height="56"
        className={`lab__bear lab__bear--${solved ? 'happy' : zoneOf(co2)}`}
      />

      {/* the island */}
      <ellipse cx="300" cy="272" rx="262" ry="66" fill="#f3e3b0" stroke="#1f3350" strokeWidth="4" />
      <ellipse cx="300" cy="262" rx="234" ry="52" fill={mix([111, 205, 92], [200, 186, 104], sick)} />
      <ellipse cx="300" cy="252" rx="200" ry="34" fill={mix([140, 222, 112], [214, 202, 122], sick)} />

      {/* people already live here */}
      <image href={artUrl('house')} x="246" y="176" width="62" height="62" />
      <image href={artUrl('house')} x="300" y="182" width="56" height="56" />

      {slots.map((kind, i) => {
        const [x, y] = SLOTS[i];
        const over = dragging?.over === i;
        if (!kind) return <ellipse key={i} cx={x} cy={y - 4} rx="26" ry="9" className={over ? 'lab__slot is-over' : 'lab__slot'} />;
        const h = KINDS[kind].h;
        const lifted = dragging?.from === i;
        return (
          <g
            key={`${i}-${kind}`}
            className={['lab__thing', lifted && 'is-lifted', over && !lifted && 'is-over'].filter(Boolean).join(' ')}
            onPointerDown={(e) => onGrab(i, e)}
            onClick={() => onTap(i)}
          >
            <g className="lab__pop" style={{ transformOrigin: `${x}px ${y}px` }}>
              <ellipse cx={x} cy={y - 2} rx={h * 0.36} ry="6" fill="#1f3350" opacity="0.16" />
              <image href={artUrl(kind)} x={x - h / 2} y={y - h + 4} width={h} height={h} />
              <rect x={x - h / 2} y={y - h + 4} width={h} height={h} fill="transparent" />
              {kind === 'factory' && (
                <image href={artUrl('smoke')} x={x - 14} y={y - h - 24} width="34" height="34" className="lab__puff" />
              )}
              {kind === 'car' && (
                <image href={artUrl('smoke')} x={x + 12} y={y - 30} width="20" height="20" className="lab__puff lab__puff--small" />
              )}
            </g>
          </g>
        );
      })}

      {/* the sea near by: it rises up the beach when it gets too warm */}
      <g className="lab__sea">
        <rect x="-800" y={seaY} width="2240" height="200" fill="#3b9cf2" opacity="0.78" />
        <path
          d={`M-800 ${seaY} ${Array.from({ length: 56 }, () => 'q20 -6 40 0').join(' ')}`}
          fill="none"
          stroke="#fff"
          strokeWidth="3"
          strokeLinecap="round"
          opacity="0.8"
        />
      </g>

      <Thermometer t={t} />
    </svg>
  );
}

function Cloud({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill="#fff" stroke="#1f3350" strokeWidth="3">
      <path d="M-46 14a18 18 0 0 1 8-30 24 24 0 0 1 44-8 20 20 0 0 1 36 12 16 16 0 0 1 2 26z" />
    </g>
  );
}

/** A big friendly thermometer in the corner: green, yellow, red. */
function Thermometer({ t }: { t: number }) {
  const top = 22;
  const bottom = 128;
  const level = lerp(bottom - 30, top + 4, t);
  const colour = t >= HOT_AT / MAX_CO2 ? '#ff5a4e' : t >= WARM_AT / MAX_CO2 ? '#ffb020' : '#3fbf63';
  return (
    <g transform="translate(-60 0)">
      <rect x="640" y="12" width="44" height="152" rx="22" fill="#fff" stroke="#1f3350" strokeWidth="3.5" opacity="0.92" />
      <rect x="654" y={top} width="16" height={bottom - top} rx="8" fill="#e6eef7" />
      <rect x="654" y={level} width="16" height={bottom - level + 10} rx="8" fill={colour} className="lab__mercury" />
      <circle cx="662" cy="140" r="15" fill={colour} stroke="#1f3350" strokeWidth="3" />
      <circle cx="657" cy="135" r="4" fill="#fff" opacity="0.7" />
    </g>
  );
}

/**
 * The island experiment on its own. In the lab building's job on Stadseiland (a `lab` puzzle,
 * see PuzzleRoom.tsx) `onSolved` ends the job; in the replayable room it leads to the questions.
 */
export function LabIsland({ onSolved, button }: { onSolved: () => void; button?: string }) {
  const t = useT();
  const L = t.lab;
  const [slots, setSlots] = useState<(Kind | null)[]>(() => SLOTS.map(() => null));
  const [intro, setIntro] = useState(0); // how many of INTRO are on the island already
  const [full, setFull] = useState(false);
  const [drag, setDrag] = useState<Drag | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const dragNow = useRef<Drag | null>(null);
  // A drag ends in a click as well; that click must not also place or take something.
  const dragged = useRef(false);

  const co2 = co2Of(slots);
  const zone = zoneOf(co2);
  const power = has(slots, 'power');
  const travel = has(slots, 'travel');
  const spots = slots.filter(Boolean).length;
  const allFull = spots === slots.length;
  const showing = intro < INTRO.length;
  const smoky = smokes(slots);
  const solved = !showing && isSolved(slots);

  // How not to do it: the island fills up by itself first.
  useEffect(() => {
    if (!showing) return;
    const timer = window.setTimeout(() => {
      const [spot, kind] = INTRO[intro];
      setSlots((s) => s.map((k, i) => (i === spot ? kind : k)));
      setIntro(intro + 1);
      play('pop');
      if (intro + 1 === INTRO.length) play('bad', { at: 0.15 });
    }, intro === 0 ? 1400 : INTRO_STEP_MS);
    return () => window.clearTimeout(timer);
  }, [intro, showing]);

  // Without a button of its own (in a puzzle room), being solved is the end.
  const ended = useRef(false);
  useEffect(() => {
    if (!solved || button || ended.current) return;
    ended.current = true;
    onSolved();
  }, [solved, button, onSolved]);

  function update(next: (Kind | null)[]) {
    setSlots(next);
    setFull(false);
    if (isSolved(next) && !solved) play('win');
  }

  function place(kind: Kind) {
    if (left(slots, kind) <= 0) return;
    const free = slots.indexOf(null);
    if (free < 0) {
      setFull(true);
      play('bad');
      return;
    }
    play('tok');
    update(slots.map((k, i) => (i === free ? kind : k)));
  }

  function take(i: number) {
    if (solved) return;
    play('flip');
    update(slots.map((k, j) => (j === i ? null : k)));
  }

  // The window listeners go on at once (not in an effect), so even a very quick drag is never missed.
  function grab(kind: Kind, from: number | null, e: ReactPointerEvent) {
    if (solved || showing || e.button > 0 || dragNow.current) return;
    if (from === null && left(slots, kind) <= 0) return;
    const set = (d: Drag | null) => {
      dragNow.current = d;
      setDrag(d);
    };
    set({ kind, from, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false, over: null });
    const move = (ev: PointerEvent) => {
      const d = dragNow.current;
      if (!d) return;
      set({
        ...d,
        x: ev.clientX,
        y: ev.clientY,
        moved: d.moved || Math.hypot(ev.clientX - d.sx, ev.clientY - d.sy) > 8,
        over: spotAt(svg.current, ev.clientX, ev.clientY),
      });
    };
    const up = (ev: PointerEvent) => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      const d = dragNow.current;
      set(null);
      if (!d || !(d.moved || Math.hypot(ev.clientX - d.sx, ev.clientY - d.sy) > 8)) return;
      dragged.current = true;
      window.setTimeout(() => (dragged.current = false), 50);
      if (ev.type === 'pointerup') drop(d, spotAt(svg.current, ev.clientX, ev.clientY));
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  }

  /** Dropped on the island: onto a spot (a thing already there is swapped, or replaced by one from the tray). Dropped off it: gone. */
  function drop(d: Drag, to: number | null) {
    if (to === null) {
      if (d.from !== null) take(d.from);
      return;
    }
    if (to === d.from) return;
    const next = [...slots];
    if (d.from !== null) next[d.from] = next[to];
    next[to] = d.kind;
    play('tok');
    update(next);
  }

  // What the lab says right now.
  const say = showing
    ? L.say.intro
    : solved
      ? L.say.solved
      : full
        ? L.say.full
        : zone === 'hot'
          ? L.say.hot
          : zone === 'warm'
            ? L.say.almost
            : smoky
              ? L.say.smoky
              : !power
                ? L.say.needPower
                : !travel
                  ? L.say.needTravel
                  : L.say.spots;
  const tone = showing ? 'warm' : solved ? 'good' : full ? 'hot' : zone === 'hot' ? 'hot' : zone === 'warm' || smoky ? 'warm' : 'info';

  return (
    <div className="lab">
      <div className="lab__view">
        <Scene
          slots={slots}
          co2={co2}
          svgRef={svg}
          drag={drag}
          onGrab={(i, e) => grab(slots[i]!, i, e)}
          onTap={(i) => !dragged.current && !showing && take(i)}
          solved={solved}
        />
      </div>
      {drag?.moved && (
        <div className={drag.over === null && drag.from !== null ? 'lab__ghost is-away' : 'lab__ghost'} style={{ left: drag.x, top: drag.y }}>
          <Art id={drag.kind} />
        </div>
      )}

      <div className={`lab__say lab__say--${tone}`} key={say.title}>
        <strong>{say.title}</strong>
        <span>{say.text}</span>
      </div>

      {!showing && (
        <div className="lab__needs">
          {(['power', 'travel'] as Need[]).map((need) => {
            const ok = need === 'power' ? power : travel;
            return (
              <span key={need} className={ok ? 'chip chip--good' : 'chip chip--todo'}>
                {ok && <IconCheck size={15} />} {L.needs[need]}
                <Pips icon={NEED_ICON[need]} n={Math.min(amount(slots, need), NEED[need])} of={NEED[need]} />
              </span>
            );
          })}
          <span className={zone === 'good' ? 'chip chip--good' : 'chip chip--todo'}>
            {zone === 'good' ? <IconCheck size={15} /> : <Art id="thermometer" />} {L.needs.cool}
          </span>
          <span className={allFull ? 'chip chip--good' : 'chip chip--todo'}>
            {allFull && <IconCheck size={15} />} {fmt(L.needs.spots, { n: spots, total: slots.length })}
          </span>
        </div>
      )}

      {solved ? (
        button && (
          <button
            className="btn btn--big btn--green lab__next"
            onClick={() => {
              play('tap');
              onSolved();
            }}
          >
            {button}
          </button>
        )
      ) : (
        <div className="lab__tray">
          {TRAY.map((kind) => {
            const { gives, n, co2: smoke } = KINDS[kind];
            const rest = left(slots, kind);
            return (
              <button
                key={kind}
                className={[
                  'lab__pick',
                  drag?.moved && drag.from === null && drag.kind === kind && 'is-lifted',
                  rest <= 0 && 'is-empty',
                ]
                  .filter(Boolean)
                  .join(' ')}
                disabled={showing || rest <= 0}
                onPointerDown={(e) => grab(kind, null, e)}
                onClick={() => !dragged.current && place(kind)}
              >
                <span className="lab__pick-count">×{rest}</span>
                <Art id={kind} className="lab__pick-art" />
                <span className="lab__pick-name">{L.things[kind]}</span>
                <span className="lab__pick-gives">
                  {gives && <Pips icon={NEED_ICON[gives]} n={n!} />}
                  {smoke > 0 && <Pips icon="smoke" n={smoke} className="lab__pips--smoke" />}
                  {smoke < 0 && <Pips icon="leaf" n={-smoke} className="lab__pips--leaf" />}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/** The lab room: the island experiment, then three questions. */
export function Lab({ onFinish }: GameProps) {
  const t = useT();
  const L = t.lab;
  const [question, setQuestion] = useState<number | null>(null);
  const [chosen, setChosen] = useState<number | null>(null);
  const [correct, setCorrect] = useState(0);

  if (question === null) return <LabIsland onSolved={() => setQuestion(0)} button={L.toQuestions} />;

  const q = L.questions[question];
  const answer = ANSWER_KEY[question];
  const next = () => {
    play('tap');
    if (question + 1 >= L.questions.length) {
      onFinish({
        stars: correct as Stars,
        scoreText: fmt(L.score, { n: correct, total: L.questions.length }),
      });
    } else {
      setChosen(null);
      setQuestion(question + 1);
    }
  };
  return (
    <div className="lab lab--quiz">
      <div className="hud">
        <span className="chip">{fmt(L.questionOf, { n: question + 1, total: L.questions.length })}</span>
        <span className="chip chip--good">
          <IconCheck size={16} /> {correct}
        </span>
      </div>
      <div className="question">
        <Art id="klimaatlab" className="question__art" />
        <p>{q.q}</p>
      </div>
      <div className="options">
        {q.options.map((option, i) => (
          <button
            key={i}
            className={`option${chosen === null ? '' : i === answer ? ' is-best' : chosen === i ? ' is-wrong' : ' is-dim'}`}
            disabled={chosen !== null}
            onClick={() => {
              setChosen(i);
              if (i === answer) setCorrect(correct + 1);
              play(i === answer ? 'good' : 'bad');
            }}
          >
            <span className="option__body">
              <span className="option__label">{option}</span>
            </span>
          </button>
        ))}
      </div>
      {chosen !== null && (
        <div className="after" ref={(el) => el?.scrollIntoView({ behavior: 'smooth', block: 'end' })}>
          <p className={chosen === answer ? 'feedback feedback--ok' : 'feedback feedback--wrong'}>
            {chosen === answer ? t.common.correct : t.common.wrong}
          </p>
          <p className="after__explain">{q.explain}</p>
          <button className="btn btn--big btn--blue" onClick={next}>
            {t.common.next}
          </button>
        </div>
      )}
    </div>
  );
}
