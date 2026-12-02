import { artUrl } from '../components/Art';

// The skating track as it looks on IJseiland's map: drawn on the frozen lake, so you can see from
// afar that you can race there. The race itself is Race.tsx; this only paints the lake on the island.
//
// Call `drawRink` from the island's drawing code after the ground and the lake are drawn and before
// the people, in world units. `frozen` false draws nothing (the lake is still water then).

export type Lake = { x: number; y: number; rx: number; ry: number };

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

/** Where the start post stands: on the near (south) shore of the lake, beside the start line. */
export function rinkPost(lake: Lake): { x: number; y: number } {
  return { x: lake.x + lake.rx * 0.18, y: lake.y + lake.ry + 26 };
}

/** The flags round the track, in drawing order (back to front), for an engine that sorts its own sprites. */
export function rinkFlags(lake: Lake): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = [];
  const start = lake.x + lake.rx * 0.18;
  const ring = (k: number, n: number, turn: number) => {
    for (let i = 0; i < n; i++) {
      const a = ((i + turn) / n) * Math.PI * 2;
      const p = { x: lake.x + Math.cos(a) * lake.rx * k, y: lake.y + Math.sin(a) * lake.ry * k };
      // Keep the start line clear.
      if (p.y > lake.y && Math.abs(p.x - start) < lake.rx * 0.22) continue;
      out.push(p);
    }
  };
  ring(0.92, Math.max(8, Math.round((lake.rx + lake.ry) / 50)), 0.5);
  ring(0.4, 4, 0);
  return out.sort((p, q) => p.y - q.y);
}

/**
 * Paints the frozen lake as a skating track: smooth ice, a lane round it between dashed blue lines,
 * a chequered start line, and (unless `flags` is false, when the engine draws `rinkFlags` itself)
 * little flags along both sides.
 */
export function drawRink(ctx: CanvasRenderingContext2D, lake: Lake, frozen: boolean, flags = true) {
  if (!frozen) return;
  const { x, y, rx, ry } = lake;
  ctx.save();
  // The ice over the whole lake, a little bluer at the edge.
  const g = ctx.createRadialGradient(x, y, 4, x, y, Math.max(rx, ry));
  g.addColorStop(0, '#eef9ff');
  g.addColorStop(1, '#b9e2f6');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 6;
  ctx.stroke();

  // The lane: between 0.5 and 0.82 of the way out, brighter ice with skate scratches.
  const ring = (k: number) => {
    ctx.beginPath();
    ctx.ellipse(x, y, rx * k, ry * k, 0, 0, Math.PI * 2);
  };
  ctx.lineWidth = Math.min(rx, ry) * 0.32;
  ctx.strokeStyle = '#f6fcff';
  ring(0.66);
  ctx.stroke();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(120, 170, 205, .45)';
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const k = 0.58 + ((i * 7) % 5) * 0.035;
    ctx.beginPath();
    ctx.ellipse(x, y, rx * k, ry * k, 0, a, a + 0.35);
    ctx.stroke();
  }
  ctx.setLineDash([10, 9]);
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(63, 127, 208, .7)';
  for (const k of [0.5, 0.82]) {
    ring(k);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // Start and finish: a chequered band across the lane on the near side.
  const sq = Math.max(5, (ry * 0.32) / 5);
  const x0 = x + rx * 0.18;
  for (let i = 0; i < 5; i++) {
    for (let j = 0; j < 3; j++) {
      ctx.fillStyle = (i + j) & 1 ? '#1f3350' : '#ffffff';
      ctx.fillRect(x0 - sq * 1.5 + j * sq, y + ry * 0.5 + i * sq * 0.98, sq, sq);
    }
  }
  ctx.restore();

  if (flags) {
    const im = pic('racevlag');
    if (!im) return;
    const h = Math.max(26, Math.min(44, ry * 0.3));
    const w = (h * im.naturalWidth) / im.naturalHeight;
    for (const f of rinkFlags(lake)) ctx.drawImage(im, f.x - w / 2, f.y - h, w, h);
  }
}
