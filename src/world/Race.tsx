import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Art, artUrl } from '../components/Art';
import { fmt, getLocale } from '../i18n';
import { race as EN } from '../i18n/en-race';
import { race as NL, type RaceText } from '../i18n/nl-race';
import { play } from '../lib/sound';
import { drawPerson, drawSkater, playerKid, useDollReady } from './doll';
import type { Look } from './draw';
import { dressFor, loadStyle, lookOf } from './looks';
import {
  HALF, LAPS, RACES, SETUP, lapOf, makeTrack, newRace, placeOfKid, pointAt, ranking, step,
  type Item, type Kind, type Race as RaceState, type Racer, type Track,
} from './raceLogic';
import './race.css';

// The skating race on IJseiland's frozen lake, a full-screen game of its own (the logic is in raceLogic.ts).
//
//   intro   pick any of the four tracks, hear the rival, and before the very first race
//           the story of the Elfstedentocht.
//   race    seen from above, the camera following you. Drag (or hold a finger) where you want to go;
//           the kid pushes off by itself. Things picked up go in the round slot bottom left: tap it
//           (or the space bar) to use them; a snowball can also go backwards (the small button, or B).
//   result  the order on the podium, your time, the cup when you win, and Olaf cheering you on.

/** One race finished during this visit. */
export type RaceResult = { race: number; place: number; time: number };

type Props = {
  /** The track to start on (0..3). */
  race: number;
  /** No longer used: every track can be picked from the start. Kept so older callers still compile. */
  unlocked?: number;
  /** How healthy the island is, 0..100: less healthy means more thin ice. */
  health: number;
  /** The player's look; the saved one, dressed for the cold, when left out. */
  look?: Look;
  /** Best times per track from the save, to show (null where none yet). */
  best?: (number | null)[];
  /** Show the Elfstedentocht story before the race; by default before the first race the first time. */
  story?: boolean;
  /** Leaving the screen: every race finished during this visit, in order (empty if none). */
  onDone: (results: RaceResult[]) => void;
  debug?: boolean;
};

const ART: Record<Exclude<Kind, 'kid'>, string> = { fox: 'poolvos-schaats', seal: 'zeehond-glijdt', bear: 'ijsbeer-schaats' };
const ITEM_ART: Record<Item, string> = { flake: 'sneeuwvlok', ball: 'sneeuwbal', wind: 'koude-wind', fish: 'vis' };
/** Each racer's colour on the little map and the podium (the scarves). */
const COLOUR: Record<Kind, string> = { kid: '#3fbf63', fox: '#e2473a', seal: '#f2b830', bear: '#3f7fd0' };
/** Height of each racer in world units. */
const SIZE: Record<Kind, number> = { kid: 1.65, fox: 118, seal: 110, bear: 150 };
const DT = 1 / 60;

const images = new Map<string, HTMLImageElement>();
function pic(id: string): HTMLImageElement | null {
  let im = images.get(id);
  if (!im) {
    im = new Image();
    im.src = artUrl(id);
    images.set(id, im);
  }
  return im.complete && im.naturalWidth > 0 ? im : null;
}

function texts(): RaceText {
  return getLocale() === 'en' ? EN : NL;
}

/** Things that never change during a race: shapes for drawing the lake, the trees round it, cracks. */
type Scenery = {
  path: Path2D;
  scratches: Path2D;
  trees: { x: number; y: number; id: string; h: number }[];
  flags: { x: number; y: number }[];
  cracks: Path2D[];
  box: { x: number; y: number; w: number; h: number };
};

function seeded(n: number) {
  let a = n * 9301 + 49297;
  return () => {
    a = (a * 9301 + 49297) % 233280;
    return a / 233280;
  };
}

function scenery(st: RaceState): Scenery {
  const tr = st.track;
  const rnd = seeded(st.race + 3);
  const path = new Path2D();
  tr.pts.forEach((p, i) => (i ? path.lineTo(p.x, p.y) : path.moveTo(p.x, p.y)));
  path.closePath();
  const scratches = new Path2D();
  for (let k = 0; k < tr.len / 18; k++) {
    const s = rnd() * tr.len, off = (rnd() * 2 - 1) * (HALF - 10), len = 40 + rnd() * 110, bend = (rnd() * 2 - 1) * 18;
    const a = pointAt(tr, s, off), b = pointAt(tr, s + len / 2, off + bend), c = pointAt(tr, s + len, off);
    scratches.moveTo(a.x, a.y);
    scratches.quadraticCurveTo(b.x, b.y, c.x, c.y);
  }
  // Trees all round, outside the lake; snowy mountains further out.
  const clear = (x: number, y: number, d: number) => tr.pts.every((p, i) => i % 3 !== 0 || Math.hypot(p.x - x, p.y - y) > d);
  const trees: Scenery['trees'] = [];
  for (let s = 0; s < tr.len; s += 170) {
    for (const side of [-1, 1]) {
      const off = side * (HALF + 260 + rnd() * 260);
      const p = pointAt(tr, s + rnd() * 80, off);
      if (!clear(p.x, p.y, HALF + 220)) continue;
      if (trees.some((t) => Math.hypot(t.x - p.x, t.y - p.y) < 120)) continue;
      trees.push({ x: p.x, y: p.y, id: 'sneeuwden', h: 150 + rnd() * 90 });
    }
  }
  for (let k = 0; k < 14; k++) {
    const x = -300 + rnd() * (tr.w + 600), y = -300 + rnd() * (tr.h + 600);
    if (clear(x, y, HALF + 500)) trees.push({ x, y, id: rnd() < 0.5 ? 'berg' : 'berg-twee', h: 380 + rnd() * 200 });
  }
  const flags: Scenery['flags'] = [];
  for (let s = 0; s < tr.len; s += 240) {
    for (const side of [-1, 1]) {
      const p = pointAt(tr, s + (side > 0 ? 120 : 0), side * (HALF + 26));
      flags.push({ x: p.x, y: p.y });
    }
  }
  const cracks = st.thin.map((t, k) => {
    const r = seeded(k + 11);
    const c = new Path2D();
    for (let n = 0; n < 7; n++) {
      let a = (n / 7) * Math.PI * 2 + r() * 0.6, x = t.x + Math.cos(a) * 6, y = t.y + Math.sin(a) * 6;
      c.moveTo(x, y);
      for (let m = 0; m < 3; m++) {
        a += (r() - 0.5) * 0.9;
        const l = (t.r * 0.9) / 3;
        x += Math.cos(a) * l;
        y += Math.sin(a) * l;
        c.lineTo(x, y);
      }
    }
    return c;
  });
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of tr.pts) {
    x0 = Math.min(x0, p.x);
    y0 = Math.min(y0, p.y);
    x1 = Math.max(x1, p.x);
    y1 = Math.max(y1, p.y);
  }
  return { path, scratches, trees, flags, cracks, box: { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } };
}

/** A small picture of a track, for choosing one. */
function TrackThumb({ n }: { n: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const tr = makeTrack(n);
    const ctx = c.getContext('2d')!;
    const W = c.width, H = c.height;
    ctx.clearRect(0, 0, W, H);
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const p of tr.pts) {
      x0 = Math.min(x0, p.x);
      y0 = Math.min(y0, p.y);
      x1 = Math.max(x1, p.x);
      y1 = Math.max(y1, p.y);
    }
    const k = Math.min((W - 30) / (x1 - x0), (H - 30) / (y1 - y0));
    ctx.save();
    ctx.translate(W / 2 - ((x0 + x1) / 2) * k, H / 2 - ((y0 + y1) / 2) * k);
    ctx.scale(k, k);
    ctx.beginPath();
    tr.pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.closePath();
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#1f3350';
    ctx.lineWidth = 16 / k;
    ctx.stroke();
    ctx.strokeStyle = '#e8f7ff';
    ctx.lineWidth = 9 / k;
    ctx.stroke();
    const s = tr.pts[0];
    ctx.fillStyle = '#e2473a';
    ctx.beginPath();
    ctx.arc(s.x, s.y, 7 / k, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }, [n]);
  return <canvas ref={ref} width={200} height={140} className="race__thumb" />;
}

type Phase = 'intro' | 'race' | 'result';
type Pop = { id: number; text: string; bad?: boolean; art?: string };

export function Race({ race: startRace, health, look: lookProp, best, story, onDone, debug }: Props) {
  const tx = texts();
  useDollReady();
  const look = useMemo<Look>(() => lookProp ?? lookOf(dressFor(loadStyle(), true)), [lookProp]);
  const first = Math.max(0, Math.min(RACES - 1, Math.floor(startRace)));
  const [cur, setCur] = useState(first);
  const [phase, setPhase] = useState<Phase>('intro');
  const [showStory, setShowStory] = useState(story ?? (first === 0 && best?.[0] == null));
  const [results, setResults] = useState<RaceResult[]>([]);
  const [hud, setHud] = useState({ lap: 1, place: 1, item: null as Item | null, count: 0 as number | 'go' | null });
  const [pops, setPops] = useState<Pop[]>([]);
  const [podium, setPodium] = useState<Kind[]>([]);
  const [last, setLast] = useState<RaceResult | null>(null);

  const stRef = useRef<RaceState>(newRace(first, health));
  const sceneRef = useRef<Scenery>(scenery(stRef.current));
  const canvas = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const phaseRef = useRef<Phase>('intro');
  phaseRef.current = phase;
  const input = useRef({ use: false, back: false });
  const steer = useRef<{ id: number; x: number; y: number } | null>(null);
  const keys = useRef(new Set<string>());
  const cam = useRef({ x: 0, y: 0, z: 1, ready: false });
  const kidScreen = useRef({ x: 0, y: 0 });
  const facing = useRef<number[]>([1, 1, 1, 1]);
  const finishAt = useRef<number | null>(null);
  const popNo = useRef(0);
  const slipShown = useRef(false);
  /** What each racer just used, shown in a bubble over its head until `until` (race time). */
  const said = useRef<({ item: Item; until: number } | null)[]>([null, null, null, null]);
  /** Bursts of snow where a snowball hit (race time it started). */
  const bursts = useRef<{ x: number; y: number; t: number }[]>([]);
  /** Snowballs the kid has been warned about. */
  const warned = useRef(new WeakSet<object>());
  /** Push-offs so far: each one is a stroke of the other leg. */
  const strokes = useRef(0);

  /** How often track `n` was lost in a row just now (this visit): the next try on it is a little easier. */
  const lossesOn = (n: number) => results.reduce((k, r) => (r.race !== n ? k : r.place === 1 ? 0 : k + 1), 0);

  const pop = (text: string, bad = false, art?: string) => {
    const id = ++popNo.current;
    setPops((ps) => [...ps.slice(-2), { id, text, bad, art }]);
    window.setTimeout(() => setPops((ps) => ps.filter((p) => p.id !== id)), 1400);
  };

  /** Sets up a race on track `n`, waiting at the start. */
  const setup = (n: number) => {
    stRef.current = newRace(n, health, undefined, lossesOn(n));
    sceneRef.current = scenery(stRef.current);
    cam.current.ready = false;
    finishAt.current = null;
    slipShown.current = false;
    setCur(n);
    setHud({ lap: 1, place: placeOfKid(stRef.current), item: null, count: null });
    setPops([]);
  };
  const go = () => {
    play('tap');
    setShowStory(false);
    setPhase('race');
  };

  // ---------- the loop: step the race, draw it ----------

  useEffect(() => {
    let raf = 0;
    let lastT = performance.now();
    let acc = 0;
    let hudT = 0;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const el = canvas.current;
      if (!el) return;
      const dt = Math.min(0.1, (now - lastT) / 1000);
      lastT = now;
      const st = stRef.current;
      if (debug) (window as unknown as { race?: RaceState }).race = st;
      const running = phaseRef.current === 'race';
      // After the kid finishes, the others skate on behind the result panel.
      const after = phaseRef.current === 'result' && st.racers[0].done !== null;
      if (after) {
        acc += dt;
        while (acc >= DT) {
          step(st, { steer: null, use: false }, DT);
          acc -= DT;
        }
        st.events.length = 0;
      }
      if (running) {
        acc += dt;
        let n = 0;
        while (acc >= DT && n < 6) {
          step(st, { steer: steerAngle(), use: input.current.use, back: input.current.back }, DT);
          input.current.use = false;
          input.current.back = false;
          acc -= DT;
          n++;
        }
        handle(st);
        hudT += dt;
        if (hudT > 0.1) {
          hudT = 0;
          const k = st.racers[0];
          const next = { lap: lapOf(k), place: placeOfKid(st), item: k.item };
          setHud((h) => (h.lap === next.lap && h.place === next.place && h.item === next.item ? h : { ...h, ...next }));
        }
        // The result shows the moment the kid crosses the line.
        if (finishAt.current !== null) finish(st);
      }
      draw(el, st, now / 1000);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
    // The loop reads everything through refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Where the kid wants to go: towards the finger or mouse held down, or the arrow keys. */
  const steerAngle = (): number | null => {
    const k = keys.current;
    const kx = (k.has('ArrowRight') || k.has('d') ? 1 : 0) - (k.has('ArrowLeft') || k.has('a') ? 1 : 0);
    const ky = (k.has('ArrowDown') || k.has('s') ? 1 : 0) - (k.has('ArrowUp') || k.has('w') ? 1 : 0);
    if (kx || ky) return Math.atan2(ky, kx);
    const s = steer.current;
    if (!s) return null;
    const dx = s.x - kidScreen.current.x, dy = s.y - kidScreen.current.y;
    if (Math.hypot(dx, dy) < 18) return null;
    return Math.atan2(dy, dx);
  };

  /** Sounds and words for what happened this frame. */
  const handle = (st: RaceState) => {
    for (const ev of st.events) {
      switch (ev.e) {
        case 'count':
          play('beep');
          setHud((h) => ({ ...h, count: ev.n }));
          break;
        case 'go':
          play('beep-go');
          setHud((h) => ({ ...h, count: 'go' }));
          window.setTimeout(() => setHud((h) => ({ ...h, count: null })), 800);
          break;
        case 'push':
          strokes.current++;
          // One leg, then the other: no two strokes sound quite the same.
          play('skate', { vol: 0.5, rate: strokes.current % 2 ? 1.05 : 0.95 });
          break;
        case 'boost':
          if (ev.who === 0) {
            play('boost');
            pop(tx.pops.boost);
          }
          break;
        case 'pick':
          if (ev.who === 0) {
            play('pop');
            // Just its name and picture: what it does is on the panel before the race, and you find out by using it.
            pop(tx.itemNames[ev.item], false, ITEM_ART[ev.item]);
          }
          break;
        case 'use':
          if (ev.who === 0) play('throw');
          said.current[ev.who] = { item: ev.item, until: st.t + 1.4 };
          break;
        case 'hit': {
          // Your own snowball hitting someone is a good thing; being hit is not.
          // The snowball lands with a splat: loud when it is about you, soft between the others.
          play('splat', { vol: ev.who === 0 || ev.by === 0 ? 1 : 0.4 });
          if (ev.who === 0) play('bad', { vol: 0.6, at: 0.12 });
          else if (ev.by === 0) play('good', { at: 0.12 });
          const r = st.racers[ev.who];
          bursts.current.push({ x: r.x, y: r.y - 50, t: st.t });
          const by = st.racers[ev.by].kind;
          if (ev.who === 0 && by !== 'kid') pop(fmt(tx.pops.hitBy, { name: tx.the[by] }), true, ART[by]);
          else if (ev.by === 0 && r.kind !== 'kid') pop(fmt(tx.pops.youHit, { name: tx.the[r.kind] }), false, ART[r.kind]);
          break;
        }
        case 'eat':
          play('munch');
          pop(tx.pops.eat);
          break;
        case 'crack':
          if (ev.who === 0) {
            play('crack');
            pop(tx.pops.crack, true);
          }
          break;
        case 'sink':
          if (ev.who === 0) {
            play('splash');
            pop(tx.pops.sink, true);
          }
          break;
        case 'bump':
          if (ev.who === 0) {
            // Only the bear is heavy enough to shove you aside.
            play('thump');
            play('growl', { vol: 0.7 });
            pop(tx.pops.bump, true);
          }
          break;
        case 'lap':
          play('bell');
          pop(ev.lap === LAPS ? tx.last : fmt(tx.lap, { n: ev.lap, of: LAPS }));
          break;
        case 'finish':
          if (ev.who === 0) {
            // Over the line: the crowd cheers, loudest for the winner.
            play('cheer', { vol: ev.place === 1 ? 1 : 0.5 });
            play(ev.place === 1 ? 'win' : 'good');
            finishAt.current = st.t;
          }
          break;
      }
    }
    st.events.length = 0;
    const k = st.racers[0];
    if (k.slip >= 1 && !slipShown.current) {
      slipShown.current = true;
      play('whoosh');
      pop(tx.pops.slip);
    }
    if (k.slip < 0.3) slipShown.current = false;
    for (const b of st.balls) {
      if (b.target !== 0 || b.owner === 0 || warned.current.has(b)) continue;
      if (Math.hypot(b.x - k.x, b.y - k.y) > 900) continue;
      warned.current.add(b);
      // A warning: a snowball is coming for you.
      play('beep', { rate: 1.5 });
      const by = st.racers[b.owner].kind;
      if (by !== 'kid') pop(tx.pops.coming, true, ART[by]);
    }
    bursts.current = bursts.current.filter((b) => st.t - b.t < 0.6);
  };

  const finish = (st: RaceState) => {
    const k = st.racers[0];
    const place = st.order.indexOf(0) + 1 || placeOfKid(st);
    const res = { race: st.race, place, time: Math.round((k.done ?? st.t) * 10) / 10 };
    finishAt.current = null;
    setLast(res);
    setResults((rs) => [...rs, res]);
    setPodium(ranking(st).map((i) => st.racers[i].kind));
    setPhase('result');
  };

  // ---------- drawing ----------

  const draw = (el: HTMLCanvasElement, st: RaceState, time: number) => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = wrap.clientWidth, H = wrap.clientHeight;
    if (el.width !== Math.round(W * dpr) || el.height !== Math.round(H * dpr)) {
      el.width = Math.round(W * dpr);
      el.height = Math.round(H * dpr);
    }
    const ctx = el.getContext('2d')!;
    const sc = sceneRef.current;
    const tr = st.track;
    const kid = st.racers[0];

    // Camera: on the kid, a little ahead of where it skates; zoomed to the screen.
    const short = Math.min(W, H);
    const z = Math.max(0.42, Math.min(1.5, short / (short < 600 ? 640 : 780)));
    const c = cam.current;
    const ax = kid.x + Math.cos(kid.dir) * Math.min(160, kid.v * 0.5);
    const ay = kid.y + Math.sin(kid.dir) * Math.min(160, kid.v * 0.5);
    if (!c.ready) {
      c.x = ax;
      c.y = ay;
      c.ready = true;
    }
    c.x += (ax - c.x) * 0.08;
    c.y += (ay - c.y) * 0.08;
    c.z = z;
    kidScreen.current = { x: (kid.x - c.x) * z + W / 2, y: (kid.y - c.y) * z + H / 2 };

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#f2f9fd';
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.scale(z, z);
    ctx.translate(-c.x, -c.y);
    const view = { x0: c.x - W / 2 / z - 300, y0: c.y - H / 2 / z - 300, x1: c.x + W / 2 / z + 300, y1: c.y + H / 2 / z + 300 };
    const seen = (x: number, y: number) => x > view.x0 && x < view.x1 && y > view.y0 && y < view.y1;

    // Snow dots on the ground.
    ctx.fillStyle = 'rgba(160, 200, 225, .35)';
    const g = 90;
    for (let x = Math.floor(view.x0 / g) * g; x < view.x1; x += g) {
      for (let y = Math.floor(view.y0 / g) * g; y < view.y1; y += g) {
        const j = ((x * 7 + y * 13) % 50) - 25;
        ctx.beginPath();
        ctx.arc(x + j, y - j * 0.6, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // The lake, the snow bank round it, the skating track on it.
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = (HALF + 190) * 2;
    ctx.stroke(sc.path);
    ctx.strokeStyle = '#9fd3ee';
    ctx.lineWidth = (HALF + 145) * 2;
    ctx.stroke(sc.path);
    // Rough, snowy ice next to the track (it slows you down)...
    ctx.strokeStyle = '#c4e4f3';
    ctx.lineWidth = (HALF + 128) * 2;
    ctx.stroke(sc.path);
    // ...and smooth ice: the track, and a strip past the flags so brushing past them costs nothing.
    ctx.strokeStyle = '#e4f5fd';
    ctx.lineWidth = (HALF + 50) * 2;
    ctx.stroke(sc.path);
    ctx.strokeStyle = 'rgba(120, 170, 205, .35)';
    ctx.lineWidth = 2.5;
    ctx.stroke(sc.scratches);
    // Edges of the track: a dashed line of blue paint on the ice.
    ctx.setLineDash([40, 40]);
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(63, 127, 208, .5)';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      for (let s = 0; s <= tr.len; s += 20) {
        const p = pointAt(tr, s, side * HALF);
        if (s) ctx.lineTo(p.x, p.y);
        else ctx.moveTo(p.x, p.y);
      }
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Start and finish: a chequered band across the track.
    {
      const p = pointAt(tr, 0, 0);
      const a = Math.atan2(p.ty, p.tx);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(a);
      const sq = 20;
      for (let i = -HALF / sq; i < HALF / sq; i++) {
        for (let j = 0; j < 2; j++) {
          ctx.fillStyle = (i + j) & 1 ? '#1f3350' : '#ffffff';
          ctx.fillRect(j * sq - sq, i * sq, sq, sq);
        }
      }
      ctx.restore();
    }

    // Boost lanes: strips of black ice with arrows running along them.
    for (const l of st.lanes) {
      ctx.beginPath();
      for (let s = l.s0; s <= l.s1; s += 20) {
        const p = pointAt(tr, s, l.off - l.half);
        if (s === l.s0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      for (let s = l.s1; s >= l.s0; s -= 20) {
        const p = pointAt(tr, s, l.off + l.half);
        ctx.lineTo(p.x, p.y);
      }
      ctx.closePath();
      ctx.fillStyle = 'rgba(24, 44, 78, .85)';
      ctx.fill();
      ctx.strokeStyle = '#7fd4ff';
      ctx.lineWidth = 4;
      ctx.stroke();
      const shift = (time * 160) % 50;
      ctx.strokeStyle = 'rgba(160, 230, 255, .9)';
      ctx.lineWidth = 6;
      for (let s = l.s0 + 15 + shift; s < l.s1 - 15; s += 50) {
        const a = pointAt(tr, s, l.off - l.half * 0.6), b = pointAt(tr, s + 18, l.off), d = pointAt(tr, s, l.off + l.half * 0.6);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.lineTo(d.x, d.y);
        ctx.stroke();
      }
    }

    // Thin ice: grey and see-through, then cracked, then broken open to dark water.
    st.thin.forEach((t, k) => {
      if (!seen(t.x, t.y)) return;
      ctx.beginPath();
      ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
      if (t.stage === 2) {
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(t.x, t.y, t.r * 0.88, 0, Math.PI * 2);
        const wv = ctx.createRadialGradient(t.x, t.y, 4, t.x, t.y, t.r);
        wv.addColorStop(0, '#16405e');
        wv.addColorStop(1, '#2a6f97');
        ctx.fillStyle = wv;
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.35)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(t.x, t.y, t.r * (0.4 + 0.2 * Math.sin(time * 3 + k)), 0, Math.PI * 2);
        ctx.stroke();
      } else {
        const gr = ctx.createRadialGradient(t.x, t.y, 2, t.x, t.y, t.r);
        gr.addColorStop(0, 'rgba(70, 120, 150, .55)');
        gr.addColorStop(1, 'rgba(110, 160, 190, .18)');
        ctx.fillStyle = gr;
        ctx.fill();
        if (t.stage === 1) {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 5;
          ctx.stroke(sc.cracks[k]);
          ctx.strokeStyle = '#1f3350';
          ctx.lineWidth = 2;
          ctx.stroke(sc.cracks[k]);
        }
      }
    });

    // Everything standing up, back to front.
    const sprites: { y: number; f: () => void }[] = [];
    const img = (id: string, x: number, y: number, h: number, flip = false, rot = 0, alpha = 1) => {
      const im = pic(id);
      if (!im) return;
      const w = (h * im.naturalWidth) / im.naturalHeight;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(x, y);
      if (rot) ctx.rotate(rot);
      if (flip) ctx.scale(-1, 1);
      ctx.drawImage(im, -w / 2, -h, w, h);
      ctx.restore();
    };
    for (const t of sc.trees) if (seen(t.x, t.y)) sprites.push({ y: t.y, f: () => img(t.id, t.x, t.y, t.h) });
    for (const f of sc.flags) if (seen(f.x, f.y)) sprites.push({ y: f.y, f: () => img('racevlag', f.x, f.y, 80) });
    for (const b of st.boxes) {
      if (b.wait > 0 || !seen(b.x, b.y)) continue;
      sprites.push({
        y: b.y,
        f: () => {
          const bob = Math.sin(time * 3 + b.x) * 6;
          ctx.fillStyle = 'rgba(31, 51, 80, .15)';
          ctx.beginPath();
          ctx.ellipse(b.x, b.y, 26, 9, 0, 0, Math.PI * 2);
          ctx.fill();
          img('ijspakket', b.x, b.y - 10 + bob, 62, false, Math.sin(time * 2 + b.y) * 0.15);
        },
      });
    }
    for (const f of st.fish) sprites.push({ y: f.y, f: () => img('vis', f.x, f.y + 10, 46) });
    for (const ball of st.balls) {
      const colour = COLOUR[st.racers[ball.owner].kind];
      // A trail of snow puffs in the thrower's colour, back towards whoever threw it.
      for (let d = 30; d <= 180; d += 30) {
        const p = pointAt(tr, ball.s + (ball.back ? d : -d), ball.off);
        ctx.globalAlpha = 0.55 * (1 - d / 200);
        ctx.fillStyle = colour;
        ctx.beginPath();
        ctx.arc(p.x, p.y - 18, 14 - d / 20, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      sprites.push({
        y: ball.y,
        f: () => {
          ctx.fillStyle = 'rgba(31, 51, 80, .15)';
          ctx.beginPath();
          ctx.ellipse(ball.x, ball.y, 22, 8, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = colour;
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.ellipse(ball.x, ball.y, 26, 10, 0, 0, Math.PI * 2);
          ctx.stroke();
          img('sneeuwbal', ball.x, ball.y + 4, 46, false, time * 10);
        },
      });
    }
    st.racers.forEach((r, k) => sprites.push({ y: r.y, f: () => drawRacer(ctx, r, k, time, img) }));
    sprites.sort((a, b) => a.y - b.y);
    for (const s of sprites) s.f();

    // Bursts of snow where a snowball hit.
    for (const b of bursts.current) {
      const q = (st.t - b.t) / 0.6;
      ctx.fillStyle = `rgba(255, 255, 255, ${1 - q})`;
      ctx.strokeStyle = `rgba(31, 51, 80, ${0.6 * (1 - q)})`;
      ctx.lineWidth = 2;
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(b.x + Math.cos(a) * (12 + q * 70), b.y + Math.sin(a) * (10 + q * 50), 13 * (1 - q * 0.6), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    // A snowball rolling at the kid: a warning beside it, on the side the ball comes from, in the thrower's colour.
    for (const ball of st.balls) {
      if (ball.target !== 0 || ball.owner === 0) continue;
      const d = Math.hypot(ball.x - kid.x, ball.y - kid.y);
      if (d > 1000 || d < 60) continue;
      const ux = (ball.x - kid.x) / d, uy = (ball.y - kid.y) / d;
      const wx = kid.x + ux * 120, wy = kid.y - 60 + uy * 90;
      const pulse = 1 + Math.sin(time * 14) * 0.08;
      ctx.save();
      ctx.translate(wx, wy);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = COLOUR[st.racers[ball.owner].kind];
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(0, 0, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      img('sneeuwbal', wx, wy + 17, 34);
      img(ART[st.racers[ball.owner].kind as Exclude<Kind, 'kid'>], wx + 34, wy + 8, 48, ux < 0);
    }

    // A marker over the kid, so you always see which one you are.
    {
      const bob = Math.sin(time * 5) * 5;
      const y = kid.y - SIZE.kid * 80 - 34 + bob;
      ctx.fillStyle = COLOUR.kid;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(kid.x - 16, y - 14);
      ctx.lineTo(kid.x + 16, y - 14);
      ctx.lineTo(kid.x, y + 6);
      ctx.closePath();
      ctx.stroke();
      ctx.fill();
    }
    ctx.restore();

    // The little map, top right under the close button.
    const m = Math.max(90, Math.min(190, short * 0.24));
    const k2 = Math.min(m / sc.box.w, m / sc.box.h);
    const mx = W - m - 14, my = 78;
    ctx.save();
    ctx.translate(mx + m / 2 - (sc.box.x + sc.box.w / 2) * k2, my + m / 2 - (sc.box.y + sc.box.h / 2) * k2);
    ctx.scale(k2, k2);
    ctx.strokeStyle = 'rgba(31, 51, 80, .55)';
    ctx.lineWidth = 34 / k2 / 3;
    ctx.stroke(sc.path);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 20 / k2 / 3;
    ctx.stroke(sc.path);
    [...st.racers.keys()].reverse().forEach((k) => {
      const r = st.racers[k];
      ctx.fillStyle = COLOUR[r.kind];
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2 / k2;
      ctx.beginPath();
      ctx.arc(r.x, r.y, (k === 0 ? 7 : 5) / k2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
    ctx.restore();
  };

  const drawRacer = (
    ctx: CanvasRenderingContext2D,
    r: Racer,
    k: number,
    time: number,
    img: (id: string, x: number, y: number, h: number, flip?: boolean, rot?: number, alpha?: number) => void,
  ) => {
    // Facing left or right, with a little dead zone so it does not flicker going up or down.
    const cx = Math.cos(r.dir);
    if (cx > 0.15) facing.current[k] = 1;
    else if (cx < -0.15) facing.current[k] = -1;
    const flip = facing.current[k] < 0;
    const sinkDown = r.sink > 0 ? Math.min(1, (1 - r.sink) * 4) * 0.55 * Math.min(1, r.sink * 3) : 0;
    const h = r.kind === 'kid' ? SIZE.kid * 80 : SIZE[r.kind];

    // Shadow, and the water ring when it has sunk in.
    ctx.fillStyle = 'rgba(31, 51, 80, .18)';
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, h * 0.32, h * 0.09, 0, 0, Math.PI * 2);
    ctx.fill();
    // Speed lines behind it with a boost or the cold wind.
    if ((r.boost > 0 || r.wind > 0) && r.sink <= 0) {
      ctx.strokeStyle = r.wind > 0 ? 'rgba(140, 210, 255, .8)' : 'rgba(255, 255, 255, .95)';
      ctx.lineWidth = 5;
      for (let i = 0; i < 3; i++) {
        const back = 60 + ((time * 400 + i * 40) % 90);
        const side = (i - 1) * h * 0.18;
        const x = r.x - Math.cos(r.dir) * back - Math.sin(r.dir) * side;
        const y = r.y - h * 0.35 - Math.sin(r.dir) * back + Math.cos(r.dir) * side;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - Math.cos(r.dir) * 40, y - Math.sin(r.dir) * 40);
        ctx.stroke();
      }
    }
    if (r.wind > 0) img('koude-wind', r.x - Math.cos(r.dir) * 90, r.y - h * 0.3 - Math.sin(r.dir) * 50, 90, flip, 0, Math.min(1, r.wind));

    ctx.save();
    if (r.sink > 0) {
      // Half under water: only what is above the waterline shows.
      ctx.beginPath();
      ctx.rect(r.x - 200, r.y - 400, 400, 400 - 4);
      ctx.clip();
      ctx.translate(0, h * sinkDown);
    }
    const lean = r.kind === 'seal' || r.kind === 'kid' ? 0 : Math.sin(r.phase) * 0.06;
    const spin = r.spin > 0 ? r.spin * 14 : 0;
    if (spin || lean) {
      ctx.translate(r.x, r.y - h * 0.45);
      ctx.rotate(spin + lean * (flip ? -1 : 1));
      ctx.translate(-r.x, -(r.y - h * 0.45));
    }
    if (r.kind === 'kid') {
      ctx.translate(r.x, r.y);
      ctx.scale(SIZE.kid, SIZE.kid);
      // One stroke per push-off, the legs taking turns: the pushing leg goes out behind and comes
      // back under over half a second, then the kid glides on both blades until the next push.
      const strokePhase = (strokes.current % 2) * Math.PI + Math.min(1, r.since / 0.5) * Math.PI;
      const moving = r.v > 20 && r.since < 0.5;
      if (!drawSkater(ctx, 0, 0, look, strokePhase, flip, moving || r.v > 20)) {
        drawPerson(ctx, 0, 0, look, { facing: 'side', flip, phase: r.phase, moving: r.v > 20, time });
      }
    } else {
      const bob = r.kind === 'seal' ? Math.sin(r.phase * 0.5) * 2 : Math.abs(Math.sin(r.phase * 0.5)) * -5;
      img(ART[r.kind], r.x, r.y + 4 + bob, h, flip);
      if (r.eat > 0) img('vis', r.x + (flip ? -1 : 1) * h * 0.38, r.y - h * 0.55 + Math.sin(time * 18) * 4, 34, flip);
    }
    ctx.restore();
    const st = stRef.current;
    // Dizzy after a snowball: little stars circling over the head.
    if (r.spin > 0) {
      ctx.fillStyle = '#ffd23f';
      ctx.strokeStyle = '#1f3350';
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        const a = time * 6 + (i / 3) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(r.x + Math.cos(a) * 32, r.y - h - 6 + Math.sin(a) * 9, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
    // What it just used, in a speech bubble over its head (so you see who threw the snowball).
    const used = said.current[k];
    if (used && st.t < used.until) {
      const by = r.y - h - 52;
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = COLOUR[r.kind];
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(r.x, by, 32, 0, Math.PI * 2);
      ctx.moveTo(r.x - 9, by + 28);
      ctx.lineTo(r.x, by + 46);
      ctx.lineTo(r.x + 9, by + 28);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(r.x, by, 32, 0, Math.PI * 2);
      ctx.fill();
      img(ITEM_ART[used.item], r.x, by + 20, 40);
    }
    if (r.sink > 0) {
      ctx.strokeStyle = 'rgba(255,255,255,.9)';
      ctx.lineWidth = 4;
      for (let i = 0; i < 2; i++) {
        const q = ((1 - r.sink) * 1.5 + i * 0.4) % 1;
        ctx.globalAlpha = 1 - q;
        ctx.beginPath();
        ctx.ellipse(r.x, r.y, 30 + q * 50, 10 + q * 16, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
  };

  // ---------- input ----------

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (phaseRef.current !== 'race') return;
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (key === ' ' || key === 'Enter' || key === 'x' || key === 'Shift') {
        if (!e.repeat) input.current.use = true;
        e.preventDefault();
      } else if (key === 'b' || key === 'z') {
        // A snowball backwards, at whoever is behind you.
        if (!e.repeat) input.current.back = true;
        e.preventDefault();
      } else if (key.startsWith('Arrow') || 'wasd'.includes(key)) {
        keys.current.add(key);
        e.preventDefault();
      }
    };
    const up = (e: KeyboardEvent) => keys.current.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key);
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  const where = (e: ReactPointerEvent) => {
    const r = wrapRef.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const pDown = (e: ReactPointerEvent) => {
    if (phase !== 'race') return;
    const p = where(e);
    if (steer.current) return;
    try {
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      // Not a live pointer: steering still follows while it stays on the ice.
    }
    steer.current = { id: e.pointerId, ...p };
  };
  const pMove = (e: ReactPointerEvent) => {
    const s = steer.current;
    if (!s || s.id !== e.pointerId) return;
    const p = where(e);
    s.x = p.x;
    s.y = p.y;
  };
  const pUp = (e: ReactPointerEvent) => {
    const s = steer.current;
    if (!s || s.id !== e.pointerId) return;
    steer.current = null;
  };

  // ---------- screen ----------

  const st = stRef.current;
  const rival = SETUP[cur].rival;
  const won = results.some((r) => r.place === 1 && r.race === cur);
  /** Every track has been won, now or on an earlier visit (a best time is only kept for a win). */
  const allWon = Array.from({ length: RACES }, (_, n) => n).every((n) => best?.[n] != null || results.some((r) => r.race === n && r.place === 1));
  const bestHere = Math.min(...[best?.[cur] ?? Infinity, ...results.filter((r) => r.race === cur).map((r) => r.time)]);
  const lots = st.thin.length >= 4 + cur;

  return (
    <div className="race" ref={wrapRef}>
      <canvas
        ref={canvas}
        className="race__ice"
        onPointerDown={pDown}
        onPointerMove={pMove}
        onPointerUp={pUp}
        onPointerCancel={pUp}
      />

      {phase === 'race' && (
        <>
          <div className="race__top">
            <span className={`race__place race__place--${hud.place}`}>{tx.places[hud.place - 1]}</span>
            <span className="race__lap">{fmt(tx.lap, { n: hud.lap, of: LAPS })}</span>
          </div>
          <div className="race__pops">
            {pops.map((p) => (
              <span key={p.id} className={p.bad ? 'race__pop is-bad' : 'race__pop'}>
                {p.art && <Art id={p.art} />}
                {p.text}
              </span>
            ))}
          </div>
          {hud.count !== null && (
            <div className="race__count" key={String(hud.count)}>
              {hud.count === 'go' ? tx.go : hud.count}
            </div>
          )}
          <button
            className={hud.item ? 'race__item has-item' : 'race__item'}
            onPointerDown={(e) => {
              e.stopPropagation();
              input.current.use = true;
            }}
            aria-label={tx.use}
            disabled={!hud.item}
          >
            {hud.item && <Art id={ITEM_ART[hud.item]} label={tx.items[hud.item]} />}
          </button>
          {/* With a snowball: a second, smaller button throws it backwards, at whoever is behind you. */}
          {hud.item === 'ball' && (
            <button
              className="race__back"
              onPointerDown={(e) => {
                e.stopPropagation();
                input.current.back = true;
              }}
              aria-label={tx.throwBack}
            >
              <Art id="sneeuwbal" />
              <svg viewBox="0 0 40 40" aria-hidden="true">
                <path d="M30 8 C 38 18, 30 32, 16 30" />
                <path d="M21 23 L 14 30 L 22 36" />
              </svg>
            </button>
          )}
        </>
      )}

      <button className="icon-btn race__close" onClick={() => onDone(results)} aria-label={tx.back}>
        ✕
      </button>

      {phase === 'intro' && (
        <div className="race__panel">
          <h2>{tx.title}</h2>
          {showStory ? (
            <>
              <div className="race__story">
                <Art id="schaatsbeker" className="race__cup" />
                <div>
                  {tx.story.map((line) => (
                    <p key={line}>{line}</p>
                  ))}
                </div>
              </div>
              <button className="btn btn--big btn--green btn--pulse" onClick={() => setShowStory(false)}>
                {tx.toTracks}
              </button>
            </>
          ) : (
            <>
              <div className="race__tracks">
                {tx.tracks.map((name, n) => (
                  <button
                    key={name}
                    className={['race__track', n === cur && 'is-on'].filter(Boolean).join(' ')}
                    onClick={() => {
                      play('tap');
                      setup(n);
                    }}
                  >
                    <TrackThumb n={n} />
                    <span>{name}</span>
                    {best?.[n] != null || results.some((r) => r.race === n && r.place === 1) ? <Art id="schaatsbeker" className="race__won" /> : null}
                  </button>
                ))}
              </div>
              <div className="race__rival">
                <Art id={ART[rival]} />
                <p>{tx.rivals[cur]}</p>
              </div>
              {/* What can be in an ice block: its picture, and what it does. */}
              <div className="race__block">
                <h3>{tx.inBlock}</h3>
                <ul className="race__things">
                  {(Object.keys(ITEM_ART) as Item[]).map((it) => (
                    <li key={it}>
                      <Art id={ITEM_ART[it]} />
                      <span>{tx.items[it]}</span>
                    </li>
                  ))}
                </ul>
              </div>
              {lots && <p className="race__thin">{tx.thin}</p>}
              <button className="btn btn--big btn--green btn--pulse" onClick={go}>
                {tx.start}
              </button>
            </>
          )}
        </div>
      )}

      {phase === 'result' && last && (
        <div className="race__panel race__panel--result">
          <h2>{last.place === 1 ? tx.result.win : fmt(tx.result.place, { place: tx.places[last.place - 1] })}</h2>
          <div className="race__podium">
            {podium.map((kind, i) => (
              <div key={kind} className={`race__step race__step--${i + 1}`} style={{ ['--c' as string]: COLOUR[kind] }}>
                {kind === 'kid' ? <img className="art" src={playerKid(look, 'front')} alt={tx.names.kid} /> : <Art id={ART[kind]} label={tx.names[kind]} />}
                <b>{tx.places[i]}</b>
              </div>
            ))}
          </div>
          {last.place === 1 && <Art id="schaatsbeker" className="race__cup race__cup--won" />}
          <p className="race__time">
            {fmt(tx.result.time, { t: last.time.toFixed(1) })}
            {Number.isFinite(bestHere) && bestHere < last.time && (
              <>
                <br />
                <small>{fmt(tx.result.best, { t: bestHere.toFixed(1) })}</small>
              </>
            )}
          </p>
          {last.place > 1 && <p className="race__olaf">{tx.result.olaf[results.length % tx.result.olaf.length]}</p>}
          {won && allWon && <p className="race__olaf">{tx.result.all}</p>}
          <div className="btn-row">
            {/* After a loss, trying again is the big green button. */}
            <button
              className={last.place > 1 ? 'btn btn--big btn--green btn--pulse' : 'btn btn--big'}
              onClick={() => {
                play('tap');
                setup(cur);
                setPhase('race');
              }}
            >
              {tx.result.again}
            </button>
            {last.place === 1 && cur + 1 < RACES ? (
              <button
                className="btn btn--big btn--green btn--pulse"
                onClick={() => {
                  play('tap');
                  setup(cur + 1);
                  setPhase('intro');
                }}
              >
                {tx.result.next}
              </button>
            ) : (
              <button className={last.place > 1 ? 'btn btn--big' : 'btn btn--big btn--green'} onClick={() => { play('tap'); onDone(results); }}>
                {tx.result.done}
              </button>
            )}
          </div>
        </div>
      )}

      {debug && phase === 'race' && (
        <div className="race__debug">
          <button className="btn btn--ghost" onClick={() => debugJump(stRef.current, true)}>
            Debug: win
          </button>
          <button className="btn btn--ghost" onClick={() => debugJump(stRef.current, false)}>
            Debug: lose
          </button>
        </div>
      )}
    </div>
  );
}

/** Debug: put the kid (or everybody else) just before the finish of the last lap. */
function debugJump(st: RaceState, kidWins: boolean) {
  const tr: Track = st.track;
  st.racers.forEach((r, k) => {
    if ((k === 0) !== kidWins) return;
    const s = tr.len - 80 - k * 30;
    const p = pointAt(tr, s, r.off);
    r.x = p.x;
    r.y = p.y;
    r.s = s;
    r.i = Math.floor(s / 10) % tr.pts.length;
    r.lap = LAPS - 1;
    r.half = true;
    r.prog = r.lap * tr.len + s;
    r.dir = Math.atan2(p.ty, p.tx);
  });
}
