import './css/kz.css';
import './Slakken.css';
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Art } from '../components/Art';
import { fmt, useT } from '../i18n';
import { farmText, need } from './isles/text';
import { play } from '../lib/sound';
import { mid } from './GhostHand';
import { HintButton, carryPic, move, spot, useDemo } from './useDemo';

// The slug hunt in the orchard of Boereneiland, the way a real farm keeps snails and slugs off its fruit
// trees without poison: with runner ducks. On the picture of the orchard (bg-boomgaard) you:
//
//   hide    find where slugs hide by day: under the leaves, the plank, the stone (damp, dark and cool),
//           not out on the sunny lawn or in the pond
//   hunt    slugs crawl from their hiding places to the trees; drag a duck (or tap a slug) and it runs
//           there and eats them. First a dry evening, then after the rain: many more slugs
//   poop    the ducks left droppings all over the lawn: drag them to the trees, two for every tree (manure)
//   cycle   close the circle: the tree grows leaves, the slug eats them, the duck eats the slug, its
//           droppings feed the tree. The box of slug pellets does not fit in it.
//
// Places on the picture are in scene units: the picture is 160 wide and 90 high.

type Props = { onDone: (won: boolean) => void; debug?: boolean };

const W = 160;
const H = 90;
/** Where each tree trunk stands on the grass (bg-boomgaard), and how high a slug climbs up it. */
const TREES: [number, number][] = [[34, 33], [84, 33], [133, 33]];
const CLIMB = 8;
/** The hiding places, then the wrong guesses (the sunny lawn, the pond). */
const HIDES: [number, number][] = [[12, 80], [87, 84], [146, 80]];
const WRONG: [number, number][] = [[80, 58], [6, 38]];
/** Where the ducks wait at the start: by the pond. */
const HOME: [number, number][] = [[16, 52], [24, 58], [13, 64]];
/** Slugs a round, and seconds between two; how fast slugs crawl and ducks run (units a second). */
const ROUNDS = [{ n: 8, every: 1.7, v: 3.2 }, { n: 14, every: 0.95, v: 4 }];
const RUN = 42;
const CHASE = 18;
const EAT = 6;
const PECK = 0.45;
/** Droppings to bring to the trees, and how many each tree wants. */
const POOPS = 6;
const PER_TREE = 2;

type Duck = { x: number; y: number; tx: number; ty: number; flip: boolean; peck: number; prey: number };
type Slug = { id: number; x: number; y: number; tree: number; from: number; up: number; snail: boolean; gone: number };
/** A dropping on the lawn; `tree` is the tree it was given to (-1: still lying on the grass). */
type Poop = { id: number; x: number; y: number; tree: number };
type Phase = 'hide' | 'hunt' | 'between' | 'poop' | 'cycle' | 'won';
type Drag = { what: 'duck' | 'poop' | 'piece'; i: number; x: number; y: number; sx: number; sy: number; moved: boolean; over?: number };

/** The circle: the tree on top, then clockwise the slug, the duck and the droppings. The pellets do not belong. */
const PIECES = ['tree', 'naaktslak', 'loopeend', 'eendenmest', 'slakkenkorrels'];
/** The four places in the circle (parts of the circle's square), clockwise from the top, around (50, 45). */
const SLOT_AT: [number, number][] = [[50, 12], [83, 45], [50, 78], [17, 45]];

export function Slakken({ onDone, debug }: Props) {
  const t = useT();
  const d = need(farmText(t).ducks, 'isles.boer.farm.ducks');
  const [phase, setPhase] = useState<Phase>('hide');
  const [say, setSay] = useState(d.hide.ask);
  const [sayKind, setSayKind] = useState<'' | 'bad' | 'learn'>('');
  const [found, setFoundState] = useState<boolean[]>([false, false, false]);
  const foundRef = useRef(found);
  const setFound = (f: boolean[]) => {
    foundRef.current = f;
    setFoundState(f);
  };
  const [round, setRound] = useState(0);
  const [, setFrame] = useState(0);
  const stageRef = useRef<HTMLDivElement>(null);
  const ducks = useRef<Duck[]>(HOME.map(([x, y]) => ({ x, y, tx: x, ty: y, flip: true, peck: 0, prey: -1 })));
  const slugs = useRef<Slug[]>([]);
  const poops = useRef<Poop[]>([]);
  const spawned = useRef(0);
  const nextIn = useRef(0.5);
  const eaten = useRef(0);
  /** Hunts finished so far (a dry evening, then after the rain). */
  const hunts = useRef(0);
  /** Tapped a piece of the circle: tap a place in the circle to put it there. */
  const [pick, setPick] = useState(-1);
  const nextId = useRef(0);
  const told = useRef({ tree: false, eat: 0 });
  /** Trees that just got manure: they glow and grow a little (time it happened). */
  const [fedAt, setFedAt] = useState<number[]>([-9, -9, -9]);
  const [slots, setSlots] = useState<(number | null)[]>([0, null, null, null]);
  const [shake, setShake] = useState(-1);
  const [chosen, setChosen] = useState(-1);
  const [drag, setDragState] = useState<Drag | null>(null);
  const dragRef = useRef<Drag | null>(null);
  const setDrag = (x: Drag | null) => {
    dragRef.current = x;
    setDragState(x);
  };
  const dragged = useRef(false);

  const talk = (text: string, kind: '' | 'bad' | 'learn' = '') => {
    setSay(text);
    setSayKind(kind);
  };

  /** A point on the screen in scene units. */
  const local = (cx: number, cy: number) => {
    const r = stageRef.current?.getBoundingClientRect();
    return r ? { x: ((cx - r.left) / r.width) * W, y: ((cy - r.top) / r.height) * H } : { x: -1, y: -1 };
  };
  const pos = (x: number, y: number) => ({ left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%` });

  // ---------- hide: where are the slugs? ----------

  /** Wrong hiding places guessed: after two the hand shows a right one (the hint is made further down). */
  const hideMisses = useRef(0);
  const showRef = useRef(() => {});
  const look = (i: number) => {
    if (phase !== 'hide') return;
    if (i >= HIDES.length) {
      play('bad');
      talk(i === HIDES.length ? d.hide.lawn : d.hide.pond, 'bad');
      hideMisses.current += 1;
      if (hideMisses.current >= 2) {
        hideMisses.current = 0;
        showRef.current();
      }
      return;
    }
    if (foundRef.current[i]) return;
    play(i === 0 ? 'rustle' : i === 1 ? 'creak' : 'thud', { vol: 0.7 });
    play('squish', { at: 0.25, vol: 0.6 });
    const next = foundRef.current.map((f, k) => f || k === i);
    setFound(next);
    if (next.every(Boolean)) {
      talk(`${d.hide.found[i]} ${d.hide.all}`, 'learn');
      play('good', { at: 0.4 });
      window.setTimeout(() => setPhase('between'), 600);
    } else talk(d.hide.found[i], 'learn');
  };

  // ---------- hunt ----------

  const startRound = (r: number) => {
    setRound(r);
    slugs.current = [];
    spawned.current = 0;
    nextIn.current = 0.8;
    told.current.tree = false;
    ducks.current.forEach((k, i) => Object.assign(k, { tx: HOME[i][0], ty: HOME[i][1], prey: -1 }));
    talk(d.hunt.start[r], r === 1 ? 'learn' : '');
    play('duck');
    setPhase('hunt');
  };

  const send = (i: number, x: number, y: number) => {
    const k = ducks.current[i];
    if (!k) return;
    k.tx = Math.max(4, Math.min(W - 4, x));
    k.ty = Math.max(30, Math.min(H - 3, y));
    k.prey = -1;
    play('duck', { vol: 0.6, rate: 0.9 + Math.random() * 0.3 });
  };

  /** Tapping a slug sends the nearest duck after it; tapping the grass sends the chosen duck there. */
  const tapScene = (e: ReactPointerEvent) => {
    if (phase !== 'hunt' || dragged.current) return;
    const p = local(e.clientX, e.clientY);
    const live = slugs.current.filter((s) => !s.gone);
    // Measured to where the slug is drawn (up the trunk, once it climbs).
    const gap = (s: Slug) => Math.hypot(s.x - p.x, s.y - s.up - 2 - p.y);
    const near = live.filter((s) => gap(s) < 12).sort((a, b) => gap(a) - gap(b))[0];
    const nearest = (x: number, y: number) => ducks.current.map((k, i) => ({ i, dd: Math.hypot(k.x - x, k.y - y) })).sort((a, b) => a.dd - b.dd)[0].i;
    if (near) {
      send(nearest(near.x, near.y), near.x, near.y);
      return;
    }
    // The grass: the duck you chose goes there, or else the nearest one.
    send(chosen >= 0 ? chosen : nearest(p.x, p.y), p.x, p.y + 4);
  };

  const hunting = phase === 'hunt';
  useEffect(() => {
    if (!hunting) return;
    let last = performance.now();
    let id = 0;
    const R = ROUNDS[round];
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); // the first frame can start before `last`
      last = Math.max(last, now);
      // New slugs come out of their hiding places, each to a tree.
      nextIn.current -= dt;
      if (spawned.current < R.n && nextIn.current <= 0) {
        nextIn.current = R.every * (0.7 + Math.random() * 0.6);
        const from = spawned.current % HIDES.length;
        const [hx, hy] = HIDES[from];
        slugs.current.push({ id: nextId.current++, x: hx + (Math.random() - 0.5) * 8, y: hy - 2, tree: Math.floor(Math.random() * TREES.length), from, up: 0, snail: Math.random() < 0.35, gone: 0 });
        spawned.current += 1;
      }
      // Slugs crawl to their tree and up its trunk; there they eat.
      for (const s of slugs.current) {
        if (s.gone) continue;
        const [tx, ty] = TREES[s.tree];
        const dd = Math.hypot(tx - s.x, ty - s.y);
        if (dd > 0.5) {
          const step = Math.min(dd, R.v * dt);
          s.x += ((tx - s.x) / dd) * step;
          s.y += ((ty - s.y) / dd) * step;
        } else if (s.up < CLIMB) {
          s.up = Math.min(CLIMB, s.up + R.v * 0.5 * dt);
          if (s.up >= CLIMB && !told.current.tree) {
            told.current.tree = true;
            talk(d.hunt.tree, 'bad');
            play('munch', { vol: 0.5 });
          }
        }
      }
      // Ducks run where you sent them; on their own they go for a slug close by, and eat it.
      for (const k of ducks.current) {
        if (k.peck > 0) {
          k.peck -= dt;
          continue;
        }
        const live = slugs.current.filter((s) => !s.gone);
        let prey = live.find((s) => s.id === k.prey);
        const atGoal = Math.hypot(k.tx - k.x, k.ty - k.y) < 2;
        if (!prey && atGoal) {
          prey = live.filter((s) => Math.hypot(s.x - k.x, s.y - s.up - k.y) < CHASE).sort((a, b) => Math.hypot(a.x - k.x, a.y - k.y) - Math.hypot(b.x - k.x, b.y - k.y))[0];
          if (prey) k.prey = prey.id;
        }
        const gx = prey ? prey.x + 2 : k.tx;
        const gy = prey ? prey.y : k.ty;
        const dd = Math.hypot(gx - k.x, gy - k.y);
        if (dd > 0.5) {
          const step = Math.min(dd, (prey ? CHASE * 1.3 : RUN) * dt);
          k.flip = gx > k.x;
          k.x += ((gx - k.x) / dd) * step;
          k.y += ((gy - k.y) / dd) * step;
          if (prey) {
            k.tx = k.x;
            k.ty = k.y;
          }
        }
        // Anything within reach of the bill is eaten.
        const bite = live.find((s) => Math.hypot(s.x - k.x, s.y - k.y) < EAT);
        if (bite) {
          bite.gone = now;
          k.peck = PECK;
          k.prey = -1;
          k.tx = k.x;
          k.ty = k.y;
          eaten.current += 1;
          play('munch', { vol: 0.7 });
          play('duck', { at: 0.3, vol: 0.5, rate: 1.1 });
          // Every few slugs the duck leaves a dropping behind.
          if (eaten.current % 3 === 0 && poops.current.length < POOPS) {
            // Behind the duck, a little to one side, so droppings do not land on top of each other.
            const x = k.x + (k.flip ? -5 : 5) + (Math.random() - 0.5) * 8;
            const y = Math.max(40, k.y + 1 + (Math.random() - 0.5) * 6);
            const free = poops.current.every((q) => Math.hypot(q.x - x, q.y - y) > 6);
            poops.current.push({ id: nextId.current++, x: free ? x : x + 9, y, tree: -1 });
            play('plop', { at: 0.5, vol: 0.5 });
          }
          const n = (told.current.eat += 1);
          if (n % 4 === 1) talk(d.hunt.eat[Math.floor(n / 4) % d.hunt.eat.length], 'learn');
        }
      }
      // Eaten slugs vanish after a moment; the round is over when every slug came out and is eaten.
      slugs.current = slugs.current.filter((s) => !s.gone || now - s.gone < 300);
      if (spawned.current >= R.n && !slugs.current.length) {
        hunts.current += 1;
        ducks.current.forEach((k) => (k.peck = 0));
        play('win');
        talk(fmt(d.hunt.round[round], { n: R.n }), 'learn');
        setPhase('between');
        setFrame((f) => f + 1);
        return;
      }
      setFrame((f) => f + 1);
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hunting, round]);

  /** "Verder" between the parts: the first hunt, the rainy hunt, the droppings, the circle. */
  const onward = () => {
    if (!found.every(Boolean)) return;
    if (hunts.current < ROUNDS.length) return startRound(hunts.current);
    // Six droppings, spread all over the lawn (the ducks walked everywhere): none on top of another or of a
    // hiding place, none in the rings under the trees. The ducks go back to the pond.
    const spots: [number, number][] = [];
    for (let tries = 0; spots.length < POOPS && tries < 400; tries++) {
      const x = 12 + Math.random() * (W - 24);
      const y = 48 + Math.random() * 34;
      const clear = [...spots, ...HIDES, ...HOME].every(([qx, qy]) => Math.hypot(qx - x, qy - y) > 14);
      if (clear) spots.push([x, y]);
    }
    poops.current = spots.map(([x, y], k) => ({ id: poops.current[k]?.id ?? nextId.current++, x, y, tree: -1 }));
    ducks.current.forEach((k, i) => Object.assign(k, { peck: 0, x: HOME[i][0], y: HOME[i][1], tx: HOME[i][0], ty: HOME[i][1], flip: true }));
    talk(fmt(d.poop.ask, { n: PER_TREE }));
    setPhase('poop');
  };

  // ---------- poop: manure for the trees ----------

  /** The tree at a point: anywhere on its crown, trunk or the shade around its foot. */
  const treeAt = (x: number, y: number) => TREES.findIndex(([tx, ty]) => Math.abs(x - tx) < 22 && y < ty + 12);
  const given = (tree: number) => poops.current.filter((q) => q.tree === tree).length;
  /** Tapped a dropping: tap a tree to give it there. */
  const [held, setHeld] = useState(-1);
  const feed = (i: number, tree: number) => {
    const p = poops.current[i];
    if (!p || p.tree >= 0) return;
    setHeld(-1);
    if (given(tree) >= PER_TREE) {
      play('bad');
      talk(d.poop.full, 'bad');
      return;
    }
    // It lands at the foot of the tree, beside the ones already there.
    const [tx, ty] = TREES[tree];
    const k = given(tree);
    p.tree = tree;
    p.x = tx + (k === 0 ? -7 : 7);
    p.y = ty + 5;
    play('plop');
    play('grow', { at: 0.2 });
    setFedAt((f) => f.map((v, j) => (j === tree ? performance.now() : v)));
    const n = poops.current.filter((q) => q.tree >= 0).length;
    if (n >= poops.current.length) {
      talk(d.poop.done, 'learn');
      play('good', { at: 0.4 });
      window.setTimeout(() => {
        talk(d.cycle.ask);
        setPhase('cycle');
      }, 2600);
    } else talk(given(tree) >= PER_TREE ? d.poop.fed[(n - 1) % d.poop.fed.length] : fmt(d.poop.more, { n: PER_TREE - given(tree) }), 'learn');
    setFrame((f) => f + 1);
  };
  /** Dropped on the grass: the dropping simply lies there now. */
  const lay = (i: number, x: number, y: number) => {
    const p = poops.current[i];
    if (!p || p.tree >= 0) return;
    p.x = Math.max(4, Math.min(W - 4, x));
    p.y = Math.max(40, Math.min(H - 3, y));
    play('squish', { vol: 0.5 });
    talk(fmt(d.poop.miss, { n: PER_TREE }));
    setFrame((f) => f + 1);
  };
  /** Tapping the picture with a dropping picked up: on a tree it is given there. */
  const tapTree = (e: ReactPointerEvent) => {
    if (phase !== 'poop' || held < 0) return;
    const p = local(e.clientX, e.clientY);
    const tree = treeAt(p.x, p.y);
    if (tree >= 0) feed(held, tree);
  };

  // ---------- cycle: close the circle ----------

  const place = (piece: number, slot: number) => {
    if (phase !== 'cycle') return;
    if (piece === 4) {
      play('bad');
      talk(d.cycle.poison, 'bad');
      setShake(piece);
      return;
    }
    if (slot < 1 || slots[slot] !== null) return;
    if (piece !== slot) {
      play('bad');
      talk(d.cycle.wrong, 'bad');
      setShake(piece);
      setPick(-1);
      return;
    }
    play('pop');
    setPick(-1);
    const next = slots.map((v, k) => (k === slot ? piece : v));
    setSlots(next);
    if (next.every((v) => v !== null)) {
      play('win', { at: 0.3 });
      talk(d.cycle.done.join(' '), 'learn');
      setPhase('won');
    } else {
      play('good');
      talk(d.cycle.roles[slot], 'learn');
    }
  };
  /** The slot a piece is dropped on, or -1. */
  const slotAt = (cx: number, cy: number) => {
    const els = document.querySelectorAll<HTMLElement>('.sk-cycle__slot');
    let hit = -1;
    els.forEach((el, k) => {
      const r = el.getBoundingClientRect();
      if (cx > r.left - 20 && cx < r.right + 20 && cy > r.top - 20 && cy < r.bottom + 20) hit = k;
    });
    return hit;
  };
  useEffect(() => {
    if (shake < 0) return;
    const id = window.setTimeout(() => setShake(-1), 500);
    return () => window.clearTimeout(id);
  }, [shake]);

  // ---------- dragging ----------

  const grab = (what: Drag['what'], i: number) => (e: ReactPointerEvent) => {
    e.stopPropagation();
    setDrag({ what, i, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false });
  };
  useEffect(() => {
    if (!drag) return;
    const move = (ev: PointerEvent) => {
      const g = dragRef.current;
      if (!g) return;
      const p = local(ev.clientX, ev.clientY);
      setDrag({ ...g, x: ev.clientX, y: ev.clientY, moved: g.moved || Math.hypot(ev.clientX - g.sx, ev.clientY - g.sy) > 8, over: g.what === 'poop' ? treeAt(p.x, p.y) : -1 });
    };
    const up = (ev: PointerEvent) => {
      const g = dragRef.current;
      setDrag(null);
      if (!g) return;
      const moved = g.moved || Math.hypot(ev.clientX - g.sx, ev.clientY - g.sy) > 8;
      if (!moved) {
        // A tap: a duck becomes the chosen one (tap the grass to send it), a dropping goes to the nearest tree.
        if (g.what === 'duck') {
          setChosen(g.i);
          play('duck', { vol: 0.5 });
        }
        if (g.what === 'poop') {
          setHeld(g.i);
          play('squish', { vol: 0.4 });
        }
        if (g.what === 'piece') {
          if (g.i === 4) place(4, -1);
          else setPick(g.i);
        }
        return;
      }
      dragged.current = true;
      window.setTimeout(() => (dragged.current = false), 50);
      const p = local(ev.clientX, ev.clientY);
      if (g.what === 'duck') send(g.i, p.x, p.y + 4);
      if (g.what === 'poop') {
        const tree = treeAt(p.x, p.y);
        if (tree >= 0) feed(g.i, tree);
        else lay(g.i, p.x, p.y + 3);
      }
      if (g.what === 'piece') {
        const slot = slotAt(ev.clientX, ev.clientY);
        if (slot >= 0) place(g.i, slot);
      }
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
  }, [drag !== null, phase, slots]);

  // ---------- the hand that shows how ----------

  /** A place in the scene (scene units), on the screen. */
  const onScreen = (x: number, y: number) => {
    const r = stageRef.current?.getBoundingClientRect();
    return r && r.width > 0 ? { x: r.left + (x / W) * r.width, y: r.top + (y / H) * r.height } : null;
  };
  const howTo = () => {
    // Where slugs hide: a tap on a hiding place not found yet (only when asked, or after two wrong guesses).
    if (phase === 'hide') {
      const k = found.findIndex((f) => !f);
      return k < 0 ? null : move(onScreen(HIDES[k][0], HIDES[k][1] - 4));
    }
    // A duck dragged to the middle tree, where the slugs crawl to.
    if (phase === 'hunt') return move(spot('.sk__duck'), onScreen(TREES[1][0], TREES[1][1] + 4), carryPic('loopeend'));
    if (phase === 'poop') {
      const tree = TREES.findIndex((_, k) => given(k) < PER_TREE);
      return tree < 0 ? null : move(spot('.sk__poop.is-ready'), onScreen(TREES[tree][0], TREES[tree][1] + 3), carryPic('eendenmest'));
    }
    if (phase === 'cycle') {
      const k = slots.findIndex((v) => v === null);
      return k < 0 ? null : move(spot(`[data-demo="piece${k}"]`), mid(document.querySelectorAll('.sk-cycle__slot')[k]), carryPic(PIECES[k]));
    }
    return null;
  };
  const { show, ghost: hand } = useDemo(phase === 'poop' || phase === 'cycle' || (phase === 'hunt' && round === 0) ? phase : null, howTo);
  showRef.current = () => show();
  const hint = () => {
    play('chime');
    if (phase === 'hide') talk(d.hide.ask);
    if (phase === 'hunt') talk(d.hunt.start[round]);
    if (phase === 'poop') talk(fmt(d.poop.ask, { n: PER_TREE }));
    if (phase === 'cycle') talk(d.cycle.ask);
    show();
  };

  const R = ROUNDS[round];
  const rain = round === 1 && phase !== 'hide';
  const lifting = (what: Drag['what'], i: number) => drag?.moved && drag.what === what && drag.i === i;
  const ghost = drag?.moved ? (drag.what === 'duck' ? 'loopeend' : drag.what === 'poop' ? 'eendenmest' : PIECES[drag.i]) : null;
  const between = phase === 'between';

  return (
    <div className="sk">
      <header className="kz__head">
        <h2>{d.title}</h2>
        <span className="ic__btns">
          {(phase === 'hide' || phase === 'hunt' || phase === 'poop' || phase === 'cycle') && <HintButton onClick={hint} label={t.common.hint} />}
          <button className="icon-btn" onClick={() => onDone(phase === 'won')} aria-label={d.back}>
            ✕
          </button>
        </span>
      </header>

      <p className={`kz__say${sayKind ? ` is-${sayKind}` : ''}`} key={`say:${say}`}>
        {say}
      </p>

      <div ref={stageRef} className={`sk__stage${phase === 'cycle' || phase === 'won' ? ' is-dim' : ''}`} onPointerDown={(e) => (phase === 'poop' ? tapTree(e) : tapScene(e))}>
        <Art id={rain ? 'bg-boomgaard-regen' : 'bg-boomgaard'} className="sk__bg" />

        {/* The trees glow and stretch a little when they get manure. */}
        {TREES.map(([x, y], k) => (fedAt[k] > 0 ? <span key={`glow${k}:${fedAt[k]}`} className="sk__glow" style={pos(x, y - 18)} /> : null))}

        {/* Poop: at the foot of every tree a ring to bring droppings to, with how many it has; the one you hold them over lights up. */}
        {phase === 'poop' &&
          TREES.map(([x, y], k) => {
            const n = given(k);
            const full = n >= PER_TREE;
            const over = (drag?.moved && drag.what === 'poop' && drag.over === k) || (held >= 0 && !full);
            return (
              <span key={`ring${k}`} className={`sk__ring${full ? ' is-full' : ''}${over ? ' is-over' : ''}`} style={pos(x, y + 3)}>
                <b>
                  {n}/{PER_TREE}
                </b>
              </span>
            );
          })}

        {/* Hide: the places to look. Found ones show the slugs that were hiding there. */}
        {phase === 'hide' &&
          [...HIDES, ...WRONG].map(([x, y], i) => (
            <button key={`spot${i}`} className={`sk__spot${i < HIDES.length && found[i] ? ' is-found' : ''}`} style={pos(x, y - 4)} onClick={() => look(i)} aria-label={`spot ${i + 1}`} />
          ))}
        {(phase === 'hide' || (between && hunts.current === 0)) &&
          HIDES.map(([x, y], i) =>
            found[i] ? (
              <span key={`hid${i}`} className="sk__hiders" style={pos(x, y - 2)}>
                <Art id="naaktslak" className="sk__slug" />
                <Art id="slak" className="sk__slug is-snail" />
              </span>
            ) : null,
          )}

        {/* The droppings: manure, to bring to the trees. */}
        {poops.current.map((p, i) =>
          p.tree >= 0 && phase !== 'poop' ? null : (
            <button
              key={`poop${p.id}`}
              className={`sk__poop${phase === 'poop' && p.tree < 0 ? ' is-ready' : ''}${p.tree >= 0 ? ' is-given' : ''}${held === i ? ' is-held' : ''}${lifting('poop', i) ? ' is-lifted' : ''}`}
              style={{ ...pos(p.x, p.y), touchAction: 'none' }}
              onPointerDown={phase === 'poop' && p.tree < 0 ? grab('poop', i) : undefined}
              aria-label={d.names[3]}
            >
              <Art id="eendenmest" />
            </button>
          ),
        )}

        {/* The slugs and snails, crawling to the trees (up the trunk at the end). */}
        {slugs.current.map((s) => (
          <span
            key={`slug${s.id}`}
            className={`sk__crawler${s.gone ? ' is-gone' : ''}${s.up >= CLIMB ? ' is-eating' : ''}`}
            style={{ ...pos(s.x, s.y - s.up), zIndex: Math.round(s.y), transform: `translate(-50%, -90%)${s.up > 1 ? ' rotate(80deg)' : ''}${TREES[s.tree][0] > s.x ? ' scaleX(-1)' : ''}` }}
          >
            <Art id={s.snail ? 'slak' : 'naaktslak'} />
          </span>
        ))}

        {/* The runner ducks. */}
        {phase !== 'cycle' && phase !== 'won' && ducks.current.map((k, i) => (
          <button
            key={`duck${i}`}
            className={`sk__duck${chosen === i ? ' is-chosen' : ''}${lifting('duck', i) ? ' is-lifted' : ''}`}
            style={{ ...pos(k.x, k.y), zIndex: Math.round(k.y) + 1, touchAction: 'none' }}
            onPointerDown={hunting ? grab('duck', i) : undefined}
            aria-label={d.names[2]}
          >
            <Art id={k.peck > 0 ? 'loopeend-pik' : 'loopeend'} className={k.flip ? 'is-flip' : ''} />
          </button>
        ))}

        {hunting && (
          <span className="sk__count">
            {fmt(d.hunt.count, { n: Math.min(R.n, spawned.current - slugs.current.filter((s) => !s.gone).length), of: R.n })}
          </span>
        )}
        {rain && phase === 'hunt' && <span className="sk__rain" />}

        {/* The circle: tree, slug, duck, droppings, and round again. */}
        {(phase === 'cycle' || phase === 'won') && (
          <div className="sk-cycle">
            <svg className="sk-cycle__ring" viewBox="0 0 100 100" aria-hidden>
              <defs>
                <marker id="sk-arrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse">
                  <path d="M0 0 L10 5 L0 10 z" fill="#1f2b4d" />
                </marker>
              </defs>
              {[0, 1, 2, 3].map((k) => {
                const a0 = (-90 + k * 90 + 22) * (Math.PI / 180);
                const a1 = (-90 + k * 90 + 68) * (Math.PI / 180);
                const r = 33;
                return (
                  <path
                    key={k}
                    d={`M ${50 + r * Math.cos(a0)} ${45 + r * Math.sin(a0)} A ${r} ${r} 0 0 1 ${50 + r * Math.cos(a1)} ${45 + r * Math.sin(a1)}`}
                    fill="none"
                    stroke="#1f2b4d"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    markerEnd="url(#sk-arrow)"
                  />
                );
              })}
            </svg>
            {SLOT_AT.map(([x, y], k) => (
              <div
                key={`slot${k}`}
                className={`sk-cycle__slot${slots[k] !== null ? ' is-full' : ''}${pick >= 0 && slots[k] === null ? ' is-open' : ''}`}
                style={{ left: `${x}%`, top: `${y}%` }}
                onClick={() => pick >= 0 && place(pick, k)}
              >
                {slots[k] !== null && <Art id={PIECES[slots[k]!]} label={d.names[slots[k]!]} />}
                <small>{d.cycle.roles[k]}</small>
              </div>
            ))}
          </div>
        )}
      </div>

      {phase === 'cycle' && (
        <div className="kz__tray sk__tray">
          {[1, 2, 3, 4].map((k) =>
            slots.includes(k) ? null : (
              <button
                key={`piece${k}`}
                className={`kz__tool${lifting('piece', k) ? ' is-lifted' : ''}${shake === k ? ' sk__shake' : ''}${pick === k ? ' is-picked' : ''}`}
                style={{ touchAction: 'none' }}
                onPointerDown={grab('piece', k)}
                aria-label={d.names[k]}
                data-demo={`piece${k}`}
              >
                <Art id={PIECES[k]} />
              </button>
            ),
          )}
        </div>
      )}

      {between && (
        <button className="btn btn--big btn--green btn--pulse kz__back" onClick={onward}>
          {d.next}
        </button>
      )}
      {phase === 'won' && (
        <button className="btn btn--big btn--green btn--pulse kz__back" onClick={() => onDone(true)}>
          {d.finish}
        </button>
      )}
      {debug && phase !== 'won' && (
        <button
          className="btn btn--ghost kz__debug"
          onClick={() => {
            setFound([true, true, true]);
            eaten.current = ROUNDS[0].n + ROUNDS[1].n;
            setRound(1);
            hunts.current = ROUNDS.length;
            slugs.current = [];
            poops.current = [];
            setHeld(-1);
            setSlots([0, null, null, null]);
            talk(d.cycle.ask);
            setPhase('cycle');
          }}
        >
          Debug: to the circle
        </button>
      )}

      {!drag && hand}
      {ghost && drag && (
        <div className="kz__ghost" style={{ left: drag.x, top: drag.y }}>
          <Art id={ghost} />
        </div>
      )}
    </div>
  );
}
