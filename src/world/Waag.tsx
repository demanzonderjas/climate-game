import './css/hs.css';
import './css/sum.css';
import './Waag.css';
import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Art } from '../components/Art';
import { fmt } from '../i18n';
import { play } from '../lib/sound';
import { useWindowSize } from '../lib/useWindowSize';
import { shuffle } from '../lib/util';
import type { Game } from './houseKit';
import { Group } from './Sum';

// De Waag on Boereneiland: the old weigh house, where you weigh what food costs the earth.
// A plate of beans fills you up just as well as a plate of meat (the same protein), but the animal
// first has to eat plants itself, drink, and have land for its feed, and a cow burps methane.
// Each visit is a few rounds:
//   weigh   the scale with two plates: drag the drop (or the cloud, ...) onto the plate that costs more;
//           then the pans fill up with what each costs and the scale tips
//   count   how many does one plate cost? count the pictures, drag the number onto the question mark
//   save    meat or beans: how many fewer is that?
//   double  two plates of the same: how many together? (from the third visit on)
//
// The numbers are pictures to count, not real units, so they are small. They follow the real order and
// roughly the real ratios, per portion with the same protein, rounded so a child can count them:
//   plants eaten: feed per kg of food (Alexander et al. 2016: chicken ~3, pork ~6, beef much more,
//                 a lot of it grass); beans are eaten themselves, so 1
//   water:        Mekonnen & Hoekstra 2012, litres per gram of protein: pulses 19, chicken 34, pork 57, beef 112
//   land and CO2: Poore & Nemecek 2018, per 100 g protein: pulses 7 m² / 0.8 kg, chicken 7 / 5.7,
//                 pork 11 / 7.6, beef from dairy cows 22 / 17 (most Dutch beef); land is relative to peas (3.4 m²)

export type Food = 'plant' | 'kip' | 'varken' | 'koe';
export type Measure = 'feed' | 'water' | 'land' | 'co2';

export const COST: Record<Food, Record<Measure, number>> = {
  plant: { feed: 1, water: 2, land: 1, co2: 1 },
  kip: { feed: 3, water: 4, land: 2, co2: 5 },
  varken: { feed: 6, water: 6, land: 3, co2: 7 },
  koe: { feed: 12, water: 12, land: 7, co2: 15 },
};
const FOOD_ART: Record<Food, string> = { plant: 'bonen', kip: 'kip', varken: 'varken', koe: 'koe' };
const MEASURE_ART: Record<Measure, string> = { feed: 'voerbak', water: 'water', land: 'stuk-land', co2: 'smoke' };
const ANIMALS: Food[] = ['kip', 'varken', 'koe'];
const MEASURES: Measure[] = ['feed', 'water', 'land', 'co2'];

type Round =
  | { kind: 'weigh'; m: Measure; a: Food; b: Food }
  | { kind: 'count'; m: Measure; food: Food }
  | { kind: 'save'; m: Measure; food: Food }
  | { kind: 'double'; m: Measure; food: Food };

/** The rounds of one visit: more of them, and harder ones, when the child comes back. */
function makeRounds(plays: number): Round[] {
  const kinds: Round['kind'][] =
    plays === 0 ? ['weigh', 'count', 'weigh', 'save', 'weigh'] : ['weigh', 'count', 'save', 'weigh', plays >= 2 ? 'double' : 'count', 'save'];
  // Every measure and every animal comes by in turn, so a visit is about plants, water, land and air,
  // and about the chicken, the pig and the cow.
  let ms: Measure[] = [];
  let as: Food[] = [];
  const animal = (ok: (f: Food) => boolean = () => true) => {
    if (!as.some(ok)) as = shuffle(ANIMALS);
    const f = as.find(ok) ?? ANIMALS.find(ok)!;
    as = as.filter((x) => x !== f);
    return f;
  };
  return kinds.map((kind) => {
    if (!ms.length) ms = shuffle(MEASURES);
    const m = ms.pop()!;
    if (kind === 'weigh') {
      // At first always beans against an animal; later also two animals.
      const pair = plays > 0 && Math.random() < 0.4 ? shuffle(ANIMALS).slice(0, 2) : ['plant' as Food, animal()];
      const [a, b] = shuffle(pair);
      return { kind, m, a, b };
    }
    // Two plates must stay countable: only animals whose number is small enough.
    const food = kind === 'double' ? animal((f) => COST[f][m] <= 7) : animal();
    return { kind, m, food };
  });
}

const answerOf = (r: Exclude<Round, { kind: 'weigh' }>) => {
  const n = COST[r.food][r.m];
  return r.kind === 'count' ? n : r.kind === 'save' ? n - COST.plant[r.m] : n * 2;
};

/** The right number and two close ones, in a random order. */
function choicesFor(answer: number): number[] {
  const near = shuffle([-3, -2, -1, 1, 2, 3].map((d) => answer + d).filter((n) => n > 0));
  return shuffle([answer, ...near.slice(0, 2)]);
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Dragging something onto a place marked `data-zone`; a tap is handled by the thing's own onClick. */
function useDrop<T>(drop: (value: T, zone: string) => void) {
  type Drag = { value: T; x: number; y: number; sx: number; sy: number; moved: boolean; over: string | null };
  const [drag, setDragState] = useState<Drag | null>(null);
  const now = useRef<Drag | null>(null);
  const dragged = useRef(false);
  const set = (d: Drag | null) => {
    now.current = d;
    setDragState(d);
  };
  const zoneAt = (x: number, y: number) => document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-zone]')?.dataset.zone ?? null;
  useEffect(() => {
    if (!drag) return;
    const move = (e: PointerEvent) => {
      const d = now.current;
      if (d) set({ ...d, x: e.clientX, y: e.clientY, moved: d.moved || Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 8, over: zoneAt(e.clientX, e.clientY) });
    };
    const up = (e: PointerEvent) => {
      const d = now.current;
      set(null);
      if (!d || !(d.moved || Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 8)) return;
      dragged.current = true;
      window.setTimeout(() => (dragged.current = false), 50);
      const zone = zoneAt(e.clientX, e.clientY);
      if (zone) drop(d.value, zone);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drag !== null]);
  return {
    drag,
    grab: (value: T, e: ReactPointerEvent) => set({ value, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false, over: null }),
    /** True just after a drag ended, so the click that follows it is not also a tap. */
    wasDrag: () => dragged.current,
  };
}

export function Waag({ h, tell, finish, plays }: Game) {
  const w = h.waag;
  const { vw } = useWindowSize();
  const rounds = useMemo(() => makeRounds(plays), [plays]);
  const [i, setI] = useState(0);
  /** weigh: the pan that was chosen; the sums: the number on the question mark. */
  const [given, setGiven] = useState<string | number | null>(null);
  const [wrong, setWrong] = useState(0);
  const [solved, setSolved] = useState(false);
  const score = useRef(0);
  const reset = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(reset.current), []);
  const r = rounds[i];
  const m = w.measures[r.m];
  const plate = (f: Food) => fmt(w.plate, { food: w.foods[f] });
  const units = (n: number) => `${n} ${n === 1 ? m.one : m.many}`;
  const fact = m.facts[i % m.facts.length];
  // The number buttons of this round, in a fixed order (picked once, so a redraw does not change them).
  const choices = useMemo(() => (r.kind === 'weigh' ? [] : choicesFor(answerOf(r)).sort((a, b) => a - b)), [r]);

  // What Bo asks at the start of each round.
  const question = (() => {
    if (r.kind === 'weigh') return fmt(w.weigh, { name: m.name, a: plate(r.a), b: plate(r.b), one: m.one });
    if (r.kind === 'count') return fmt(w.count, { many: m.many, plate: plate(r.food) });
    if (r.kind === 'save') return fmt(w.save, { a: cap(plate(r.food)), x: COST[r.food][r.m], b: cap(plate('plant')), y: COST.plant[r.m], many: m.many });
    return fmt(w.double, { plate: plate(r.food), many: m.many });
  })();
  useEffect(() => {
    // The first round starts with Bo's welcome (House.tsx); from then on Bo asks the question.
    if (i > 0) tell(question);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i]);

  const weighAnswer = (pan: Food) => {
    if (solved || r.kind !== 'weigh') return;
    const heavy = COST[r.a][r.m] > COST[r.b][r.m] ? r.a : r.b;
    const light = heavy === r.a ? r.b : r.a;
    const right = pan === heavy;
    if (right) score.current += 1;
    // Onto the pan, the beam tips, and then whether it was right.
    play('clank', { vol: 0.6 });
    play('creak', { at: 0.08, dur: 0.4 });
    play(right ? 'good' : 'bad', { at: 0.35 });
    setGiven(pan);
    setSolved(true);
    const how = fmt(w.weighed, { a: cap(plate(heavy)), x: units(COST[heavy][r.m]), b: plate(light), y: units(COST[light][r.m]) });
    tell(`${right ? h.right : h.notQuite} ${how} ${fact}`, right ? 'good' : 'wrong');
  };
  const sumAnswer = (n: number) => {
    if (solved || r.kind === 'weigh') return;
    setGiven(n);
    if (n === answerOf(r)) {
      if (!wrong) score.current += 1;
      play('good');
      setSolved(true);
      tell(`${h.right} ${fact}`, 'good');
    } else {
      play('bad');
      setWrong((k) => k + 1);
      // Counting gets numbers under the pictures; 'how many fewer' gets crosses on the ones you save.
      tell(r.kind === 'save' ? w.tryAgainSave : w.tryAgain, 'wrong');
      reset.current = window.setTimeout(() => setGiven(null), 700);
    }
  };
  const { drag, grab, wasDrag } = useDrop<string | number>((value, zone) => {
    if (zone === 'slot' && typeof value === 'number') sumAnswer(value);
    else if (zone.startsWith('pan:')) weighAnswer(zone.slice(4) as Food);
  });
  const next = () => {
    play('tap');
    if (i + 1 >= rounds.length) return finish(score.current, rounds.length);
    setI(i + 1);
    setGiven(null);
    setWrong(0);
    setSolved(false);
  };

  // The pictures get smaller the more there are to count.
  const size = Math.round(Math.max(24, Math.min(48, (Math.min(vw, 900) - 160) / 12)));
  const help = wrong > 0;

  return (
    <div className="hs__quiz wg">
      <p className="hs__count">
        <Art id={MEASURE_ART[r.m]} className="wg__chip" />
        {cap(m.name)} · {fmt(h.question, { n: i + 1, total: rounds.length })}
      </p>
      {i === 0 && !solved && !given && <p className="wg__ask">{question}</p>}

      {r.kind === 'weigh' ? (
        <Scale
          round={r}
          shown={solved}
          over={drag?.moved ? drag.over : null}
          chosen={typeof given === 'string' ? (given as Food) : null}
          size={Math.round(size * 0.7)}
          plate={plate}
          onPan={(f) => !wasDrag() && weighAnswer(f)}
        />
      ) : (
        <div className="wg__sum">
          <div className="sum__pics wg__pics">
            {r.kind === 'save' ? (
              <div className="wg__rows">
                <Row food={r.food} label={plate(r.food)}>
                  <Group art={MEASURE_ART[r.m]} n={COST[r.food][r.m]} crossed={help || solved ? answerOf(r) : 0} size={size} />
                </Row>
                <Row food="plant" label={plate('plant')}>
                  <Group art={MEASURE_ART[r.m]} n={COST.plant[r.m]} size={size} />
                </Row>
              </div>
            ) : (
              <>
                <Row food={r.food} label={r.kind === 'double' ? `2 × ${plate(r.food)}` : plate(r.food)} />
                <span className="sum__op">=</span>
                <Group art={MEASURE_ART[r.m]} n={COST[r.food][r.m]} from={help ? 1 : undefined} size={size} />
                {r.kind === 'double' && (
                  <>
                    <span className="sum__op">+</span>
                    <Group art={MEASURE_ART[r.m]} n={COST[r.food][r.m]} from={help ? COST[r.food][r.m] + 1 : undefined} size={size} />
                  </>
                )}
              </>
            )}
          </div>
          <div className="sum__line">
            {r.kind === 'save' && (
              <>
                <span className="sum__num">{COST[r.food][r.m]}</span>
                <span className="sum__op">−</span>
                <span className="sum__num">{COST.plant[r.m]}</span>
                <span className="sum__op">=</span>
              </>
            )}
            {r.kind === 'double' && (
              <>
                <span className="sum__num">{COST[r.food][r.m]}</span>
                <span className="sum__op">+</span>
                <span className="sum__num">{COST[r.food][r.m]}</span>
                <span className="sum__op">=</span>
              </>
            )}
            <div
              data-zone="slot"
              className={['sum__slot', drag?.moved && drag.over === 'slot' && 'is-over', solved && 'is-right', given !== null && !solved && 'is-wrong'].filter(Boolean).join(' ')}
            >
              {given ?? '?'}
            </div>
            <Art id={MEASURE_ART[r.m]} className="wg__unit" />
          </div>
          {!solved && (
            <div className="sum__choices">
              {choices.map((n) => (
                <button
                  key={n}
                  className={drag?.value === n && drag.moved ? 'sum__choice is-lifted' : 'sum__choice'}
                  onPointerDown={(e) => grab(n, e)}
                  onClick={() => !wasDrag() && sumAnswer(n)}
                  style={{ touchAction: 'none' }}
                >
                  {n}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* The weight to drag onto a pan. */}
      {r.kind === 'weigh' && !solved && (
        <button
          className={drag?.moved ? 'wg__weight is-lifted' : 'wg__weight'}
          onPointerDown={(e) => grab(r.m, e)}
          style={{ touchAction: 'none' }}
          aria-label={m.one}
        >
          <Art id={MEASURE_ART[r.m]} />
        </button>
      )}

      {solved && (
        <button className="btn btn--big btn--green btn--pulse" onClick={next}>
          {i + 1 >= rounds.length ? h.done : h.next}
        </button>
      )}

      {drag && drag.moved && (
        <div className={drag.over ? 'wg__ghost is-over' : 'wg__ghost'} style={{ left: drag.x, top: drag.y }}>
          {typeof drag.value === 'number' ? drag.value : <Art id={MEASURE_ART[r.m]} />}
        </div>
      )}
    </div>
  );
}

/** A plate of food: its picture and what it is. */
function Row({ food, label, children }: { food: Food; label: string; children?: React.ReactNode }) {
  return (
    <div className="wg__row">
      <div className="wg__food">
        <Art id={FOOD_ART[food]} />
        <span>{label}</span>
      </div>
      {children}
    </div>
  );
}

/** The balance with a plate on each pan. Once weighed, the pans fill up and the heavier side goes down. */
function Scale({
  round, shown, over, chosen, size, plate, onPan,
}: {
  round: Extract<Round, { kind: 'weigh' }>;
  shown: boolean;
  over: string | null;
  chosen: Food | null;
  size: number;
  plate: (f: Food) => string;
  onPan: (f: Food) => void;
}) {
  const { a, b, m } = round;
  const [x, y] = [COST[a][m], COST[b][m]];
  // Tilt: more on the left pulls the left side down (a negative angle). At least 6 degrees, so the scale
  // tips for all to see even when the pans differ by one (1 against 2 pieces of land); at most 14.
  const tilt = shown && x !== y ? Math.sign(y - x) * Math.max(6, Math.min(14, Math.abs(y - x) * 2)) : 0;
  const heavy = x > y ? a : b;
  // Everything is placed in cqw, hundredths of the scale's width, so the picture parts fit at any size.
  // The rings at the ends of the beam (art waag-balk) lie BEAM_X to either side of the hub and BEAM_Y below it;
  // when the beam turns, they turn with it around the hub, and each pan hangs straight down from its ring.
  const rad = (tilt * Math.PI) / 180;
  const ring = (side: -1 | 1) => ({
    x: HUB_X + side * BEAM_X * Math.cos(rad) - BEAM_Y * Math.sin(rad),
    y: HUB_Y + side * BEAM_X * Math.sin(rad) + BEAM_Y * Math.cos(rad),
  });
  const pan = (f: Food, n: number, side: -1 | 1) => {
    const r = ring(side);
    return (
      <button
        data-zone={`pan:${f}`}
        className={[
          'wg__pan',
          over === `pan:${f}` && 'is-over',
          shown && chosen === f && (f === heavy ? 'is-right' : 'is-wrong'),
        ].filter(Boolean).join(' ')}
        style={{ left: `${r.x - PAN_W / 2}cqw`, top: `${r.y - PAN_RING}cqw` }}
        onClick={() => onPan(f)}
        disabled={shown}
      >
        <span className="wg__dish">
          <Art id="waag-schaal" className="wg__bowl" />
          <Art id={FOOD_ART[f]} className="wg__on" />
        </span>
        <span className="wg__label">{plate(f)}</span>
        {shown && (
          <span className="wg__load">
            <Group art={MEASURE_ART[m]} n={n} size={size} />
            <b>{n}</b>
          </span>
        )}
      </button>
    );
  };
  // Once weighed, the pictures hang below the pans, past the foot of the stand: make room for them.
  const rows = Math.ceil(Math.max(x, y) / 5);
  return (
    <div className="wg__scale" style={shown ? { marginBottom: rows * (size + 6) + 36 } : undefined}>
      <Art id="waag-stand" className="wg__stand" />
      <Art id="waag-balk" className="wg__beam" style={{ transform: `rotate(${tilt}deg)` }} />
      {pan(a, x, -1)}
      {pan(b, y, 1)}
    </div>
  );
}

// Where the parts of the scale meet, in cqw (see Scale). Read off the art: the beam is 80 wide with its
// hub at 41% of its height and its rings 7.3% in from the ends, at 77% of its height; the pan is 30 wide
// and hangs from a ring 1.8 below its top.
const BEAM_W = 80;
const BEAM_H = (BEAM_W * 182) / 640;
const HUB_X = 50;
const HUB_Y = 2 + BEAM_H * 0.41;
const BEAM_X = BEAM_W * (0.5 - 0.073);
const BEAM_Y = BEAM_H * (0.77 - 0.41);
const PAN_W = 30;
const PAN_RING = 1.8;
