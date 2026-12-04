import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Art, artUrl } from '../../components/Art';
import { fmt, useT } from '../../i18n';
import { isles as NL } from '../../i18n/nl-isles';
import { play, step as footstep } from '../../lib/sound';
import { grade } from '../../state/age';
import { drawPerson, playerKid, useDollReady } from '../doll';
import type { Look } from '../draw';
import { mix, rnd } from '../waterland';
import type { JumpResult } from './jump';
import {
  BED, BODY, COURSES, KID, LAND_ROOM, OVER, ROW, RUN, aim, ditchNo, ditchOf, hands, hangFeet, metres, newJump, poleLine, reach, step,
  type Ditch, type Jump, type Phase, type Why,
} from './jumpLogic';
import type { ScreenProps } from './kit';
import './jump.css';

// The pole-jump game on Waterland (fierljeppen), a full-screen game of its own (its rules are in jumpLogic.ts).
//
//   story   the very first time: what fierljeppen is.
//   pick    choose a course (a wider one opens when you got across the one before), see how the island's
//           health shows in the ditches, and read how to play.
//   play    seen from the side, in a cut through the land. You run up by yourself; the big button plants the
//           pole and lets go, the other one climbs. In the water? The same ditch again, at once.
//   result  how far every jump was, the golden clog when you stayed dry, and on to the next course.
//
// The polder behind (two generated pictures: fresh and sodden) fades with the island's health; the banks, the
// ditches and the water in them are drawn here, because their width, their mud and their level change with it.
// Jet, Sami and opa Koos watch from the far bank with the sheep; a frog and a duck sit in the ditch.

type Mode = 'story' | 'pick' | 'play' | 'result';
type Pop = { id: number; text: string; bad?: boolean };
/** What the buttons show: which step of the jump it is, and how far the climb is. */
type Ui = { phase: Phase; over: boolean; grips: number; of: number; auto: boolean; cue: boolean; k: number; early: boolean };
type Drop = { x: number; y: number; vx: number; vy: number; r: number };

const DT = 1 / 60;
const INK = '#1f3350';
/** The vault pole's picture (public/art/jump-stok.webp, 224 x 1000): its cap and grip, its shaft (stretched to the pole's length) and its foot plate. */
const STOK = { w: 224, h: 1000, top: 250, foot: 108, shaft: 62 };
/** How thick the pole is drawn, in metres. */
const POLE_THICK = 0.15;

const images = new Map<string, HTMLImageElement>();
function pic(src: string): HTMLImageElement | null {
  let im = images.get(src);
  if (!im) {
    im = new Image();
    im.src = src;
    images.set(src, im);
  }
  return im.complete && im.naturalWidth > 0 ? im : null;
}
const art = (id: string) => pic(artUrl(id));

const smooth = (k: number) => k * k * (3 - 2 * k);
const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));

/** Where each ditch of a course begins (its near edge), from the first one's. */
function edges(row: Ditch[]): number[] {
  const at = [0];
  for (let k = 1; k < row.length; k++) at.push(at[k - 1] + row[k - 1].w + LAND_ROOM + RUN);
  return at;
}

/** A small picture of a course, for choosing one: its ditches in a cut through the land. */
function CourseThumb({ n, coping }: { n: number; coping: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d')!;
    const W = c.width, H = c.height;
    const row = Array.from({ length: ROW[n] }, (_, k) => ditchOf(n, k, { coping, grade: 2, misses: 0 }));
    const gap = 1.6;
    const total = row.reduce((a, d) => a + d.w + gap, gap);
    const k = W / total;
    const top = H * 0.46;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = mix('#b9c4cc', '#bfe6fb', coping);
    ctx.fillRect(0, 0, W, top);
    ctx.fillStyle = '#8a6a48';
    ctx.fillRect(0, top, W, H - top);
    let x = gap;
    for (const d of row) {
      const x0 = x * k, x1 = (x + d.w) * k;
      const deep = Math.min(H - top - 6, BED * k * 1.2);
      ctx.fillStyle = '#5f4a36';
      ctx.beginPath();
      ctx.moveTo(x0, top);
      ctx.lineTo(x0 + 4, top + deep);
      ctx.lineTo(x1 - 4, top + deep);
      ctx.lineTo(x1, top);
      ctx.fill();
      ctx.fillStyle = mix('#6a9cc0', '#5cc8f4', coping);
      const lvl = top + deep * (0.12 + 0.3 * coping);
      ctx.beginPath();
      ctx.moveTo(x0 + 1, lvl);
      ctx.lineTo(x0 + 4, top + deep);
      ctx.lineTo(x1 - 4, top + deep);
      ctx.lineTo(x1 - 1, lvl);
      ctx.fill();
      x += d.w + gap;
    }
    // The top of the banks: grass, or mud while the island cannot cope.
    ctx.fillStyle = mix('#8f7350', '#62c14a', coping);
    x = 0;
    for (const d of [...row, null]) {
      const to = d ? x + gap : total;
      ctx.fillRect(x * k - 1, top - 3, (to - x) * k + 2, 7);
      if (d) x = to + d.w;
    }
  }, [n, coping]);
  return <canvas ref={ref} width={220} height={100} className="wjump__thumb" />;
}

export function JumpGame({ engine, debug, onClose }: ScreenProps) {
  const t = useT();
  const tx = (t.isles.water.water ?? NL.water.water!).parts.jump.game;
  useDollReady();
  const spec = useMemo(() => engine.jump.spec(), [engine]);
  const look: Look = spec.look;
  const coping = spec.coping;
  const age = useMemo(() => grade(), []);
  const num = useCallback((m: number) => m.toFixed(1).replace('.', tx.decimal), [tx.decimal]);

  const [mode, setMode] = useState<Mode>(spec.first ? 'story' : 'pick');
  const [cur, setCur] = useState(spec.course);
  const [won, setWon] = useState(spec.won);
  const [dry, setDry] = useState(spec.dry);
  const [best, setBest] = useState(spec.best);
  const [pops, setPops] = useState<Pop[]>([]);
  const [note, setNote] = useState('');
  const [locked, setLocked] = useState(false);
  const [ui, setUi] = useState<Ui>({ phase: 'ready', over: false, grips: 0, of: 4, auto: false, cue: false, k: 0, early: false });
  const [last, setLast] = useState<{ course: number; jumps: number[]; wet: number; records: boolean[] } | null>(null);

  const wrapRef = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const modeRef = useRef<Mode>(mode);
  modeRef.current = mode;
  const txRef = useRef(tx);
  txRef.current = tx;
  const bestRef = useRef([...spec.best]);
  const results = useRef<JumpResult[]>([]);
  const input = useRef({ act: false, climb: false, hold: false });
  const popNo = useRef(0);
  const lastPop = useRef({ text: '', at: 0 });
  /** The course being jumped: its ditches, where they lie, which one is next, and how it went so far. */
  const run = useRef({ course: spec.course, row: [] as Ditch[], at: [0], k: 0, jumps: [] as number[], records: [] as boolean[], wet: 0, misses: 0 });
  const jump = useRef<Jump | null>(null);
  /** What only the picture knows: the camera, the pole after you let go, splashes, who is cheering. */
  const view = useRef({
    time: 0, cam: 0, camReady: false, planted: false, free: false, polePhi: 0, thumped: false,
    drops: [] as Drop[], splashAt: -9, splashX: 0, cheerAt: -9, frogAt: -9, duckAt: -9, stepAt: 0, wetWhy: null as Why | null,
    flags: [] as { x: number; m: number }[], ppm: 40, groundY: 300, w: 0, h: 0,
  });

  const pop = (text: string, bad = false) => {
    const now = performance.now();
    if (lastPop.current.text === text && now - lastPop.current.at < 900) return;
    lastPop.current = { text, at: now };
    const id = ++popNo.current;
    setPops((ps) => [...ps.slice(-1), { id, text, bad }]);
    window.setTimeout(() => setPops((ps) => ps.filter((p) => p.id !== id)), 1500);
  };

  const tune = (misses: number) => ({ coping, grade: age, misses });

  /** A fresh try at ditch `k` of the course at hand. `from`: where you stand, seen from that ditch (after the one before). */
  const tryDitch = (k: number, from?: number) => {
    const r = run.current;
    r.k = k;
    const d = ditchOf(r.course, k, tune(r.misses));
    jump.current = newJump(d, from);
    const v = view.current;
    v.planted = false;
    v.free = false;
    v.thumped = false;
    v.drops = [];
    v.wetWhy = null;
    input.current = { act: false, climb: false, hold: false };
  };

  /** Sets up a course, waiting at its first ditch. */
  const setup = (n: number) => {
    const row = Array.from({ length: ROW[n] }, (_, k) => ditchOf(n, k, tune(0)));
    run.current = { course: n, row, at: edges(row), k: 0, jumps: [], records: [], wet: 0, misses: 0 };
    view.current.flags = [];
    view.current.camReady = false;
    tryDitch(0);
    setCur(n);
    setNote('');
    setPops([]);
  };

  /** What was tried of the course at hand goes into the results (once), also when it was left half-way. */
  const bank = (done: boolean) => {
    const r = run.current;
    if (!done && !r.jumps.length && !r.wet) return;
    results.current.push({ course: r.course, jumps: [...r.jumps], wet: r.wet, done });
    r.jumps = [];
    r.wet = 0;
  };

  const leave = () => {
    if (modeRef.current === 'play') bank(false);
    engine.jump.done(results.current);
    onClose();
  };

  const start = (n: number) => {
    play('tap');
    setup(n);
    setMode('play');
  };

  // The first course is set up at once, so the ditch shows behind the panels.
  useEffect(() => {
    setup(spec.course);
    // Only once: the game sets up every later course itself.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---------- what happened this step: sounds, words, who reacts ----------

  const handle = (j: Jump) => {
    const T = txRef.current;
    const v = view.current;
    const r = run.current;
    for (const ev of j.events) {
      switch (ev.e) {
        case 'go':
          play('whoosh', { vol: 0.5 });
          setNote('');
          break;
        case 'step':
          play('tok', { vol: 0.25, rate: 1.4 });
          break;
        case 'early':
          // The pole thuds into the grass and stays there.
          play('thump', { vol: 0.6 });
          play('hmm', { at: 0.1, vol: 0.7 });
          pop(T.pops.early, true);
          break;
        case 'plant': {
          v.planted = true;
          // The foot plate hits the bed of the ditch, and the pole creaks as it takes your weight.
          play('thump', { vol: 0.8 });
          play('creak', { at: 0.05, dur: 0.6, vol: 0.6 });
          if (ev.q >= 0.8) play('good', { at: 0.1 });
          pop(T.pops.plant[ev.q >= 0.8 ? 2 : ev.q >= 0.4 ? 1 : 0] ?? '');
          break;
        }
        case 'grip':
          play('tick', { rate: 0.9 + ev.n * 0.07 });
          break;
        case 'top':
          play('sparkle', { vol: 0.7 });
          pop(T.pops.top);
          break;
        case 'over':
          if (j.d.help) pop(T.pops.over);
          break;
        case 'wait':
          pop(T.pops.wait, true);
          break;
        case 'let':
          v.free = true;
          v.polePhi = j.phi;
          play('throw');
          break;
        case 'slip':
          play('squish');
          break;
        case 'land': {
          const m = metres(ev.at);
          const n = ditchNo(r.course, r.k);
          const before = bestRef.current[n];
          const record = m > before;
          r.jumps[r.k] = m;
          r.records[r.k] = record && before > 0;
          r.misses = 0;
          v.flags = v.flags.filter((f) => f.x < r.at[r.k]).concat({ x: r.at[r.k] + ev.at, m });
          v.cheerAt = v.time;
          play('thump', { vol: ev.flop ? 1 : 0.6 });
          play('cheer', { vol: 0.7, at: 0.1 });
          play('baa', { at: 0.5, vol: 0.5 });
          pop(fmt(ev.flop ? T.pops.flop : T.pops.land, { m: num(m) }));
          if (record) {
            bestRef.current[n] = m;
            setBest([...bestRef.current]);
            if (before > 0) {
              play('bell', { at: 0.3 });
              window.setTimeout(() => pop(txRef.current.pops.record), 500);
            }
          }
          break;
        }
        case 'splash': {
          r.wet += 1;
          r.misses += 1;
          v.splashAt = v.time;
          v.splashX = r.at[r.k] + ev.x;
          v.frogAt = v.time;
          v.duckAt = v.time;
          v.wetWhy = ev.why;
          // Still on the pole: it falls on without you.
          if (v.planted && !v.free) {
            v.polePhi = j.phi;
            v.free = true;
          }
          for (let i = 0; i < 16; i++) {
            const a = -Math.PI / 2 + (rnd(i * 3 + r.wet) - 0.5) * 2.2;
            const sp = 2.2 + rnd(i * 7 + 1) * 3.2;
            v.drops.push({ x: v.splashX, y: -j.d.drop, vx: Math.cos(a) * sp, vy: -Math.sin(a) * sp, r: 0.05 + rnd(i * 5 + 2) * 0.07 });
          }
          play('splash');
          play('duck', { at: 0.25, vol: 0.7 });
          play('frog', { at: 0.5, vol: 0.7 });
          pop(T.pops.splash[(r.wet - 1) % T.pops.splash.length] ?? '', true);
          // After a second miss at this ditch the way is shown.
          setNote(r.misses >= 2 ? `${T.why[ev.why]} ${T.help}` : T.why[ev.why]);
          break;
        }
        default:
          break;
      }
    }
    j.events.length = 0;
  };

  /** From a jump that is over: on to the next ditch, the result, or the same ditch again. */
  const proceed = (j: Jump) => {
    const r = run.current;
    play('tap');
    // In the water: the same ditch again, at once.
    if (j.phase === 'wet') return tryDitch(r.k);
    if (r.k + 1 < r.row.length) {
      // On to the next ditch of the row: you walk to its run-up yourself.
      const from = j.at - (r.row[r.k].w + LAND_ROOM + RUN);
      r.misses = 0;
      return tryDitch(r.k + 1, from);
    }
    const res = { course: r.course, jumps: [...r.jumps], wet: r.wet, records: [...r.records] };
    bank(true);
    setLast(res);
    setWon((w) => w.map((x, i) => x || i === res.course));
    if (res.wet === 0) setDry((d) => d.map((x, i) => x || i === res.course));
    play('win');
    setMode('result');
  };

  // ---------- the loop ----------

  useEffect(() => {
    let raf = 0;
    let lastT = performance.now();
    let acc = 0;
    let key = '';
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const el = canvas.current;
      if (!el) return;
      const dt = Math.min(0.1, (now - lastT) / 1000);
      lastT = now;
      const v = view.current;
      const j = jump.current;
      if (!j) return;
      if (debug) (window as unknown as { jump?: unknown }).jump = { j, input: input.current, run: run.current, view: v, reach };
      if (modeRef.current === 'play') {
        acc += dt;
        let n = 0;
        while (acc >= DT && n < 6) {
          acc -= DT;
          n++;
          v.time += DT;
          const inp = { ...input.current };
          input.current.act = false;
          input.current.climb = false;
          const over = j.phase === 'landed' || j.phase === 'wet';
          if (over && inp.act && j.t > (j.phase === 'wet' ? 0.9 : 0.7)) {
            proceed(j);
            break;
          }
          step(j, over ? { act: false, climb: false, hold: false } : inp, DT);
          handle(j);
          animate(j, DT);
        }
      } else {
        v.time += dt;
        animate(j, dt);
      }
      // The buttons follow the jump.
      const now2 = jump.current!;
      let cue = false;
      if (now2.d.help) {
        if (now2.phase === 'run') cue = now2.x >= -now2.d.plank;
        else if (now2.phase === 'swing' && now2.phi >= OVER) {
          const far = reach(now2.d, now2.phi, now2.sTo);
          cue = aim(now2)?.ok === 'bank' && (!far || now2.phi >= far.phi - 0.22);
        }
      }
      const next: Ui = { phase: now2.phase, over: now2.phi >= OVER, grips: now2.grips, of: now2.d.grips, auto: now2.d.auto, cue, k: run.current.k, early: now2.early };
      const nk = `${next.phase}|${next.over}|${next.grips}|${next.of}|${next.auto}|${next.cue}|${next.k}|${next.early}|${now2.t > 0.7}`;
      if (nk !== key) {
        key = nk;
        setUi(next);
      }
      draw(el, now2);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
    // The loop reads everything through refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** What moves by itself in the picture: the pole falling on after you let go, the drops of a splash, your footsteps. */
  const animate = (j: Jump, dt: number) => {
    const v = view.current;
    const d = j.d;
    if (v.free) {
      // The pole falls on until it lies against the far bank.
      const rest = Math.atan2(d.w - d.foot, BED);
      if (v.polePhi < rest) {
        v.polePhi = Math.min(rest, v.polePhi + (0.9 + 2.2 * Math.max(0, v.polePhi)) * dt);
        if (v.polePhi >= rest && !v.thumped) {
          v.thumped = true;
          play('tok', { vol: 0.5 });
        }
      }
    }
    for (const p of v.drops) {
      p.vy -= 9 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    v.drops = v.drops.filter((p) => p.y > -d.drop - 0.05);
    if ((j.phase === 'run' || j.phase === 'walk') && v.time > v.stepAt) {
      footstep(d.firm < 0.4 ? 'water' : 'grass', 0.5);
      v.stepAt = v.time + (j.phase === 'run' ? 0.24 : 0.32) * d.slow;
    }
  };

  // ---------- drawing ----------

  const draw = (el: HTMLCanvasElement, j: Jump) => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const v = view.current;
    const r = run.current;
    const d = j.d;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = wrap.clientWidth, H = wrap.clientHeight;
    if (!W || !H) return;
    if (el.width !== Math.round(W * dpr) || el.height !== Math.round(H * dpr)) {
      el.width = Math.round(W * dpr);
      el.height = Math.round(H * dpr);
    }
    const ctx = el.getContext('2d')!;
    const time = v.time;
    const firm = d.firm;

    // How big everything is: the tallest pole of the course has to fit above the ground (under the words that pop
    // up at the top), and a narrow screen shows a stretch of some seven metres and follows you. A phone on its side
    // has little height: there the ground lies lower and the words get less room, or everything would be tiny.
    const low = H < 500;
    const groundY = Math.round(H * (low ? 0.76 : W > H ? 0.68 : 0.66));
    const tallest = Math.max(...r.row.map((x) => x.pole)) - BED + 0.7;
    const ppm = Math.max(18, Math.min(W / 7.2, (groundY - (low ? Math.max(48, H * 0.14) : 150)) / tallest, 120));
    v.ppm = ppm;
    v.groundY = groundY;
    const X = r.at[r.k] ?? 0;
    const kidX = X + j.x;

    // The camera: the whole of this ditch when it fits, otherwise it follows you, looking a little ahead.
    const wide = W / ppm;
    const from = X - RUN - 1.3, to = X + d.w + LAND_ROOM + 0.4;
    let want = (from + to) / 2;
    if (wide < to - from) want = clamp(kidX + wide * 0.16, from + wide / 2, to - wide / 2);
    if (!v.camReady) {
      v.cam = want;
      v.camReady = true;
    }
    v.cam += (want - v.cam) * 0.08;
    const sx = (x: number) => W / 2 + (x - v.cam) * ppm;
    const sy = (y: number) => groundY - y * ppm;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // The polder far behind: fresh when the island copes, sodden when it does not. It slides along slowly.
    ctx.fillStyle = mix('#8fa0ad', '#a8dcf5', firm);
    ctx.fillRect(0, 0, W, H);
    const bh = groundY * 1.14;
    const bw = bh * (16 / 9);
    const shift = -v.cam * ppm * 0.14;
    for (const [id, alpha] of [['jump-polder', 1], ['jump-polder-nat', (1 - firm) * 0.94]] as const) {
      const im = art(id);
      if (!im || alpha <= 0.01) continue;
      ctx.globalAlpha = alpha;
      const first = Math.floor(-shift / bw);
      for (let n = first; n * bw + shift < W; n++) {
        // Each copy from one whole screen pixel to the next one's (no gap, and no overlap: the sodden picture
        // is see-through, so an overlap would show as a dark line), and without the picture's outermost columns.
        const snap = (v: number) => Math.round(v * dpr) / dpr;
        const x = snap(n * bw + shift);
        const w = snap((n + 1) * bw + shift) - x;
        const cut = 8, sw = im.naturalWidth - cut * 2, sh = im.naturalHeight;
        // Every other copy is mirrored, so the copies run into each other.
        if (n % 2) {
          ctx.save();
          ctx.translate(x + w, 0);
          ctx.scale(-1, 1);
          ctx.drawImage(im, cut, 0, sw, sh, 0, 0, w, bh);
          ctx.restore();
        } else ctx.drawImage(im, cut, 0, sw, sh, x, 0, w, bh);
      }
      ctx.globalAlpha = 1;
    }

    const img = (id: string, x: number, y: number, h: number, flip = false, rot = 0) => {
      const im = art(id);
      if (!im) return;
      const w = (h * im.naturalWidth) / im.naturalHeight;
      ctx.save();
      ctx.translate(x, y);
      if (rot) ctx.rotate(rot);
      if (flip) ctx.scale(-1, 1);
      ctx.drawImage(im, -w / 2, -h, w, h);
      ctx.restore();
    };
    const person = (lk: Look, x: number, y: number, facing: 'side' | 'down', phase: number, moving: boolean, rot = 0) => {
      ctx.save();
      ctx.translate(x, y);
      if (rot) ctx.rotate(rot);
      const k = (KID * ppm) / 80;
      ctx.scale(k, k);
      drawPerson(ctx, 0, 0, lk, { facing, flip: false, phase, moving, time });
      ctx.restore();
    };

    // On the meadow behind the banks: a pollard willow and reeds by every ditch, the sheep, the stork, and
    // Jet, Sami and opa Koos, who come to watch. They hop when you land, and look up when you splash.
    const back = groundY - Math.max(4, ppm * 0.14);
    const cheer = time - v.cheerAt;
    const hop = (i: number) => (cheer < 1.5 ? Math.abs(Math.sin((cheer + i * 0.11) * 9)) * ppm * 0.22 * (1 - cheer / 1.5) : 0);
    const startle = time - v.splashAt < 0.5 ? Math.sin((time - v.splashAt) * 40) * 0.05 : 0;
    r.row.forEach((dk, k) => {
      const x0 = r.at[k];
      if (sx(x0 - RUN - 4) > W || sx(x0 + dk.w + LAND_ROOM + 3) < 0) return;
      img('knotwilg', sx(x0 - 2.1), back, ppm * 2.3);
      img('riet', sx(x0 - 0.5), back, ppm * 1.0);
      img('riet', sx(x0 + dk.w + 0.45), back, ppm * 1.05, true);
      img('ooievaar', sx(x0 - RUN - 1.15), back - hop(7), ppm * 1.15, false, startle);
      const here = k === r.k;
      img('schaap', sx(x0 + dk.w + 2.75), back - (here ? hop(1) : 0), ppm * 0.8, true, here ? startle : 0);
      img('schaap', sx(x0 - 3.4), back - (here ? hop(4) : 0), ppm * 0.72, false, here ? -startle : 0);
      if (!here) return;
      spec.crowd.forEach((lk, i) => person(lk, sx(x0 + dk.w + 0.95 + i * 0.62), back - hop(i * 2), 'down', 0, false, startle));
    });

    // The land, cut through: earth, with the ditches cut out of it.
    const earth = ctx.createLinearGradient(0, groundY, 0, H);
    earth.addColorStop(0, mix('#7b6248', '#96704a', firm));
    earth.addColorStop(1, mix('#5d4a38', '#74553a', firm));
    ctx.fillStyle = earth;
    ctx.fillRect(0, groundY, W, H - groundY);
    // A few stones in it.
    ctx.fillStyle = 'rgba(255,255,255,.14)';
    const cell = 3;
    for (let c = Math.floor((v.cam - wide / 2) / cell) - 1; c * cell < v.cam + wide / 2 + cell; c++) {
      for (let m = 0; m < 3; m++) {
        const px = sx(c * cell + rnd(c * 3 + m) * cell);
        const py = groundY + (0.5 + rnd(c * 5 + m + 9) * 3.2) * ppm;
        ctx.beginPath();
        ctx.ellipse(px, py, ppm * (0.08 + rnd(c + m) * 0.1), ppm * 0.06, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    const slope = 0.22;
    const trough = (x0: number, w: number) => {
      ctx.beginPath();
      ctx.moveTo(sx(x0), sy(0));
      ctx.lineTo(sx(x0 + slope), sy(-BED));
      ctx.lineTo(sx(x0 + w - slope), sy(-BED));
      ctx.lineTo(sx(x0 + w), sy(0));
      ctx.closePath();
    };
    r.row.forEach((dk, k) => {
      trough(r.at[k], dk.w);
      ctx.fillStyle = mix('#4f4033', '#5c4630', firm);
      ctx.fill();
    });

    // The pole, from its foot plate to its cap: the picture's shaft is stretched to the pole's length.
    const pose = polePose(j);
    const drawPole = () => {
      const fx = sx(X + pose.fx), fy = sy(pose.fy);
      const len = Math.hypot(pose.tx - pose.fx, pose.ty - pose.fy) * ppm;
      const ang = Math.atan2(pose.tx - pose.fx, pose.ty - pose.fy);
      const im = art('jump-stok');
      ctx.save();
      ctx.translate(fx, fy);
      ctx.rotate(ang);
      if (im) {
        const k = (POLE_THICK * ppm) / STOK.shaft;
        const w = STOK.w * k;
        const top = STOK.top * k, foot = STOK.foot * k;
        const mid = Math.max(1, len - top - foot);
        ctx.drawImage(im, 0, STOK.h - STOK.foot, STOK.w, STOK.foot, -w / 2, -foot, w, foot);
        ctx.drawImage(im, 0, STOK.top, STOK.w, STOK.h - STOK.top - STOK.foot, -w / 2, -foot - mid, w, mid + 0.5);
        ctx.drawImage(im, 0, 0, STOK.w, STOK.top, -w / 2, -len, w, top + 0.5);
      } else {
        for (const [width, colour] of [[POLE_THICK * ppm + 4, INK], [POLE_THICK * ppm, '#f1c46f']] as const) {
          ctx.lineWidth = width;
          ctx.strokeStyle = colour;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(0, -len);
          ctx.stroke();
        }
      }
      ctx.restore();
    };
    const kidTall = KID * ppm;
    /** You as a picture (from the side or the front), your feet at (x, y), turned about your feet. */
    const kidPic = (facing: 'side' | 'front', x: number, y: number, rot = 0, off = 0, squash = 1) => {
      const im = pic(playerKid(look, facing));
      if (!im || im.naturalWidth < 4) return;
      const k = kidTall / (im.naturalHeight / 1.2);
      const dw = im.naturalWidth * k, dh = im.naturalHeight * k;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.scale(1, squash);
      ctx.drawImage(im, -dw / 2 + off, -dh + 6 * k, dw, dh);
      ctx.restore();
    };
    const wet = j.phase === 'wet';
    const hanging = j.phase === 'swing';
    // Hanging on the pole you are in front of it; carrying it, it is in front of you.
    if (hanging || wet || v.free || !v.planted && (j.phase === 'fall')) drawPole();

    // In the water: you stand on the bed of the ditch, up to your middle in it, with duckweed on your head.
    if (wet) {
      const since = j.t;
      const up = smooth(clamp((since - 0.25) / 0.5));
      const bob = Math.sin(time * 3) * 0.03;
      const fx = sx(X + j.x), fy = sy(-BED + 0.06 - (1 - up) * 0.75 + bob);
      // You go under for a moment and come up again: nothing of you shows below the bed of the ditch.
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, W, sy(-BED));
      ctx.clip();
      kidPic('front', fx, fy, Math.sin(time * 2.2) * 0.04);
      // Duckweed and a lily leaf on your head.
      const hy = fy - kidTall * 0.98;
      ctx.fillStyle = '#5fb84a';
      ctx.strokeStyle = INK;
      ctx.lineWidth = Math.max(1.5, ppm * 0.035);
      ctx.beginPath();
      ctx.ellipse(fx, hy, kidTall * 0.24, kidTall * 0.085, -0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#8ad66a';
      ctx.beginPath();
      ctx.ellipse(fx - kidTall * 0.06, hy - kidTall * 0.02, kidTall * 0.1, kidTall * 0.035, -0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // The water in the ditches: high and grey-brown on a sick island, lower and clear on a healthy one.
    r.row.forEach((dk, k) => {
      const x0 = r.at[k];
      if (sx(x0) > W || sx(x0 + dk.w) < 0) return;
      ctx.save();
      trough(x0, dk.w);
      ctx.clip();
      const top = sy(-dk.drop);
      ctx.fillStyle = mix('#6f93a8', '#58c4f0', firm);
      ctx.globalAlpha = 0.86;
      ctx.beginPath();
      ctx.moveTo(sx(x0) - 2, sy(-BED) + 2);
      ctx.lineTo(sx(x0) - 2, top);
      const n = Math.ceil((dk.w * ppm) / 10);
      for (let i = 0; i <= n; i++) {
        const px = sx(x0) + (i / n) * dk.w * ppm;
        ctx.lineTo(px, top + Math.sin(time * 2.4 + i * 0.9 + k) * ppm * 0.022);
      }
      ctx.lineTo(sx(x0 + dk.w) + 2, sy(-BED) + 2);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
      // The light on its surface.
      ctx.strokeStyle = 'rgba(255,255,255,.75)';
      ctx.lineWidth = Math.max(2, ppm * 0.05);
      ctx.beginPath();
      for (let i = 0; i <= n; i++) {
        const px = sx(x0) + (i / n) * dk.w * ppm;
        const py = top + Math.sin(time * 2.4 + i * 0.9 + k) * ppm * 0.022;
        if (i) ctx.lineTo(px, py);
        else ctx.moveTo(px, py);
      }
      ctx.stroke();
      ctx.restore();

      // A frog on a lily leaf and a duck. A splash sends the frog leaping and the duck flapping.
      const here = k === r.k;
      const lvl = sy(-dk.drop);
      const fa = here ? time - v.frogAt : 9;
      const leap = fa < 1.1 ? Math.sin((fa / 1.1) * Math.PI) : 0;
      const padX = sx(x0 + dk.w * 0.58);
      ctx.fillStyle = '#4fae4a';
      ctx.strokeStyle = INK;
      ctx.lineWidth = Math.max(1.5, ppm * 0.03);
      ctx.beginPath();
      ctx.ellipse(padX, lvl, ppm * 0.3, ppm * 0.06, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      img('g-frog', padX, lvl + ppm * 0.02 - leap * ppm * 1.1, ppm * 0.42, false, leap * 0.5);
      const da = here ? time - v.duckAt : 9;
      const flap = da < 1.2 ? Math.sin((da / 1.2) * Math.PI) : 0;
      const duckX = sx(x0 + dk.w * 0.84 + Math.sin(time * 0.5 + k) * 0.06);
      ctx.save();
      ctx.beginPath();
      ctx.rect(duckX - ppm, 0, ppm * 2, lvl + ppm * 0.03 - flap * ppm * 0.5);
      ctx.clip();
      img('g-duck', duckX, lvl + ppm * 0.2 + Math.sin(time * 2 + k) * ppm * 0.015 - flap * ppm * 0.5, ppm * 0.7, false, Math.sin(da * 30) * 0.1 * flap);
      ctx.restore();
    });

    // The top of the banks: firm grass, or bare mud while the island cannot cope. Mud lies thick along the far
    // edge of every ditch: land on it and you slide back in.
    const turf = Math.max(5, ppm * 0.17);
    const bankTop = (a: number, b: number) => {
      const x0 = Math.max(-20, sx(a)), x1 = Math.min(W + 20, sx(b));
      if (x1 <= x0) return;
      ctx.fillStyle = mix('#8a6d4a', '#67c048', firm);
      ctx.strokeStyle = INK;
      ctx.lineWidth = Math.max(2, ppm * 0.045);
      ctx.beginPath();
      ctx.roundRect(x0, groundY - turf * 0.42, x1 - x0, turf, turf * 0.45);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = mix('#a08660', '#8fdc66', firm);
      ctx.beginPath();
      ctx.roundRect(x0 + 3, groundY - turf * 0.3, x1 - x0 - 6, turf * 0.3, turf * 0.15);
      ctx.fill();
    };
    let left = v.cam - wide / 2 - 2;
    r.row.forEach((dk, k) => {
      bankTop(left, r.at[k]);
      left = r.at[k] + dk.w;
    });
    bankTop(left, v.cam + wide / 2 + 2);
    r.row.forEach((dk, k) => {
      const x0 = r.at[k];
      if (sx(x0 - RUN - 2) > W || sx(x0 + dk.w + LAND_ROOM + 1) < 0) return;
      // Tufts of grass (more of them the firmer the bank), and puddles in the mud.
      for (let i = 0; i < 26; i++) {
        const gx = x0 - RUN - 1.5 + rnd(i * 13 + k * 7) * (RUN + dk.w + LAND_ROOM + 3);
        if (gx > x0 - dk.plank - 0.1 && gx < x0 + dk.w + dk.mud + 0.1) continue;
        const px = sx(gx);
        if (rnd(i * 3 + k) < firm) {
          ctx.strokeStyle = mix('#6f8a4a', '#3f9a36', firm);
          ctx.lineWidth = Math.max(1.5, ppm * 0.035);
          ctx.beginPath();
          for (const a of [-0.5, 0, 0.5]) {
            ctx.moveTo(px, groundY - turf * 0.3);
            ctx.lineTo(px + a * ppm * 0.12, groundY - turf * 0.3 - ppm * (0.1 + rnd(i) * 0.08));
          }
          ctx.stroke();
        } else if (i % 3 === 0) {
          ctx.fillStyle = 'rgba(120,170,200,.8)';
          ctx.beginPath();
          ctx.ellipse(px, groundY - turf * 0.22, ppm * (0.16 + rnd(i) * 0.14), turf * 0.14, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // The slippery mud along the far edge.
      if (dk.mud > 0.02) {
        const m0 = sx(x0 + dk.w) - 2, m1 = sx(x0 + dk.w + dk.mud);
        ctx.fillStyle = '#6b4f33';
        ctx.strokeStyle = INK;
        ctx.lineWidth = Math.max(2, ppm * 0.045);
        ctx.beginPath();
        ctx.roundRect(m0, groundY - turf * 0.5, m1 - m0, turf * 1.1, turf * 0.4);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,.55)';
        ctx.lineWidth = Math.max(1.5, ppm * 0.03);
        ctx.beginPath();
        ctx.moveTo(m0 + (m1 - m0) * 0.2, groundY - turf * 0.26);
        ctx.lineTo(m0 + (m1 - m0) * 0.7, groundY - turf * 0.26);
        ctx.stroke();
      }
      // The take-off board, its edge at the ditch painted white. It lights up while you are on it and the way is shown.
      const here = k === r.k;
      const on = here && j.phase === 'run' && j.x >= -j.d.plank;
      const pl = here ? j.d.plank : dk.plank;
      const b0 = sx(x0 - pl), b1 = sx(x0) + 1;
      const thick = Math.max(5, ppm * 0.11);
      if (on && j.d.help) {
        ctx.fillStyle = `rgba(63,191,99,${0.35 + 0.25 * Math.sin(time * 16)})`;
        ctx.beginPath();
        ctx.roundRect(b0 - 6, groundY - turf * 0.42 - thick - 6, b1 - b0 + 12, thick + 12, 6);
        ctx.fill();
      }
      ctx.fillStyle = on ? '#f0c27a' : '#c6935c';
      ctx.strokeStyle = INK;
      ctx.lineWidth = Math.max(2, ppm * 0.045);
      ctx.beginPath();
      ctx.roundRect(b0, groundY - turf * 0.42 - thick, b1 - b0, thick, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(b1 - Math.max(5, ppm * 0.14), groundY - turf * 0.42 - thick + 1.5, Math.max(4, ppm * 0.12), thick - 3);
      // A tape along the far bank: a mark at every metre from the take-off edge.
      const font = Math.round(clamp(ppm * 0.26, 10, 20));
      ctx.font = `700 ${font}px ui-rounded, system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      for (let m = Math.ceil(dk.w + 0.01); m <= dk.w + LAND_ROOM - 0.3; m++) {
        const px = sx(x0 + m);
        ctx.fillStyle = 'rgba(255,255,255,.9)';
        ctx.fillRect(px - 1.5, groundY + turf * 0.58, 3, turf * 0.5);
        ctx.fillText(String(m), px, groundY + turf * 1.25);
      }
      // The furthest jump over this ditch so far: a blue-and-white pennant.
      const rec = bestRef.current[ditchNo(r.course, k)];
      if (rec > dk.w) flag(sx(x0 + rec), groundY - turf * 0.4, '#3f7fd0', '');
    });

    function flag(x: number, y: number, colour: string, text: string) {
      const h = Math.max(26, ppm * 0.75);
      ctx.strokeStyle = INK;
      ctx.lineWidth = Math.max(3, ppm * 0.07);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y - h);
      ctx.stroke();
      ctx.strokeStyle = '#f4e3bd';
      ctx.lineWidth = Math.max(1.5, ppm * 0.03);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y - h);
      ctx.stroke();
      ctx.fillStyle = colour;
      ctx.strokeStyle = INK;
      ctx.lineWidth = Math.max(2, ppm * 0.04);
      ctx.beginPath();
      ctx.moveTo(x, y - h);
      ctx.lineTo(x + h * 0.6, y - h * 0.8 + Math.sin(time * 5 + x) * 1.5);
      ctx.lineTo(x, y - h * 0.58);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (!text) return;
      const size = Math.round(clamp(ppm * 0.34, 14, 26));
      ctx.font = `700 ${size}px ui-rounded, system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#ffffff';
      ctx.strokeText(text, x, y - h - 5);
      ctx.fillStyle = INK;
      ctx.fillText(text, x, y - h - 5);
    }
    // Where you landed, with how far that was.
    for (const f of v.flags) flag(sx(f.x), groundY - turf * 0.4, '#ff8a3d', fmt(txRef.current.flag, { m: num(f.m) }));

    // Where you would come down if you let go now: a cross, green on the grass.
    const mark = aim(j);
    if (mark) {
      const mx = sx(X + mark.x), my = mark.ok === 'water' ? sy(-d.drop) : groundY - turf * 0.4;
      const s = Math.max(9, ppm * 0.2) * (1 + 0.12 * Math.sin(time * 12));
      for (const [width, colour] of [[s * 0.75, '#ffffff'], [s * 0.4, mark.ok === 'bank' ? '#2fae54' : mark.ok === 'mud' ? '#b0703a' : '#e2473a']] as const) {
        ctx.strokeStyle = colour;
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.moveTo(mx - s, my - s);
        ctx.lineTo(mx + s, my + s);
        ctx.moveTo(mx + s, my - s);
        ctx.lineTo(mx - s, my + s);
        ctx.stroke();
      }
    }

    // You.
    const fist = (x: number, y: number) => {
      ctx.fillStyle = look.skin;
      ctx.strokeStyle = INK;
      ctx.lineWidth = Math.max(1.5, ppm * 0.03);
      ctx.beginPath();
      ctx.arc(x, y, Math.max(3, ppm * 0.075), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    };
    const gy = groundY - turf * 0.42;
    switch (j.phase) {
      case 'walk':
      case 'ready':
      case 'run': {
        const moving = j.phase !== 'ready';
        if (j.early) {
          // The pole stuck in the grass behind you; you stumble on without it.
          drawPole();
          person(look, sx(kidX), gy, 'side', j.x * 7, moving, j.stumble > 0 ? 0.3 : 0);
          break;
        }
        person(look, sx(kidX), gy, 'side', j.x * 7, moving, j.stumble > 0 ? 0.3 : 0);
        drawPole();
        const hx = sx(X + pose.hx), hy = sy(pose.hy);
        fist(hx, hy);
        break;
      }
      case 'swing': {
        const f = hangFeet(j);
        const k = smooth(j.blend);
        // Clinging to the pole, a little to its near side, wriggling up it with every grip.
        const wriggle = Math.sin(j.s * 20) * 0.05;
        kidPic('side', sx(X + f.x), sy(f.y) - turf * 0.42 * (1 - k), j.phi * k + wriggle, -POLE_THICK * ppm * 1.1 * k);
        const h = hands(j);
        if (k > 0.6) {
          fist(sx(X + h.x), sy(h.y));
          fist(sx(X + h.x - 0.2 * Math.sin(j.phi)), sy(h.y - 0.2 * Math.cos(j.phi)));
        }
        break;
      }
      case 'fly':
      case 'fall': {
        // Flying: leaning into it at first, then feet first.
        const rot = j.phase === 'fall' ? 0.5 + j.t * 2 : Math.max(-0.25, j.phi * 0.8 - j.t * 1.8);
        kidPic('side', sx(kidX), sy(j.y), rot);
        break;
      }
      case 'slide':
        kidPic('side', sx(kidX), sy(j.y), -0.55 - j.t * 0.6);
        break;
      case 'landed': {
        if (j.flop && j.t < 0.9) {
          // The pole thumped down with you: flat on your belly, then up again.
          const up = smooth(clamp((j.t - 0.35) / 0.55));
          kidPic('side', sx(kidX), gy, 1.45 * (1 - up));
        } else {
          const since = j.t - (j.flop ? 0.9 : 0);
          const squash = since < 0.18 ? 0.86 + (since / 0.18) * 0.14 : 1;
          const jumpUp = since > 0.18 && since < 1.6 ? Math.abs(Math.sin((since - 0.18) * 7)) * ppm * 0.3 * (1 - (since - 0.18) / 1.42) : 0;
          kidPic('front', sx(kidX), gy - jumpUp, 0, 0, squash);
        }
        break;
      }
      default:
        break;
    }
    if (!hanging && !wet && !v.free && v.planted) drawPole();

    // The splash: drops flying up, and rings on the water.
    const sa = time - v.splashAt;
    if (sa < 1.4) {
      const lvl = sy(-d.drop);
      ctx.strokeStyle = `rgba(255,255,255,${0.9 * (1 - sa / 1.4)})`;
      ctx.lineWidth = Math.max(2, ppm * 0.05);
      for (const q of [sa / 1.4, Math.max(0, sa - 0.25) / 1.4]) {
        ctx.beginPath();
        ctx.ellipse(sx(v.splashX), lvl, ppm * (0.2 + q * 1.1), ppm * (0.04 + q * 0.12), 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.fillStyle = mix('#8fb2c4', '#8fdcff', firm);
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(1.5, ppm * 0.03);
    for (const p of v.drops) {
      ctx.beginPath();
      ctx.arc(sx(p.x), sy(p.y), Math.max(2.5, p.r * ppm), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  };

  /**
   * Where the pole is, in metres from the near edge of the ditch at hand: its foot (fx, fy), its top (tx, ty) and
   * where your hand holds it (hx, hy). Running you carry it like a lance, its foot plate forward; planted, it
   * swings from that into the ditch; after you let go it falls on by itself.
   */
  const polePose = (j: Jump) => {
    const v = view.current;
    const d = j.d;
    const carry = (x: number, drop = 0) => {
      const a = 0.12;
      const hx = x + 0.28, hy = 0.46 * (1 - drop) + 0.06;
      const ux = Math.cos(a), uy = Math.sin(a) * (1 - drop);
      const fx = hx + ux * 1.7, fy = hy + uy * 1.7;
      return { fx, fy, tx: fx - ux * d.pole, ty: Math.max(0.06, fy - uy * d.pole), hx, hy };
    };
    // Planted before the board: it stays behind, stuck in the grass, leaning back.
    if (j.early && !v.planted) {
      const lean = 0.42, sink = 0.3;
      const fx = j.stuckAt, fy = -sink;
      return { fx, fy, tx: fx - Math.sin(lean) * d.pole, ty: fy + Math.cos(lean) * d.pole, hx: 0, hy: 0 };
    }
    if (j.phase === 'walk' || j.phase === 'ready' || j.phase === 'run') return carry(j.x);
    if (!v.planted) return carry(0.1, clamp(j.t / 0.3));
    const line = v.free
      ? { foot: { x: d.foot, y: -BED }, top: { x: d.foot + d.pole * Math.sin(v.polePhi), y: -BED + d.pole * Math.cos(v.polePhi) } }
      : poleLine(j);
    if (j.phase !== 'swing' || j.blend >= 1) return { fx: line.foot.x, fy: line.foot.y, tx: line.top.x, ty: line.top.y, hx: 0, hy: 0 };
    const c = carry(j.px);
    const k = smooth(j.blend);
    const mixp = (a: number, b: number) => a + (b - a) * k;
    return { fx: mixp(c.fx, line.foot.x), fy: mixp(c.fy, line.foot.y), tx: mixp(c.tx, line.top.x), ty: mixp(c.ty, line.top.y), hx: 0, hy: 0 };
  };

  // ---------- input ----------

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (modeRef.current !== 'play') return;
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (key === ' ' || key === 'Enter') {
        if (!e.repeat) input.current.act = true;
        e.preventDefault();
      } else if (key === 'ArrowUp' || key === 'ArrowRight' || key === 'w' || key === 'd' || key === 'k') {
        if (!e.repeat) input.current.climb = true;
        input.current.hold = true;
        e.preventDefault();
      }
    };
    const up = (e: KeyboardEvent) => {
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (key === 'ArrowUp' || key === 'ArrowRight' || key === 'w' || key === 'd' || key === 'k') input.current.hold = false;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  const pressAct = (e: ReactPointerEvent) => {
    e.stopPropagation();
    input.current.act = true;
  };
  const pressClimb = (e: ReactPointerEvent) => {
    e.stopPropagation();
    input.current.climb = true;
    input.current.hold = true;
  };
  const liftClimb = () => {
    input.current.hold = false;
  };
  /** A tap on the picture: a step while you run, a grip while you hang on the pole. The pole and letting go only with their button; after a jump, on to the next. */
  const pressScene = (e: ReactPointerEvent) => {
    if (mode !== 'play') return;
    const ph = jump.current?.phase;
    if (ph === 'ready' || ph === 'run' || ph === 'swing') pressClimb(e);
    else input.current.act = true;
  };

  // ---------- screen ----------

  const row = ROW[cur];
  const hereBest = best[ditchNo(cur, Math.min(ui.k, row - 1))] ?? 0;
  const settled = ui.phase === 'landed' || ui.phase === 'wet';
  const actLabel =
    ui.phase === 'wet' ? tx.buttons.again
    : ui.phase === 'landed' ? tx.buttons.next
    : ui.phase === 'run' || ui.phase === 'ready' || ui.phase === 'walk' ? tx.buttons.plant
    : ui.phase === 'swing' ? (ui.over ? tx.buttons.let : tx.buttons.wait)
    : ui.phase === 'fly' || ui.phase === 'slide' || ui.phase === 'fall' ? tx.buttons.let
    : tx.buttons.plant;
  const actOff = ui.phase === 'walk' || ui.phase === 'ready' || ui.early || ui.phase === 'fly' || ui.phase === 'fall' || ui.phase === 'slide' || (ui.phase === 'swing' && !ui.over);
  // The left button: run while you run up, climb while you hang on the pole.
  const running = ui.phase === 'ready' || ui.phase === 'run' || ui.phase === 'walk';
  const climbOn = running ? ui.phase !== 'walk' && !ui.early : ui.phase === 'swing' && !ui.auto && ui.grips < ui.of;
  const leftLabel = running ? tx.buttons.run : tx.buttons.climb;
  const isOpen = (n: number) => !!debug || n === 0 || won[n - 1];
  const allWon = won.every(Boolean);
  const isle = coping < 0.34 ? tx.isle.sick : coping < 0.75 ? tx.isle.mid : tx.isle.well;
  const autoHere = ditchOf(cur, 0, { coping, grade: age, misses: 0 }).auto;
  const keys = typeof window !== 'undefined' && window.matchMedia?.('(hover: hover) and (pointer: fine)').matches;

  return (
    <div className={`wjump wjump--${mode}`} ref={wrapRef}>
      <canvas ref={canvas} className="wjump__scene" onPointerDown={pressScene} onPointerUp={liftClimb} onPointerCancel={liftClimb} onPointerLeave={liftClimb} />

      {mode === 'play' && (
        <>
          <div className="wjump__top">
            <b>{tx.courses[cur]}</b>
            {row > 1 && <span>{fmt(tx.ditch, { n: ui.k + 1, of: row })}</span>}
            {hereBest > 0 && <span className="wjump__best">{fmt(tx.best, { m: num(hereBest) })}</span>}
          </div>
          <div className="wjump__pops">
            {pops.map((p) => (
              <span key={p.id} className={p.bad ? 'wjump__pop is-bad' : 'wjump__pop'}>
                {p.text}
              </span>
            ))}
            {note && ui.phase !== 'run' && ui.phase !== 'swing' && ui.phase !== 'fly' && (
              <p className="wjump__note" key={note}>
                {note}
              </p>
            )}
          </div>
          <div className="wjump__pad">
            <button
              className={['wjump__btn wjump__btn--climb', climbOn && 'is-on', ui.phase === 'ready' && 'is-go'].filter(Boolean).join(' ')}
              onPointerDown={pressClimb}
              onPointerUp={liftClimb}
              onPointerCancel={liftClimb}
              onPointerLeave={liftClimb}
              disabled={!climbOn}
              aria-label={leftLabel}
            >
              <span key={leftLabel}>{leftLabel}</span>
              {!running && (
                <i className="wjump__grips" aria-hidden>
                  {Array.from({ length: ui.of }, (_, i) => (
                    <b key={i} className={ui.phase === 'swing' && i < ui.grips ? 'is-done' : ''} />
                  ))}
                </i>
              )}
            </button>
            <button
              className={['wjump__btn wjump__btn--act', `is-${ui.phase}`, !actOff && 'is-on', ui.cue && 'is-now', settled && 'is-next'].filter(Boolean).join(' ')}
              onPointerDown={pressAct}
              disabled={actOff}
            >
              <span key={actLabel}>{ui.cue ? tx.pops.now : actLabel}</span>
            </button>
          </div>
        </>
      )}

      <button className="icon-btn wjump__close" onClick={leave} aria-label={tx.back}>
        ✕
      </button>

      {mode === 'story' && (
        <div className="wjump__panel">
          <h2>{tx.title}</h2>
          <div className="wjump__story">
            <Art id="jump-paal" className="wjump__rack" />
            <div>
              {tx.story.map((line) => (
                <p key={line}>{line}</p>
              ))}
            </div>
          </div>
          <button
            className="btn btn--big btn--green btn--pulse"
            onClick={() => {
              play('tap');
              setMode('pick');
            }}
          >
            {tx.toCourses}
          </button>
        </div>
      )}

      {mode === 'pick' && (
        <div className="wjump__panel">
          <h2>{tx.title}</h2>
          <p className={coping < 0.34 ? 'wjump__isle is-sick' : 'wjump__isle'}>{isle}</p>
          <div className="wjump__courses">
            {tx.courses.map((name, n) => {
              const open = isOpen(n);
              const far = Math.max(...Array.from({ length: ROW[n] }, (_, k) => best[ditchNo(n, k)] ?? 0));
              return (
                <button
                  key={name}
                  className={['wjump__course', n === cur && open && 'is-on', !open && 'is-locked'].filter(Boolean).join(' ')}
                  onClick={() => {
                    if (!open) {
                      play('hmm');
                      return setLocked(true);
                    }
                    play('tap');
                    setLocked(false);
                    setup(n);
                  }}
                >
                  <CourseThumb n={n} coping={coping} />
                  <span>{name}</span>
                  <small>{far > 0 ? fmt(tx.best, { m: num(far) }) : ROW[n] === 1 ? tx.row.one : fmt(tx.row.many, { n: ROW[n] })}</small>
                  {!open && <Art id="lock" className="wjump__lock" />}
                  {open && dry[n] && <Art id="jump-klomp" className="wjump__won" />}
                  {open && won[n] && !dry[n] && <i className="wjump__tick" aria-hidden />}
                </button>
              );
            })}
          </div>
          {locked && <p className="wjump__isle is-sick">{tx.locked}</p>}
          <ul className="wjump__how">
            <li>{tx.how.run}</li>
            <li>{autoHere ? tx.how.auto : tx.how.climb}</li>
            <li>{tx.how.let}</li>
            {keys && <li className="wjump__keys">{tx.keys}</li>}
          </ul>
          <button className="btn btn--big btn--green btn--pulse" onClick={() => start(cur)}>
            {tx.start}
          </button>
        </div>
      )}

      {mode === 'result' && last && (
        <div className="wjump__panel wjump__panel--result">
          <h2>{tx.result.win}</h2>
          <div className="wjump__prize">
            <img className="art wjump__me" src={playerKid(look, 'front')} alt="" draggable={false} />
            {last.wet === 0 && <Art id="jump-klomp" className="wjump__clog" />}
          </div>
          <p className="wjump__line">{last.wet === 0 ? tx.result.dry : last.wet === 1 ? tx.result.wet.one : fmt(tx.result.wet.many, { n: last.wet })}</p>
          <ul className="wjump__jumps">
            {last.jumps.map((m, k) => (
              <li key={k}>
                {fmt(tx.result.line, { n: k + 1, m: num(m) })}
                {last.records[k] && <b>{tx.result.record}</b>}
              </li>
            ))}
          </ul>
          {allWon ? <p className="wjump__line">{tx.result.all}</p> : coping < 0.5 && <p className="wjump__isle">{tx.result.tip}</p>}
          <div className="btn-row">
            <button className="btn btn--big" onClick={() => start(last.course)}>
              {tx.result.again}
            </button>
            {last.course + 1 < COURSES ? (
              <button
                className="btn btn--big btn--green btn--pulse"
                onClick={() => {
                  play('tap');
                  setup(last.course + 1);
                  setMode('pick');
                }}
              >
                {tx.result.next}
              </button>
            ) : (
              <button className="btn btn--big btn--green" onClick={leave}>
                {tx.result.done}
              </button>
            )}
          </div>
        </div>
      )}

      {debug && mode === 'play' && (
        <div className="wjump__debug">
          <button className="btn btn--ghost" onClick={() => debugJump(jump.current, true)}>
            Debug: over
          </button>
          <button className="btn btn--ghost" onClick={() => debugJump(jump.current, false)}>
            Debug: plons
          </button>
        </div>
      )}
    </div>
  );
}

/** Debug: puts you on the pole, high up and almost over (or low, so you drop into the ditch). The letting go is still yours. */
function debugJump(j: Jump | null, over: boolean) {
  if (!j || j.phase === 'landed' || j.phase === 'wet') return;
  const d = j.d;
  j.phase = 'swing';
  j.t = 0;
  j.blend = 1;
  j.px = 0;
  j.phi = over ? 0.55 : 0.2;
  j.grips = over ? d.grips : 0;
  j.s = j.sTo = over ? d.pole - 0.15 : BODY + 1;
  j.events.push({ e: 'plant', q: 1 });
}
