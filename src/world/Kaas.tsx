import './css/kz.css';
import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Art, artUrl } from '../components/Art';
import { fmt, useT } from '../i18n';
import { isles as NL } from '../i18n/nl-isles';
import { hold, play } from '../lib/sound';
import { mid } from './GhostHand';
import { HintButton, carryPic, move, spot, useDemo } from './useDemo';

// Inside the cheese dairy on Boereneiland. The vat is full of the milk you brought (four buckets, 40 litres),
// and you make one cheese from it, step by step, with your hands. You always see what you do:
//
//   guess   a question first: how much milk does a cow give in a day?
//   warm    hold the fire on until the milk is 32 degrees (it starts to steam)
//   rennet  hold the bottle over the vat: it tips and the drops fall in; then the milk sets like pudding
//   cut     pull the cheese harp right through the milk, three times: you see the cuts, then the cubes
//   scoop   take curd out of the vat and drag it into the mould, three times (the whey stays for the pigs)
//   press   push the press down: the whey squeezes out of the holes
//   sum     a sum: 40 litres of milk make how many kilos of cheese?
//   brine   drag the cheese into the salty bath: it floats there a while
//   shelf   a puzzle: put three ripening cheeses in order, young to old
//
// Everything you can drag can also be tapped: then it happens by itself.

type Props = { onDone: (made: boolean) => void; debug?: boolean; /** Cheeses made before this one: picks the questions. */ round?: number };

const STEPS = ['guess', 'warm', 'rennet', 'cut', 'scoop', 'press', 'sum', 'brine', 'shelf', 'done'] as const;
type Step = (typeof STEPS)[number];

/** The milk in the vat: four buckets of 10 litres; 10 litres make 1 kilo. */
const LITRES = 40;
const KILOS = LITRES / 10;
const START_TEMP = 12;
const WARM = 32;
const CUTS = 3;
const SCOOPS = 3;
const PRESSES = 3;
/** How far (in parts of the mould's width) you push the press down for one squeeze. */
const PUSH = 0.28;
/** Seconds of pouring for the rennet, and of waiting while the milk sets. */
const POUR = 1.6;
const SET = 2.6;
/** The milk in the vat picture (kaasketel, as parts of its square): middle and half sizes of its surface. */
const MILK = { x: 0.497, y: 0.261, rx: 0.353, ry: 0.097 };
/** A cut only counts when it goes this far across the milk (part of the picture's width). */
const CUT_SPAN = 0.38;
/**
 * The questions. Every new cheese takes the next one from each list, so making more cheese teaches more.
 * Texts by id in CheeseText (facts, sums, shelves); here the numbers and the pictures.
 */
type Unit = 'litre' | 'kilo' | 'stomachs' | 'hours';
/** A picture above a question: things (a few of the same, or half of one) and short bits of text. */
type Pic = { art: string; n?: number; half?: boolean; small?: boolean; tag?: string } | { text: string } | { arrow: true };
/**
 * A picture is one row, or several: then the first row is the worked example (the rule), the last the question.
 * `solved` is true once the right answer is picked, so the picture can show the answer.
 */
type Quiz = { id: string; right: number; choices: number[]; unit: Unit; pic: (u: (unit: Unit | 'whey', n?: number) => string, solved: boolean) => Pic[] | Pic[][] };
const FACTS: Quiz[] = [
  { id: 'milk', right: 25, choices: [2, 25, 200], unit: 'litre', pic: () => [{ art: 'koe' }, { arrow: true }, { art: 'melkemmer' }, { text: '?' }] },
  { id: 'water', right: 100, choices: [10, 100, 1000], unit: 'litre', pic: () => [{ art: 'koe' }, { text: '?' }] },
  { id: 'stomachs', right: 4, choices: [1, 2, 4], unit: 'stomachs', pic: () => [{ art: 'koe' }, { text: '?' }] },
  { id: 'eat', right: 8, choices: [1, 8, 20], unit: 'hours', pic: () => [{ art: 'koe' }, { text: '?' }] },
];
const SUMS: Quiz[] = [
  {
    id: 'kilo',
    right: KILOS,
    choices: [KILOS, LITRES, 10],
    unit: 'kilo',
    // The rule (one bucket of 10 litres makes one small cheese of 1 kilo), then the same picture with four buckets.
    // Once answered, the cheese at the end turns into four small ones: one for every bucket.
    pic: (u, solved) => [
      [{ art: 'melkemmer' }, { text: `10 ${u('litre')}` }, { arrow: true }, { art: 'kaas-jong', small: true }, { text: `1 ${u('kilo', 1)}` }],
      [
        { art: 'melkemmer', n: 4, tag: `10 ${u('litre')}` },
        { text: `${LITRES} ${u('litre')}` },
        { arrow: true },
        solved ? { art: 'kaas-jong', n: KILOS, small: true, tag: `1 ${u('kilo', 1)}` } : { art: 'kaas-jong', small: true },
        { text: `${solved ? KILOS : '?'} ${u('kilo')}` },
      ],
    ],
  },
  { id: 'buckets', right: LITRES, choices: [14, LITRES, 400], unit: 'litre', pic: (u) => [{ art: 'melkemmer', n: 4 }, { text: `4 × 10 ${u('litre')} = ?` }] },
  { id: 'whey', right: LITRES - KILOS, choices: [KILOS, LITRES - KILOS, LITRES + KILOS], unit: 'litre', pic: (u) => [{ text: `${LITRES} ${u('litre')}` }, { arrow: true }, { art: 'kaas-jong' }, { text: `${KILOS} ${u('kilo')} + ? ${u('litre')} ${u('whey')}` }] },
  { id: 'half', right: KILOS / 2, choices: [KILOS / 2, KILOS * 2, KILOS - 1], unit: 'kilo', pic: (u) => [{ art: 'kaas-jong' }, { text: `${KILOS} ${u('kilo')}` }, { arrow: true }, { art: 'kaas-jong', half: true, n: 2 }, { text: `? ${u('kilo')}` }] },
  { id: 'days', right: 50, choices: [27, 50, 75], unit: 'litre', pic: (u) => [{ art: 'koe' }, { text: `25 ${u('litre')} × 2 = ?` }] },
];
/** The puzzle at the end: put the things on the shelf in the right order. Paler cheese is younger. */
type Shelf = { id: string; items: { art: string; style?: React.CSSProperties }[] };
const SHELVES: Shelf[] = [
  {
    id: 'ages',
    items: [
      { art: 'kaas-jong', style: { filter: 'saturate(0.6) brightness(1.12)' } },
      { art: 'kaas-jong', style: { filter: 'saturate(1.3) brightness(0.98) hue-rotate(-6deg)' } },
      { art: 'kaas-jong', style: { filter: 'sepia(0.35) saturate(2.4) brightness(0.86) hue-rotate(-12deg)' } },
    ],
  },
  { id: 'steps', items: [{ art: 'melkemmer' }, { art: 'kaasketel-wrongel' }, { art: 'kaasvorm-geperst' }, { art: 'kaas-jong' }] },
  {
    id: 'sizes',
    items: [
      { art: 'kaas-jong', style: { transform: 'scale(0.5)' } },
      { art: 'kaas-jong', style: { transform: 'scale(0.75)' } },
      { art: 'kaas-jong', style: { transform: 'scale(1)' } },
    ],
  },
];

type Target = 'vat' | 'mould' | 'bath' | `slot${number}`;
type Drag = { what: string; x: number; y: number; sx: number; sy: number; moved: boolean; over: Target | null };
type Pt = [number, number];

const shuffle = <T,>(list: T[]) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const inMilk = ([u, v]: Pt, pad = 1.1) => ((u - MILK.x) / MILK.rx) ** 2 + ((v - MILK.y) / MILK.ry) ** 2 <= pad;

/** One part of a question's picture: a thing (alone, a few, or two halves), a bit of text, or an arrow. */
function renderPic(p: Pic, k: number) {
  if ('text' in p) return <b key={`pic${k}`}>{p.text}</b>;
  if ('arrow' in p)
    return (
      <span key={`pic${k}`} className="kz__arrow">
        →
      </span>
    );
  if (p.half)
    return (
      <span key={`pic${k}`} className="kz__halves">
        <Art id={p.art} className="kz__half kz__half--l" />
        <Art id={p.art} className="kz__half kz__half--r" />
      </span>
    );
  if (p.n || p.tag)
    return (
      <span key={`pic${k}`} className={['kz__buckets', p.small && 'is-small', (p.n ?? 1) === 1 && 'is-one', (p.n ?? 1) > 2 && 'is-many'].filter(Boolean).join(' ')}>
        {Array.from({ length: p.n ?? 1 }, (_, i) => (
          <span key={i} className="kz__thing">
            <Art id={p.art} />
            {p.tag && <small>{p.tag}</small>}
          </span>
        ))}
      </span>
    );
  return <Art key={`pic${k}`} id={p.art} className={p.small ? 'is-small' : ''} />;
}

export function Kaas({ onDone, debug, round = 0 }: Props) {
  const t = useT();
  const c = (t.isles.boer.farm ?? NL.boer.farm!).cheese;
  /** This cheese's questions: the next of each kind. */
  const fact = FACTS[round % FACTS.length];
  const sum = SUMS[round % SUMS.length];
  const shelf = SHELVES[round % SHELVES.length];
  const factT = c.facts[fact.id];
  /** The word after a number: one litre, two litres. */
  const unitOf = (unit: Unit | 'whey', n = 2) => c.units[unit][n === 1 ? 0 : 1];
  const sumT = c.sums[sum.id];
  const shelfT = c.shelves[shelf.id];
  const [step, setStep] = useState<Step>('guess');
  const [say, setSay] = useState(factT.ask);
  /** How the bubble reads: the task at hand, a mistake, or something you just learned (yellow). */
  const [tone, setTone] = useState<'task' | 'bad' | 'learn'>('task');
  /** Between two steps (while you read what you learned) nothing can be done. */
  const [busy, setBusy] = useState(false);
  /** While you read what you learned: what happens when you tap 'Verder'. */
  const [onward, setOnward] = useState<{ go: () => void; since: number } | null>(null);
  /** Tapped the cross halfway: first asked whether you really want to stop. */
  const [leaving, setLeaving] = useState(false);
  const [temp, setTemp] = useState(START_TEMP);
  const [heating, setHeating] = useState(false);
  /** The rennet: how much is poured (0-1), and since when the milk is setting. */
  const [poured, setPoured] = useState(0);
  const [setting, setSetting] = useState(false);
  /** The cuts through the milk (lines, in parts of the vat picture), and the one you are making now. */
  const [cuts, setCuts] = useState<Pt[][]>([]);
  const [stroke, setStroke] = useState<Pt[]>([]);
  const strokeRef = useRef<Pt[]>([]);
  const spentRef = useRef<{ u: number; dir: number } | null>(null);
  const [scoops, setScoops] = useState(0);
  const [presses, setPresses] = useState(0);
  const [squash, setSquash] = useState(0);
  /** How far you are pushing the press down right now (0 to 1: one squeeze); null when you are not holding it. */
  const [push, setPush] = useState<number | null>(null);
  const pressesRef = useRef(0);
  const [floating, setFloating] = useState(false);
  const [bounce, setBounce] = useState<Target | null>(null);
  /** The answers tried so far: the wrong ones turn red, the right one green (and then you cannot pick again). */
  const [wrongPicks, setWrongPicks] = useState<number[]>([]);
  const [rightPick, setRightPick] = useState<number | null>(null);
  const [shook, setShook] = useState(0);
  /** The shelf: which cheese (by age) stands in each slot; and the cheeses still to place, in a mixed order. */
  const [slots, setSlots] = useState<(number | null)[]>(() => shelf.items.map(() => null));
  const tray = useMemo(() => shuffle(shelf.items.map((_, i) => i)), [shelf]);
  const guessChoices = useMemo(() => shuffle(fact.choices), [fact]);
  const sumChoices = useMemo(() => shuffle(sum.choices), [sum]);

  const [drag, setDragState] = useState<Drag | null>(null);
  const dragRef = useRef<Drag | null>(null);
  const setDrag = (d: Drag | null) => {
    dragRef.current = d;
    setDragState(d);
  };
  const dragged = useRef(false);
  const refs = useRef<Partial<Record<Target, HTMLElement | null>>>({});
  const ref = (k: Target) => (el: HTMLElement | null) => {
    refs.current[k] = el;
  };

  const talk = (text: string, bad = false) => {
    setSay(text);
    setTone(bad ? 'bad' : 'task');
  };
  /**
   * Something learned: it fills the bubble (yellow) and stays until you tap 'Verder' (or the bubble itself).
   * Nothing moves on by itself, so a slow reader has all the time and a quick one does not have to wait.
   */
  const pause = (text: string, then: () => void) => {
    setSay(text);
    setTone('learn');
    setBusy(true);
    setOnward({ go: then, since: performance.now() });
  };
  const goOn = () => {
    // Not within half a second: a double tap on 'Verder' must not skip the next thing to read.
    if (!onward || performance.now() - onward.since < 500) return;
    play('tap');
    setOnward(null);
    setBusy(false);
    onward.go();
  };
  /** Arriving at a step: its task in the bubble. */
  const arrive = (to: Step) => {
    setStep(to);
    if (to === 'done') {
      play('win');
      // The end in two bubbles: first that the cheese is ready and what it took, then what that means.
      const first = c.done.slice(0, 2).join(' ');
      const rest = c.done.slice(2).join(' ');
      if (rest) pause(first, () => talk(rest));
      else talk(first);
    } else if (to === 'sum') talk(fmt(sumT.ask, { l: LITRES, n: KILOS }));
    else if (to === 'shelf') talk(shelfT.ask);
    else talk(c.do[to] ?? '');
  };
  /** On to the next step: first what you learned, in the bubble; then (after 'Verder') the new task. */
  const next = (from: Step) => {
    const to = STEPS[STEPS.indexOf(from) + 1];
    const learn = c.learn[from];
    if (learn) return pause(learn, () => arrive(to));
    setBusy(true);
    window.setTimeout(() => {
      setBusy(false);
      arrive(to);
    }, 900);
  };

  // ---------- warming the milk: hold the button ----------

  useEffect(() => {
    if (!heating || step !== 'warm' || busy) return;
    const id = window.setInterval(() => setTemp((v) => Math.min(WARM, v + 1)), 90);
    return () => window.clearInterval(id);
  }, [heating, step, busy]);
  // The milk simmers while the fire is on, louder and higher with every degree (and stops by itself after).
  useEffect(() => {
    if (!heating || step !== 'warm' || busy) return;
    const hot = (temp - START_TEMP) / (WARM - START_TEMP);
    hold('boil', 0.35 + hot * 0.65, 0.7 + hot * 0.6, 0.25);
  }, [temp, heating, step, busy]);
  useEffect(() => {
    if (step === 'warm' && temp >= WARM && !busy) {
      setHeating(false);
      play('good');
      next('warm');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [temp, step]);
  // Let go too soon and the milk cools a little.
  useEffect(() => {
    if (heating || step !== 'warm' || temp <= START_TEMP || temp >= WARM) return;
    const id = window.setInterval(() => setTemp((v) => Math.max(START_TEMP, v - 1)), 400);
    return () => window.clearInterval(id);
  }, [heating, step, temp]);

  // ---------- the rennet: pour it while the bottle is over the vat ----------

  const pouringNow = step === 'rennet' && !busy && !setting && drag?.what === 'stremsel' && drag.over === 'vat';
  const settingStarted = useRef(false);
  const startSetting = () => {
    // Once only: the bottle can be held over the vat, dropped on it or tapped.
    if (settingStarted.current) return;
    settingStarted.current = true;
    setDrag(null);
    setPoured(1);
    setSetting(true);
    play('pour', { dur: 0.5, vol: 0.7 });
    play('good', { at: 0.25 });
    talk(c.do.setting ?? '');
    window.setTimeout(() => {
      setSetting(false);
      next('rennet');
    }, SET * 1000);
  };
  useEffect(() => {
    if (!pouringNow) return;
    // Drop, drop, drop: one is heard every few ticks.
    let tick = 0;
    const id = window.setInterval(
      () => {
        if (tick++ % 3 === 0) play('drip', { vol: 0.6, rate: 0.9 + Math.random() * 0.3 });
        setPoured((p) => {
          const n = Math.min(1, p + 0.08 / POUR);
          if (n >= 1 && p < 1) window.setTimeout(startSetting, 0);
          return n;
        });
      },
      80,
    );
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pouringNow]);

  // ---------- where things are ----------

  /** A point on the screen in parts of the vat picture. */
  const inVat = (x: number, y: number): Pt | null => {
    const r = refs.current.vat?.getBoundingClientRect();
    return r ? [(x - r.left) / r.width, (y - r.top) / r.height] : null;
  };
  const overOf = (x: number, y: number): Target | null => {
    for (const [k, el] of Object.entries(refs.current) as [Target, HTMLElement | null][]) {
      const r = el?.getBoundingClientRect();
      if (r && x > r.left - 10 && x < r.right + 10 && y > r.top - 10 && y < r.bottom + 10) return k;
    }
    return null;
  };

  // ---------- cutting ----------

  /** The cuts made so far, also between two renders (you can saw on without letting go). */
  const cutsRef = useRef<Pt[][]>([]);
  const spanOf = (line: Pt[]) => {
    const us = line.map((p) => p[0]);
    return us.length ? Math.max(...us) - Math.min(...us) : 0;
  };
  /** A cut is made once the harp went right across the milk; `letGo`: you let go before it did. */
  const finishCut = (line: Pt[], letGo = false) => {
    if (cutsRef.current.length >= CUTS) return;
    if (spanOf(line) < CUT_SPAN) {
      if (letGo && line.length) talk(c.do.more ?? '', true);
      return;
    }
    play('slice');
    const all = [...cutsRef.current, line];
    cutsRef.current = all;
    setCuts(all);
    if (all.length < CUTS) talk(fmt(c.do.cutCount ?? '', { n: all.length, of: CUTS }));
    if (all.length >= CUTS) {
      play('good', { at: 0.2 });
      next('cut');
    }
  };
  /** A cut without dragging (a tap on the harp): straight across, a little higher or lower each time. */
  const tapCut = () => {
    const v = MILK.y + (cuts.length - 1) * MILK.ry * 0.45;
    const line: Pt[] = [];
    for (let k = 0; k <= 10; k++) line.push([MILK.x - MILK.rx * 0.9 + (k / 10) * MILK.rx * 1.8, v + Math.sin(k) * 0.004]);
    finishCut(line);
  };

  // ---------- dropping things ----------

  const drop = (what: string, where: Target) => {
    // The shelf: a cheese in a slot. Only the right age stays there.
    if (what.startsWith('age')) {
      const age = Number(what.slice(3));
      const slot = Number(where.slice(4));
      if (slots[slot] !== null) return;
      if (age !== slot) {
        play('bad');
        setBounce(where);
        talk(shelfT.wrong, true);
        // Twice wrong: the hand shows which one goes first.
        shelfMisses.current += 1;
        if (shelfMisses.current >= 2) {
          shelfMisses.current = 0;
          show();
        }
        return;
      }
      shelfMisses.current = 0;
      play('good');
      const now = slots.map((s, i) => (i === slot ? age : s));
      setSlots(now);
      // The last one: its own note first, then that the whole shelf is right.
      if (now.every((s) => s !== null)) pause(`${shelfT.notes[age]} ${shelfT.right}`, () => arrive('done'));
      else talk(shelfT.notes[age]);
      return;
    }
    if (what === 'wrongel' && step === 'scoop') {
      if (where !== 'mould') return setBounce(where);
      play('squish');
      const n = scoops + 1;
      setScoops(n);
      setSquash((k) => k + 1);
      if (n >= SCOOPS) {
        play('good', { at: 0.2 });
        next('scoop');
      }
      return;
    }
    if (what === 'kaas-jong' && step === 'brine') {
      if (where !== 'bath') return setBounce(where);
      play('plop');
      play('good', { at: 0.2 });
      setFloating(true);
      next('brine');
    }
  };
  useEffect(() => {
    if (!bounce) return;
    const id = window.setTimeout(() => setBounce(null), 450);
    return () => window.clearTimeout(id);
  }, [bounce]);

  const grab = (what: string) => (e: ReactPointerEvent) => {
    if (busy) return;
    e.preventDefault();
    strokeRef.current = [];
    spentRef.current = null;
    setStroke([]);
    setDrag({ what, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false, over: null });
  };
  useEffect(() => {
    if (!drag) return;
    const move = (ev: PointerEvent) => {
      const d = dragRef.current;
      if (!d) return;
      // The harp cuts where it goes through the milk.
      if (d.what === 'kaasharp') {
        const p = inVat(ev.clientX, ev.clientY);
        // After a cut, the next one starts when you turn round (or come back into the milk).
        const spent = spentRef.current;
        if (spent && p && inMilk(p) && Math.sign(p[0] - spent.u) === spent.dir) spentRef.current = { ...spent, u: p[0] };
        else if (p && inMilk(p)) {
          if (spent) {
            spentRef.current = null;
            strokeRef.current = [[spent.u, p[1]]];
          }
          strokeRef.current = [...strokeRef.current, p];
          // Right across the milk: that is a cut, there and then. Keep going back and forth for the next one.
          if (spanOf(strokeRef.current) >= CUT_SPAN) {
            const first = strokeRef.current[0][0];
            finishCut(strokeRef.current);
            strokeRef.current = [];
            spentRef.current = { u: p[0], dir: Math.sign(p[0] - first) };
            if (cutsRef.current.length >= CUTS) {
              spentRef.current = null;
              setStroke([]);
              setDrag(null);
              return;
            }
          }
          setStroke(strokeRef.current);
        } else if (spent) spentRef.current = null;
      }
      setDrag({ ...d, x: ev.clientX, y: ev.clientY, moved: d.moved || Math.hypot(ev.clientX - d.sx, ev.clientY - d.sy) > 8, over: overOf(ev.clientX, ev.clientY) });
    };
    const up = (ev: PointerEvent) => {
      const d = dragRef.current;
      setDrag(null);
      if (!d || !(d.moved || Math.hypot(ev.clientX - d.sx, ev.clientY - d.sy) > 8)) return;
      dragged.current = true;
      window.setTimeout(() => (dragged.current = false), 50);
      if (d.what === 'kaasharp') {
        finishCut(strokeRef.current, true);
        strokeRef.current = [];
        setStroke([]);
        return;
      }
      // The bottle let go over the vat (dropped, as everything else is): the rest goes in by itself.
      if (d.what === 'stremsel') {
        if (overOf(ev.clientX, ev.clientY) === 'vat') startSetting();
        return;
      }
      const over = overOf(ev.clientX, ev.clientY);
      if (over) drop(d.what, over);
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
  }, [drag !== null, step, cuts, scoops, slots]);

  /** Tapping instead of dragging: it happens by itself (on the shelf: into the first free slot). */
  const tapped = (what: string) => {
    if (dragged.current || busy) return;
    if (what.startsWith('age')) {
      const free = slots.findIndex((s) => s === null);
      if (free >= 0) drop(what, `slot${free}`);
    } else if (what === 'stremsel') startSetting();
    else if (what === 'kaasharp') tapCut();
    else if (what === 'wrongel') drop(what, 'mould');
    else if (what === 'kaas-jong') drop(what, 'bath');
  };

  /** One squeeze: the curd gets pressed together and whey squirts out of the holes. */
  const press = () => {
    if (step !== 'press' || busy || pressesRef.current >= PRESSES) return;
    play('squish');
    play('drip', { at: 0.14, vol: 0.7 });
    setSquash((k) => k + 1);
    const n = pressesRef.current + 1;
    pressesRef.current = n;
    setPresses(n);
    if (n >= PRESSES) {
      setPush(null);
      play('good', { at: 0.3 });
      next('press');
    }
  };
  /** Grab the press and push it down; going up and down again squeezes again, without letting go. */
  const grabPress = (e: ReactPointerEvent) => {
    if (step !== 'press' || busy) return;
    e.preventDefault();
    e.stopPropagation();
    const w = refs.current.mould?.getBoundingClientRect().width ?? 200;
    let base = e.clientY;
    let moved = false;
    setPush(0);
    const move = (ev: PointerEvent) => {
      if (ev.clientY < base) base = ev.clientY;
      const p = Math.min(1, (ev.clientY - base) / (w * PUSH));
      if (p > 0.1) moved = true;
      if (p >= 1) {
        press();
        base = ev.clientY;
        if (pressesRef.current >= PRESSES) return stop();
        setPush(0);
      } else setPush(p);
    };
    const stop = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      setPush(null);
    };
    const up = () => {
      stop();
      if (!moved) press(); // a tap does one squeeze too
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };

  // ---------- the questions ----------

  const answer = (kind: 'guess' | 'sum', n: number) => {
    if (rightPick !== null) return;
    const Q = kind === 'guess' ? fact : sum;
    const right = n === Q.right;
    const T = kind === 'guess' ? factT : sumT;
    if (!right) {
      play('bad');
      setWrongPicks((w) => (w.includes(n) ? w : [...w, n]));
      setShook((k) => k + 1);
      talk(fmt(T.wrong, { l: LITRES, n: KILOS }), true);
      return;
    }
    play('good');
    setRightPick(n);
    pause(fmt(T.right, { l: LITRES, n: KILOS }), () => {
      setWrongPicks([]);
      setRightPick(null);
      arrive(STEPS[STEPS.indexOf(kind) + 1]);
    });
  };

  // ---------- the hand that shows how ----------

  /** A point on the vat picture (parts of its box). */
  const onVat = (u: number, v: number) => {
    const r = refs.current.vat?.getBoundingClientRect();
    return r && r.width > 0 ? { x: r.left + u * r.width, y: r.top + v * r.height } : null;
  };
  const howTo = () => {
    if (step === 'warm') return move(spot('.kz__hold'));
    if (step === 'rennet') return move(spot('.kz__tray .kz__tool'), onVat(MILK.x, MILK.y), carryPic('stremsel'));
    // Right across the milk, from one side to the other.
    if (step === 'cut') return move(onVat(MILK.x - MILK.rx * 0.85, MILK.y), onVat(MILK.x + MILK.rx * 0.85, MILK.y), carryPic('kaasharp'));
    if (step === 'scoop') return move(onVat(MILK.x, MILK.y), mid(refs.current.mould), <span className="kz__curd" style={{ width: 70 }} />);
    if (step === 'press') {
      const from = spot('.kz__plunger');
      const h = refs.current.mould?.getBoundingClientRect().height ?? 100;
      return move(from, from && { x: from.x, y: from.y + h * 0.45 });
    }
    if (step === 'brine') return move(spot('.kz__tray .kz__tool'), mid(refs.current.bath), carryPic('kaas-jong'));
    if (step === 'shelf') {
      // The youngest cheese that is not on the shelf yet, into its place.
      const k = slots.findIndex((v) => v === null);
      return k < 0 ? null : move(spot(`[data-demo="age${k}"]`), mid(refs.current[`slot${k}` as Target]), carryPic(shelf.items[k].art));
    }
    return null;
  };
  const showable = !busy && !onward && !leaving && ['warm', 'rennet', 'cut', 'scoop', 'press', 'brine', 'shelf'].includes(step);
  const { show, ghost } = useDemo(showable ? step : null, howTo);
  const shelfMisses = useRef(0);
  const hint = () => {
    play('chime');
    talk(step === 'shelf' ? shelfT.ask : c.do[step] ?? '');
    show();
  };

  // ---------- what it looks like ----------

  const at = STEPS.indexOf(step);
  const past = (s: Step) => at > STEPS.indexOf(s);
  // The curd: once all cuts are made; the vat empties as you scoop it out.
  const cubes = past('cut') || cuts.length >= CUTS;
  const showVat = at >= STEPS.indexOf('warm') && at <= STEPS.indexOf('scoop');
  const showMould = step === 'scoop' || step === 'press';
  const lifted = (what: string) => (drag?.moved && drag.what === what ? ' is-lifted' : '');
  const tool = (what: string, art: string, style?: React.CSSProperties) => (
    <button key={what} className={`kz__tool${lifted(what)}`} onPointerDown={grab(what)} onClick={() => tapped(what)} style={{ touchAction: 'none' }} aria-label={art} data-demo={what}>
      <Art id={art} style={style} />
    </button>
  );
  const milkEllipse = { cx: MILK.x * 100, cy: MILK.y * 100, rx: MILK.rx * 100, ry: MILK.ry * 100 };
  /** One cut through the milk: the harp's wires leave a few lines side by side. */
  const cutLines = (line: Pt[], key: string, live = false) =>
    [-2, -1, 0, 1, 2].map((k) => (
      <polyline
        key={`${key}:${k}`}
        points={line.map(([u, v]) => `${u * 100},${(v + k * 0.012) * 100}`).join(' ')}
        fill="none"
        stroke={live ? 'rgba(31,43,77,0.55)' : 'rgba(31,43,77,0.35)'}
        strokeWidth={0.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    ));
  // The bottle snaps above the vat while it pours, tipped over.
  const vatBox = refs.current.vat?.getBoundingClientRect();
  const pourAt = vatBox ? { left: vatBox.left + vatBox.width * (MILK.x + 0.12), top: vatBox.top + vatBox.height * (MILK.y - 0.2) } : null;

  return (
    <div className="kz">
      <header className="kz__head">
        <h2>{c.title}</h2>
        <span className="ic__btns">
          {showable && <HintButton onClick={hint} label={t.common.hint} />}
          {/* Halfway a cheese the cross asks first: stopping throws the cheese away. */}
          <button className="icon-btn" onClick={() => (at >= 1 && step !== 'done' ? setLeaving(true) : onDone(step === 'done'))} aria-label={c.back}>
            ✕
          </button>
        </span>
      </header>

      <ol className="kz__steps" aria-hidden>
        {STEPS.slice(0, -1).map((s, i) => (
          <li key={s} className={i < at ? 'is-done' : i === at ? 'is-now' : ''} />
        ))}
      </ol>

      {/* One bubble: the task, a mistake (orange), or what you just learned (yellow; tap it or 'Verder' to go on). */}
      <p className={`kz__say is-${tone}`} key={`say:${say}`} onClick={onward ? goOn : undefined} style={onward ? { cursor: 'pointer' } : undefined}>
        {say}
      </p>

      <div className="kz__stage">
        {(step === 'guess' || step === 'sum') && (
          <div className="kz__quiz">
            {(() => {
              const pic = (step === 'guess' ? fact : sum).pic(unitOf, rightPick !== null);
              const rows = Array.isArray(pic[0]) ? (pic as Pic[][]) : [pic as Pic[]];
              if (rows.length === 1) return <div className="kz__quiz-pic">{rows[0].map((p, k) => renderPic(p, k))}</div>;
              // Several rows share their columns, so the example and the question line up part for part.
              return (
                <div className="kz__quiz-rows" style={{ gridTemplateColumns: `repeat(${Math.max(...rows.map((r) => r.length))}, auto)` }}>
                  {rows.map((row, r) => (
                    <div key={r} className={['kz__quiz-pic', 'kz__quiz-pic--row', r === 0 && 'is-example'].filter(Boolean).join(' ')}>
                      {row.map((p, k) => renderPic(p, k))}
                    </div>
                  ))}
                </div>
              );
            })()}
            <div className="kz__choices">
              {(step === 'guess' ? guessChoices : sumChoices).map((n) => (
                <button
                  key={wrongPicks.at(-1) === n ? `${n}:${shook}` : n}
                  className={['btn btn--big kz__choice', wrongPicks.includes(n) && 'is-wrong', rightPick === n && 'is-right', rightPick !== null && rightPick !== n && 'is-out'].filter(Boolean).join(' ')}
                  disabled={rightPick !== null || wrongPicks.includes(n)}
                  onClick={() => answer(step, n)}
                >
                  {n} {unitOf((step === 'guess' ? fact : sum).unit, n)}
                </button>
              ))}
            </div>
          </div>
        )}

        {showVat && (
          <div
            ref={ref('vat')}
            className={['kz__vat', drag?.over === 'vat' && drag.what !== 'kaasharp' && 'is-over', bounce === 'vat' && 'is-shake', step === 'scoop' && !busy && 'is-source'].filter(Boolean).join(' ')}
            onPointerDown={step === 'scoop' ? grab('wrongel') : undefined}
            onClick={step === 'scoop' ? () => tapped('wrongel') : undefined}
            style={step === 'scoop' ? { touchAction: 'none', cursor: 'grab' } : undefined}
          >
            {step === 'warm' && (
              <div className="kz__thermo">
                <i style={{ height: `${((temp - START_TEMP) / (WARM - START_TEMP)) * 100}%` }} />
                <span>{temp}°</span>
              </div>
            )}
            {/* The vat: milk, then curd in cubes, then (as you scoop it out) only whey. */}
            <Art id="kaasketel" />
            <Art id="kaasketel-wrongel" className="kz__layer" style={{ opacity: cubes ? 1 : 0 }} />
            <Art id="kaasketel-leeg" className="kz__layer" style={{ opacity: step === 'scoop' || past('scoop') ? scoops / SCOOPS : 0 }} />
            <svg className="kz__milk" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
              <defs>
                <clipPath id="kz-milk">
                  <ellipse {...milkEllipse} />
                </clipPath>
              </defs>
              <g clipPath="url(#kz-milk)">
                {/* Setting milk: thick and creamy, it wobbles a little. */}
                {(setting || poured >= 1) && !cubes && <ellipse className={setting ? 'kz__set is-setting' : 'kz__set'} {...milkEllipse} />}
                {!cubes && cuts.map((line, i) => cutLines(line, `c${i}`))}
                {!cubes && stroke.length > 1 && cutLines(stroke, 'now', true)}
                {/* Rings where the rennet drops fall in. */}
                {(pouringNow || (step === 'rennet' && poured > 0 && !setting && poured < 1)) &&
                  [0, 1, 2].map((k) => <ellipse key={k} className="kz__ring" style={{ animationDelay: `${k * 0.3}s` }} cx={MILK.x * 100 + 4} cy={MILK.y * 100} rx={4} ry={1.2} />)}
              </g>
            </svg>
            {/* Steam as the milk warms up. */}
            {step === 'warm' && temp > 18 && (
              <div className="kz__steam" style={{ opacity: (temp - 18) / (WARM - 18) }}>
                <i />
                <i />
                <i />
              </div>
            )}
            {/* The drops of rennet, falling from the bottle into the milk. */}
            {pouringNow && (
              <div className="kz__drops" style={{ left: `${(MILK.x + 0.04) * 100}%`, top: `${(MILK.y - 0.12) * 100}%`, height: `${12}%` }}>
                <i />
                <i style={{ animationDelay: '0.15s' }} />
                <i style={{ animationDelay: '0.3s' }} />
              </div>
            )}
            {step === 'rennet' && poured > 0 && poured < 1 && (
              <div className="kz__pour">
                <i style={{ width: `${poured * 100}%` }} />
              </div>
            )}
            {(step === 'warm' || heating) && <div className={heating ? 'kz__fire is-on' : 'kz__fire'} />}
            {step === 'cut' && (
              <span className="kz__count kz__count--pop" key={`cut${cuts.length}`}>
                {Math.min(cuts.length, CUTS)} / {CUTS}
              </span>
            )}
          </div>
        )}

        {/* Gone as soon as the milk is warm enough, while you read why. */}
        {step === 'warm' && temp < WARM && (
          <button
            className={`btn btn--big kz__hold${heating ? ' is-on' : ''}`}
            onPointerDown={() => setHeating(true)}
            onPointerUp={() => setHeating(false)}
            onPointerLeave={() => setHeating(false)}
            onPointerCancel={() => setHeating(false)}
            style={{ touchAction: 'none' }}
          >
            {c.warm}
          </button>
        )}
        {step === 'rennet' && !setting && poured < 1 && <div className="kz__tray">{tool('stremsel', 'stremsel')}</div>}
        {step === 'cut' && !cubes && <div className="kz__tray">{tool('kaasharp', 'kaasharp')}</div>}

        {showMould && (
          <div className="kz__press-wrap">
            {/* The press: a wooden plunger that sits on the curd. Push it down and the curd squeezes flat. */}
            {step === 'press' && (
              <>
                <img
                  src={artUrl('kaaspers')}
                  alt={c.press}
                  draggable={false}
                  className={['kz__plunger', push !== null && 'is-held', !presses && push === null && 'is-hint'].filter(Boolean).join(' ')}
                  onPointerDown={grabPress}
                  style={{ touchAction: 'none', transform: `translate(-50%, ${-78 + (34 * Math.min(PRESSES, presses + (push ?? 0))) / PRESSES + (push ?? 0) * 14}%)` }}
                />
                {!presses && push === null && <span className="kz__down" aria-hidden>↓</span>}
              </>
            )}
            <div
              ref={ref('mould')}
              className={['kz__mould', drag?.over === 'mould' && 'is-over', bounce === 'mould' && 'is-shake'].filter(Boolean).join(' ')}
              onPointerDown={step === 'press' ? grabPress : undefined}
              style={step === 'press' ? { touchAction: 'none' } : undefined}
            >
              {step === 'press' ? (
                <>
                  {/* Loose curd heaped up, turning into one flat cheese as you press. */}
                  <Art id="kaasvorm-geperst" className="kz__layer" style={{ opacity: Math.min(1, (presses + (push ?? 0)) / PRESSES) }} />
                  <Art id="kaasvorm-vol" key={`form${squash}`} className={['kz__layer', squash ? 'kz__squash' : ''].join(' ')} style={{ opacity: 1 - Math.min(1, (presses + (push ?? 0)) / PRESSES) }} />
                </>
              ) : (
                <Art id="kaasvorm" />
              )}
              {/* The curd you scooped in, heaping up. */}
              {step === 'scoop' &&
                Array.from({ length: scoops }, (_, k) => <span key={`curd${k}`} className={`kz__curd kz__curd--in kz__curd--${k}`} />)}
              {/* Whey squeezing out of the holes. */}
              {step === 'press' && presses > 0 && (
                <div className="kz__whey" key={`whey${presses}`}>
                  {[0, 1, 2, 3, 4].map((k) => (
                    <i key={k} style={{ left: `${22 + k * 13}%`, animationDelay: `${k * 0.05}s` }} />
                  ))}
                </div>
              )}
              {step === 'scoop' && <span className="kz__count">{scoops} / {SCOOPS}</span>}
              {step === 'press' && <span className="kz__count">{c.press} {presses} / {PRESSES}</span>}
            </div>
          </div>
        )}

        {step === 'brine' && (
          <>
            {!floating && <div className="kz__tray">{tool('kaas-jong', 'kaas-jong')}</div>}
            <div ref={ref('bath')} className={['kz__bath', drag?.over === 'bath' && 'is-over', bounce === 'bath' && 'is-shake'].filter(Boolean).join(' ')}>
              <Art id="pekelbad" />
              {floating && (
                <>
                  <Art id="kaas-jong" className="kz__float" />
                  <span className="kz__salt" />
                </>
              )}
            </div>
          </>
        )}

        {step === 'shelf' && (
          <div className="kz__shelfwrap">
            <div className="kz__tray kz__tray--row">
              {tray.map((age) => (slots.includes(age) ? <span key={`gap${age}`} className="kz__gap" /> : tool(`age${age}`, shelf.items[age].art, shelf.items[age].style)))}
            </div>
            <div className="kz__shelf">
              {slots.map((age, i) => (
                <div key={i} ref={ref(`slot${i}`)} className={['kz__slot', drag?.over === `slot${i}` && 'is-over', bounce === `slot${i}` && 'is-shake'].filter(Boolean).join(' ')}>
                  {age !== null && <Art id={shelf.items[age].art} style={shelf.items[age].style} />}
                  <span>{shelfT.labels[i]}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {step === 'done' && (
          <div className="kz__done">
            <Art id="melkemmer" />
            <b>{LITRES} L</b>
            <span className="kz__arrow">→</span>
            <Art id="kaas" />
            <b>{KILOS} {unitOf('kilo', KILOS)}</b>
          </div>
        )}
      </div>

      {/* Read what you learned? Then on you go: nothing here moves on by itself. */}
      {onward && !leaving && (
        <button className="btn btn--big btn--green btn--pulse kz__next" onClick={goOn}>
          {c.next}
        </button>
      )}
      {step === 'done' && !onward && (
        <button className="btn btn--big btn--green btn--pulse kz__back" onClick={() => onDone(true)}>
          {c.back}
        </button>
      )}
      {leaving && (
        <div className="modal">
          <div className="modal__box">
            <h2>{c.stop.ask}</h2>
            <div className="btn-row">
              <button className="btn btn--big btn--green" onClick={() => setLeaving(false)}>
                {c.stop.stay}
              </button>
              <button className="btn btn--big btn--ghost" onClick={() => onDone(false)}>
                {c.stop.go}
              </button>
            </div>
          </div>
        </div>
      )}
      {debug && step !== 'done' && (
        <button
          className="btn btn--ghost kz__debug"
          onClick={() => {
            setOnward(null);
            setBusy(false);
            setStep('shelf');
            setSlots(shelf.items.map((_, i) => (i < shelf.items.length - 1 ? i : null)));
            talk(shelfT.ask);
          }}
        >
          Debug: almost
        </button>
      )}

      {!drag && ghost}
      {/* What you drag. The rennet bottle tips over above the vat while it pours; the harp stands upright in the milk. */}
      {drag && drag.moved && (
        <div
          className={['kz__ghost', drag.what === 'kaasharp' && 'kz__ghost--harp', pouringNow && 'is-pouring'].filter(Boolean).join(' ')}
          style={pouringNow && pourAt ? pourAt : { left: drag.x, top: drag.y }}
        >
          {drag.what === 'wrongel' ? (
            <span className="kz__curd" />
          ) : (
            <Art id={drag.what.startsWith('age') ? shelf.items[Number(drag.what.slice(3))].art : drag.what} style={drag.what.startsWith('age') ? shelf.items[Number(drag.what.slice(3))].style : undefined} />
          )}
        </div>
      )}
    </div>
  );
}
