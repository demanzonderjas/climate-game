import { useEffect, useRef, useState } from 'react';
import { artUrl } from '../../components/Art';
import { useT } from '../../i18n';
import { isles as NL } from '../../i18n/nl-isles';
import { play } from '../../lib/sound';
import { clamp, DuneCanvas, fit, INK, rnd, soft, stand, useArt, type Painter } from './DuneCanvas';
import type { ScreenProps } from './kit';

// The fan test of the dunes: predict, then test, three times. Each time two heaps of sand lie in front of a fan.
// You tap the heap you think it is, switch the fan on yourself, and watch what the wind does:
//   1. bare sand blows away, sand with marram grass stays (and then you look under the sand: the roots);
//   2. behind a sand fence the sand drops and a new little dune grows, without one it is gone;
//   3. where the grass was trampled flat the wind blows a hole.
// These are the three things to do in the dunes afterwards. A wrong guess costs nothing: you see what happens.
// Nothing moves on by a timer: only the wind blows by itself, for a few seconds, once you switch it on.

type Kind = 'bare' | 'grass' | 'fence' | 'trodden';
type Name = 'bare' | 'grass' | 'fence' | 'open' | 'whole' | 'trodden';
const ROUNDS: { heaps: [Kind, Kind]; names: [Name, Name]; answer: 0 | 1 }[] = [
  { heaps: ['grass', 'bare'], names: ['grass', 'bare'], answer: 1 },
  { heaps: ['fence', 'bare'], names: ['fence', 'open'], answer: 0 },
  { heaps: ['grass', 'trodden'], names: ['whole', 'trodden'], answer: 1 },
];
/** How long the fan blows, and how long the roots take to show (seconds). */
const BLOW = 4.2;
const DIG = 1.6;

/** The drawing of one heap on its table: 600 wide, 236 tall, the table top at `BASE`. */
const VW = 600;
const VH = 236;
const BASE = 196;
const CX = 310;
const HALF = 104;
const TOP = 84;
const SAND = '#f3d98e';
const SAND_LIGHT = '#fbeec4';
const SAND_DARK = '#d6b25e';

type Heap = { kind: Kind; on: boolean; q: number; roots: number };

/** A heap of sand as a path: a smooth mound, or (with `notch`) one with a dip in the middle, as deep as that part of its height. */
function mound(ctx: CanvasRenderingContext2D, cx: number, half: number, height: number, notch = 0) {
  ctx.beginPath();
  ctx.moveTo(cx - half, BASE);
  if (notch <= 0) ctx.bezierCurveTo(cx - half * 0.55, BASE - height * 1.3, cx + half * 0.55, BASE - height * 1.3, cx + half, BASE);
  else {
    const dip = BASE - height * (1 - notch);
    ctx.quadraticCurveTo(cx - half * 0.82, BASE - height * 1.04, cx - half * 0.46, BASE - height);
    ctx.quadraticCurveTo(cx - half * 0.16, BASE - height * 0.97, cx, dip);
    ctx.quadraticCurveTo(cx + half * 0.16, BASE - height * 0.97, cx + half * 0.46, BASE - height);
    ctx.quadraticCurveTo(cx + half * 0.82, BASE - height * 1.04, cx + half, BASE);
  }
  ctx.closePath();
}

function sandHeap(ctx: CanvasRenderingContext2D, cx: number, half: number, height: number, notch = 0, colour = SAND) {
  if (height < 2) return;
  mound(ctx, cx, half, height, notch);
  ctx.fillStyle = colour;
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = INK;
  ctx.stroke();
  // A lighter side where the light falls, and a few grains.
  ctx.save();
  mound(ctx, cx, half, height, notch);
  ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,.28)';
  ctx.beginPath();
  ctx.ellipse(cx - half * 0.3, BASE - height * 0.62, half * 0.42, height * 0.3, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = SAND_DARK;
  for (let k = 0; k < 9; k++) {
    ctx.beginPath();
    ctx.arc(cx + (rnd(k + 3) - 0.5) * half * 1.5, BASE - 6 - rnd(k + 20) * height * 0.6, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function paintHeap(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, heap: Heap, art: Record<string, HTMLImageElement>) {
  const { kind, on, q } = heap;
  ctx.save();
  fit(ctx, w, h, VW, VH);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // The table top.
  ctx.fillStyle = '#b98652';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.roundRect(6, BASE, VW - 12, 28, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.22)';
  ctx.fillRect(16, BASE + 5, VW - 32, 5);

  // The wind: streaks from the fan, slower and fewer behind a fence.
  if (on) {
    ctx.lineWidth = 4;
    for (let k = 0; k < 7; k++) {
      const u = (t * 1.5 + rnd(k) * 3) % 1;
      const x = 128 + u * 470;
      const y = 52 + rnd(k + 30) * 118;
      const slow = kind === 'fence' && x > 520 ? 0.35 : 1;
      ctx.strokeStyle = `rgba(255,255,255,${0.85 * Math.sin(Math.PI * u) * slow})`;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 20, y - 4, x + 44 * slow, y);
      ctx.stroke();
    }
  }

  // The heap itself, and what the wind makes of it.
  const blown = kind === 'bare' || kind === 'fence';
  const height = blown ? TOP * (1 - 0.85 * soft(q)) : kind === 'grass' ? TOP * (1 - 0.04 * q) : TOP;
  const half = blown ? HALF * (1 - 0.3 * soft(q)) : HALF;
  const notch = kind === 'trodden' ? 0.16 + 0.7 * soft(q) : 0;
  const cut = heap.roots > 0;
  sandHeap(ctx, CX, half, height, notch, cut ? SAND_LIGHT : SAND);

  const tufts: [number, number][] = kind === 'grass' ? [[-56, 0.7], [0, 0.96], [56, 0.7]] : kind === 'trodden' ? [[-58, 0.84], [58, 0.84]] : [];
  // Under the sand: every tuft has long roots that reach down and sideways and hold the sand like a net.
  if (cut) {
    ctx.save();
    mound(ctx, CX, half, height);
    ctx.clip();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#8a6238';
    tufts.forEach(([dx, up], n) => {
      const x0 = CX + dx;
      const y0 = BASE - height * up + 6;
      for (let k = 0; k < 6; k++) {
        const a = (-1 + (2 * k) / 5) * 1.05 + (rnd(n * 7 + k) - 0.5) * 0.2;
        const long = (86 + rnd(n * 5 + k) * 40) * soft(heap.roots);
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        for (let s = 1; s <= 10; s++) {
          const d = (long * s) / 10;
          ctx.lineTo(x0 + Math.sin(a) * d + Math.sin(s * 1.4 + k + n) * 4, y0 + Math.cos(a) * d * 0.8);
        }
        ctx.stroke();
      }
    });
    ctx.restore();
    mound(ctx, CX, half, height);
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = INK;
    ctx.stroke();
  }
  // The trampled grass in the dip: flat blades, until the wind takes the sand from under them.
  if (kind === 'trodden' && q < 0.5) {
    ctx.strokeStyle = `rgba(122,146,112,${1 - q * 2})`;
    ctx.lineWidth = 4;
    const y = BASE - height * (1 - notch) - 2;
    for (let k = 0; k < 5; k++) {
      const x = CX - 20 + k * 10;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (k % 2 ? 15 : -15), y - 3);
      ctx.stroke();
    }
  }
  // The marram grass: it bends in the wind and stays where it is.
  tufts.forEach(([dx, up], n) => {
    const sway = on ? 0.1 + Math.sin(t * 9 + n * 2) * 0.06 : Math.sin(t * 1.4 + n) * 0.015;
    stand(ctx, art.helmgras, CX + dx, BASE - height * up + 8, 86, { rot: sway, sink: 0.06, flip: n % 2 === 1 });
  });

  // The sand fence, and the new little dune that grows in front of it.
  if (kind === 'fence') {
    sandHeap(ctx, 470, 62 * soft(q), 56 * soft(q));
    stand(ctx, art.stuifscherm, 540, BASE, 150, { squeeze: 0.5, sink: 0.21 });
  }

  // Grains in the air while it blows. Bare sand flies off the table; behind a fence it drops.
  const grains = kind === 'grass' ? 3 : 30;
  const flow = on ? Math.min(1, q * 8, (1 - q) * 6) : 0;
  if (flow > 0) {
    ctx.fillStyle = SAND_DARK;
    for (let k = 0; k < grains; k++) {
      const u = (t * (0.9 + rnd(k) * 0.5) + rnd(k + 60)) % 1;
      const x0 = kind === 'trodden' ? CX + (rnd(k + 5) - 0.5) * 30 : CX + (rnd(k + 5) - 0.3) * half * 1.2;
      const y0 = kind === 'trodden' ? BASE - height * (1 - notch) - 4 : BASE - height * (0.3 + rnd(k + 9) * 0.6);
      const x1 = kind === 'fence' ? 440 + rnd(k + 14) * 70 : 640;
      const y1 = kind === 'fence' ? BASE - 6 - rnd(k + 2) * 50 * q : 60 + rnd(k + 2) * 120;
      const x = x0 + (x1 - x0) * u;
      const y = y0 + (y1 - y0) * u - Math.sin(Math.PI * u) * (kind === 'fence' ? 34 : 18);
      ctx.globalAlpha = flow * Math.min(1, u * 6, (1 - u) * 5);
      ctx.beginPath();
      ctx.arc(x, y, 2.6 + rnd(k) * 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // The fan: it shakes a little while it runs.
  stand(ctx, art.ventilator, 72 + (on ? Math.sin(t * 60) * 1.2 : 0), BASE, 176, { sink: 0.06 });
  ctx.restore();
}

type Phase = 'ask' | 'picked' | 'blow' | 'seen' | 'roots' | 'end';

export function DuneWind({ engine, debug, onClose }: ScreenProps) {
  const t = useT();
  const s = (t.isles.water.water ?? NL.water.water!).parts.dune.wind;
  const art = useArt(['ventilator', 'helmgras', 'stuifscherm']);
  const [round, setRound] = useState(0);
  const [phase, setPhase] = useState<Phase>('ask');
  const [pick, setPick] = useState<number | null>(null);
  /** When the fan went on, and when the sand was opened (performance.now()). */
  const blowAt = useRef(0);
  const digAt = useRef(0);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const r = ROUNDS[round];
  const words = s.rounds[round];
  const right = pick === r.answer;
  const shown = phase === 'seen' || phase === 'roots' || phase === 'end';
  const say = phase === 'ask' ? words.ask : phase === 'picked' || phase === 'blow' ? s.picked : phase === 'seen' ? (right ? words.right : words.wrong) : phase === 'roots' ? s.roots : s.end;

  const choose = (k: number) => {
    if (phase !== 'ask' && phase !== 'picked') return;
    play('tap');
    setPick(k);
    setPhase('picked');
  };
  const fanOn = () => {
    play('click');
    play('whir', { dur: BLOW, vol: 0.8 });
    play('whoosh', { at: 0.2 });
    blowAt.current = performance.now();
    setPhase('blow');
    timer.current = window.setTimeout(() => {
      play(pick === r.answer ? 'good' : 'chime');
      setPhase('seen');
    }, BLOW * 1000);
  };
  const dig = () => {
    play('dig');
    digAt.current = performance.now();
    setPhase('roots');
  };
  const next = () => {
    play('tap');
    if (round >= ROUNDS.length - 1) return setPhase('end');
    setRound(round + 1);
    setPick(null);
    setPhase('ask');
  };
  const close = (ok: boolean) => {
    engine.dune.windDone(ok);
    onClose();
  };

  const painter = (k: number): Painter => (ctx, w, h, time) => {
    const now = performance.now();
    const q = phase === 'blow' ? clamp((now - blowAt.current) / (BLOW * 1000)) : shown ? 1 : 0;
    const roots = phase === 'roots' && r.heaps[k] === 'grass' ? Math.max(0.02, clamp((now - digAt.current) / (DIG * 1000))) : 0;
    paintHeap(ctx, w, h, time, { kind: r.heaps[k], on: phase === 'blow', q, roots }, art);
  };

  return (
    <div className="sci wdune" style={{ backgroundImage: `url(${artUrl('duinzee')})` }}>
      <header className="cp__head">
        <h2>{s.title}</h2>
        <button className="icon-btn" onClick={() => close(phase === 'end')} aria-label={s.back}>
          ✕
        </button>
      </header>

      <p className="cp__say" key={say}>
        {say}
      </p>

      <div className="wdune-heaps">
        {[0, 1].map((k) => (
          <button
            key={`${round}-${k}`}
            className={['wdune-heap', pick === k && 'is-picked', shown && k === r.answer && 'is-answer'].filter(Boolean).join(' ')}
            onClick={() => choose(k)}
            disabled={phase !== 'ask' && phase !== 'picked'}
          >
            <DuneCanvas paint={painter(k)} className="wdune-heap__pic" />
            <span className="wdune-heap__name">{s.heaps[r.names[k]]}</span>
          </button>
        ))}
      </div>

      <div className="wdune-foot">
        {phase === 'picked' && (
          <button className="btn btn--big btn--green btn--pulse" onClick={fanOn} data-use="fan">
            {s.fan}
          </button>
        )}
        {phase === 'seen' && round === 0 && (
          <button className="btn btn--big btn--green btn--pulse" onClick={dig}>
            {s.dig}
          </button>
        )}
        {((phase === 'seen' && round > 0) || phase === 'roots') && (
          <button className="btn btn--big btn--green btn--pulse" onClick={next}>
            {s.next}
          </button>
        )}
        {phase === 'end' && (
          <button className="btn btn--big btn--green btn--pulse" onClick={() => close(true)}>
            {s.done}
          </button>
        )}
      </div>
      {debug && phase !== 'end' && (
        <button className="btn btn--ghost cp__debug" onClick={() => close(true)}>
          Debug: klaar
        </button>
      )}
    </div>
  );
}
