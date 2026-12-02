import { useEffect, useMemo, useRef } from 'react';
import { artUrl } from '../../components/Art';

// What the two screens of the coast (DuneWind.tsx, DuneTide.tsx) draw with: a canvas that repaints itself, the
// game's pictures to paint on it, and a few shapes. The screens show things whose shape changes while you look
// (a heap of sand that blows away, a sea that rises), so they are painted, like the island itself.

export const INK = '#1f3350';
export const clamp = (v: number) => Math.min(1, Math.max(0, v));
export const soft = (q: number) => q * q * (3 - 2 * q);
/** A number from 0 to 1 that is always the same for the same `i`. */
export const rnd = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** Paints one frame: `w` and `h` are the canvas's size on the screen, `t` the seconds since it appeared. */
export type Painter = (ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => void;

/** A canvas as big as its box that is painted again and again by `paint` (always the newest one). */
export function DuneCanvas({ paint, className }: { paint: Painter; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const painter = useRef(paint);
  painter.current = paint;
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const t0 = performance.now();
    const frame = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (w < 2 || h < 2) return;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      painter.current(ctx, w, h, (performance.now() - t0) / 1000);
    };
    frame();
    // A timer rather than animation frames: it keeps going in a tab that is not in front.
    const id = window.setInterval(frame, 33);
    return () => window.clearInterval(id);
  }, []);
  return <canvas ref={ref} className={className} />;
}

/** The game's pictures, by id, to paint on a canvas. A picture that is still loading is simply not painted yet. */
export function useArt(ids: readonly string[]): Record<string, HTMLImageElement> {
  const key = ids.join(' ');
  return useMemo(() => {
    const out: Record<string, HTMLImageElement> = {};
    for (const id of key.split(' ')) {
      const img = new Image();
      img.src = artUrl(id);
      out[id] = img;
    }
    return out;
  }, [key]);
}

/**
 * Paints a picture standing on (x, y): its middle at x, `h` tall. The pictures are square with some air around
 * the drawing: `sink` is the part of the height under its foot, so the foot itself stands on y.
 */
export function stand(
  ctx: CanvasRenderingContext2D, img: HTMLImageElement | undefined, x: number, y: number, h: number,
  o: { flip?: boolean; rot?: number; alpha?: number; squeeze?: number; sink?: number } = {},
) {
  if (!img || !img.naturalWidth) return;
  const w = ((h * img.naturalWidth) / img.naturalHeight) * (o.squeeze ?? 1);
  ctx.save();
  ctx.translate(x, y);
  if (o.rot) ctx.rotate(o.rot);
  if (o.flip) ctx.scale(-1, 1);
  ctx.globalAlpha *= o.alpha ?? 1;
  ctx.drawImage(img, -w / 2, -h * (1 - (o.sink ?? 0)), w, h);
  ctx.restore();
}

/** Fits a drawing of `vw` by `vh` into the canvas, standing on its bottom edge, and returns how much it was scaled. */
export function fit(ctx: CanvasRenderingContext2D, w: number, h: number, vw: number, vh: number): number {
  const s = Math.min(w / vw, h / vh);
  ctx.translate((w - vw * s) / 2, h - vh * s);
  ctx.scale(s, s);
  return s;
}
