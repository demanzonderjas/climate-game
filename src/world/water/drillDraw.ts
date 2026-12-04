import { artUrl } from '../../components/Art';
import type { P } from '../geo';
import { DRILL_SEA, DRILL_WET, DRILL_ZONE, drillBand, type DrillGrid } from './drillHeight';

// The storm plan's map drawn as an illustrated map of the island, in the game's own style. It is still a
// height map: every place keeps the colour of its band of height (the sandbags depend on it). On top of that:
//
//   - hill shading (light from the top left), so the dunes, the dike and the mound stand up from the flat land;
//   - a navy outline along the coast and the banks, and a soft one where one band meets the next;
//   - the sea light in the shallows and deeper further out, with foam along the beach and little waves;
//   - the ditches and the river darker at their banks and lighter in the middle;
//   - crop rows on the polder's fields, and a little painted grain everywhere;
//   - the island's own trees, pollard willows and reeds, and marram grass on the dunes, where they stand.
//
// Drawn once (it does not change while the plan is made), at twice the grid's resolution.

/** How much finer than the grid the map is drawn. */
export const DRAW_SCALE = 2;
/** The pictures drawn on the map, a bit bigger than on the island (like the houses on it). */
const SPRITE_GROW = 2.1;

/** The colours of the five bands of height, from very low to very high. */
export const BAND: [number, number, number][] = [
  [52, 140, 96],
  [140, 206, 110],
  [244, 228, 140],
  [238, 178, 98],
  [200, 118, 70],
];
const INK: [number, number, number] = [31, 51, 80];
const SEA_SHALLOW: [number, number, number] = [150, 222, 240];
const SEA_DEEP: [number, number, number] = [86, 170, 226];
const WATER: [number, number, number] = [74, 162, 228];
const WATER_MID: [number, number, number] = [120, 196, 244];

/** Something drawn on the map: a picture standing at a place, this tall on the island. */
export type MapSprite = { art: string; at: P; h: number };

type Rgb = [number, number, number];
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** A fixed little random number for a place (so the map looks the same every time). */
const hash = (x: number, y: number) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
};

/** For every square: how many squares away the nearest square that is not like it lies (up to `max`). */
function distance(cols: number, rows: number, like: (i: number) => boolean, max: number): Float32Array {
  const d = new Float32Array(cols * rows);
  for (let i = 0; i < d.length; i++) d[i] = like(i) ? max : 0;
  const D = Math.SQRT2;
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      if (!d[i]) continue;
      let v = d[i];
      if (c > 0) v = Math.min(v, d[i - 1] + 1);
      if (r > 0) {
        v = Math.min(v, d[i - cols] + 1);
        if (c > 0) v = Math.min(v, d[i - cols - 1] + D);
        if (c < cols - 1) v = Math.min(v, d[i - cols + 1] + D);
      }
      d[i] = v;
    }
  for (let r = rows - 1; r >= 0; r--)
    for (let c = cols - 1; c >= 0; c--) {
      const i = r * cols + c;
      if (!d[i]) continue;
      let v = d[i];
      if (c < cols - 1) v = Math.min(v, d[i + 1] + 1);
      if (r < rows - 1) {
        v = Math.min(v, d[i + cols] + 1);
        if (c < cols - 1) v = Math.min(v, d[i + cols + 1] + D);
        if (c > 0) v = Math.min(v, d[i + cols - 1] + D);
      }
      d[i] = v;
    }
  return d;
}

const pictures = new Map<string, Promise<HTMLImageElement | null>>();
function picture(id: string): Promise<HTMLImageElement | null> {
  let p = pictures.get(id);
  if (!p) {
    p = new Promise((done) => {
      const img = new Image();
      img.onload = () => done(img);
      img.onerror = () => done(null);
      img.src = artUrl(id);
    });
    pictures.set(id, p);
  }
  return p;
}

export type MapExtras = {
  channel: { line: P[]; half: number } | null;
  bridges: { x: number; y: number; w: number; h: number }[];
  sprites: MapSprite[];
};

/** Draws the map on the canvas (it is sized here). The pictures come in when they have loaded: `alive` says whether the canvas still wants them. */
export async function drawDrillMap(canvas: HTMLCanvasElement, grid: DrillGrid, extras: MapExtras, alive: () => boolean) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const { cols, rows, high, zone } = grid;
  const K = DRAW_SCALE;
  const W = cols * K;
  const H = rows * K;
  canvas.width = W;
  canvas.height = H;

  const kind = (i: number) => (high[i] === DRILL_SEA ? -2 : high[i] === DRILL_WET ? -1 : drillBand(high[i]));
  const kinds = new Int8Array(cols * rows);
  for (let i = 0; i < kinds.length; i++) kinds[i] = kind(i);
  const seaFar = distance(cols, rows, (i) => kinds[i] === -2, 40);
  const waterFar = distance(cols, rows, (i) => kinds[i] === -1, 12);
  /** The height for shading: water and sea count as the land next to them would, so the banks do not shade. */
  const h = (c: number, r: number, fall: number) => {
    if (c < 0 || r < 0 || c >= cols || r >= rows) return fall;
    const v = high[r * cols + c];
    return v === DRILL_SEA || v === DRILL_WET ? fall : v;
  };

  // Every square in its colour, shaded and grained.
  const sq = new Uint8ClampedArray(cols * rows * 3);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      const k = kinds[i];
      let col: Rgb;
      if (k === -2) {
        const t = Math.min(1, Math.max(0, (seaFar[i] - 2) / 30));
        col = mix(SEA_SHALLOW, SEA_DEEP, t);
        if (seaFar[i] <= 2.2) col = mix(col, [255, 255, 255], 0.75);
        else if (seaFar[i] <= 4.5 && hash(c >> 1, r >> 1) > 0.35) col = mix(col, [255, 255, 255], 0.35);
      } else if (k === -1) {
        const t = Math.min(1, (waterFar[i] - 1) / 6);
        col = mix(WATER, WATER_MID, Math.max(0, t) * 0.7);
      } else {
        col = [...BAND[k]] as Rgb;
        const here = high[i];
        // Hill shading: brighter where the land faces the top left, darker where it faces away.
        const dx = h(c + 1, r, here) - h(c - 1, r, here);
        const dy = h(c, r + 1, here) - h(c, r - 1, here);
        // (The high ground, dunes, dike and mound, is shaded strongly so it stands up; the low land only a little, so its colour stays true.)
        const steep = here >= 1.2 ? 3.2 : 0.55;
        const shade = Math.max(-0.3, Math.min(0.26, -(dx + dy) * steep));
        col = shade > 0 ? mix(col, [255, 252, 235], shade) : mix(col, INK, -shade);
        // A shadow cast by high ground to its bottom right, so dunes, dike and mound stand up from the land.
        const above = Math.max(h(c - 2, r - 3, here), h(c - 4, r - 5, here)) - here;
        if (above > 1.2) col = mix(col, INK, Math.min(0.24, above * 0.06));
        // Contour lines on the dunes, one every metre and a half, like on a real map.
        if (here > 2.3 && Math.floor(here / 1.5) !== Math.floor(h(c + 1, r, here) / 1.5)) col = mix(col, INK, 0.28);
        else if (here > 2.3 && Math.floor(here / 1.5) !== Math.floor(h(c, r + 1, here) / 1.5)) col = mix(col, INK, 0.28);
        // Crop rows on the polder's fields.
        if (zone[i] === DRILL_ZONE.field && Math.floor((c - r) / 3) % 2 === 0) col = mix(col, INK, 0.08);
        // A little painted grain: blotches, and specks.
        const blot = Math.sin(c * 0.09 + Math.sin(r * 0.07) * 2) * Math.sin(r * 0.11 + c * 0.03);
        col = mix(col, blot > 0 ? [255, 255, 240] : INK, Math.abs(blot) * 0.05);
        const speck = hash(c, r);
        if (speck > 0.94) col = mix(col, k <= 1 ? [30, 110, 60] : [180, 120, 60], 0.18);
      }
      sq[i * 3] = col[0];
      sq[i * 3 + 1] = col[1];
      sq[i * 3 + 2] = col[2];
    }
  }

  // Out to the finer map, with the outlines drawn in at its own resolution.
  const img = ctx.createImageData(W, H);
  const at = (c: number, r: number) => kinds[Math.min(rows - 1, Math.max(0, r)) * cols + Math.min(cols - 1, Math.max(0, c))];
  for (let y = 0; y < H; y++) {
    const r = Math.floor(y / K);
    for (let x = 0; x < W; x++) {
      const c = Math.floor(x / K);
      const i = r * cols + c;
      const k = kinds[i];
      let col: Rgb = [sq[i * 3], sq[i * 3 + 1], sq[i * 3 + 2]];
      // Is the square next to this pixel (right or below, at the pixel's side of its square) of another kind?
      const sx = x % K === K - 1 ? 1 : 0;
      const sy = y % K === K - 1 ? 1 : 0;
      const other = (sx && at(c + 1, r) !== k) || (sy && at(c, r + 1) !== k) ? (sx && at(c + 1, r) !== k ? at(c + 1, r) : at(c, r + 1)) : null;
      if (other !== null) {
        const wet = k < 0 || other < 0;
        col = mix(col, INK, wet && !(k === -2 && other === -1) && !(k === -1 && other === -2) ? 0.72 : 0.3);
      }
      const o = (y * W + x) * 4;
      img.data[o] = col[0];
      img.data[o + 1] = col[1];
      img.data[o + 2] = col[2];
      img.data[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  const px = ([x, y]: P): P => [((x - grid.x) / grid.w) * W, ((y - grid.y) / grid.h) * H];
  const unit = W / grid.w;

  // Little waves on the open sea.
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  for (let r = 6; r < rows - 4; r += 22) {
    for (let c = 8 + ((r / 22) % 2) * 14; c < cols - 8; c += 30) {
      if (hash(r, c) > 0.6) continue;
      const cc = c + Math.floor(hash(c, r) * 16) - 8;
      const rr = r + Math.floor(hash(r + 3, c) * 10) - 5;
      if (rr < 2 || rr >= rows || seaFar[rr * cols + Math.max(0, Math.min(cols - 1, cc))] < 10) continue;
      const [x, y] = [cc * K, rr * K];
      ctx.beginPath();
      ctx.moveTo(x - 9, y + 2);
      ctx.quadraticCurveTo(x - 4.5, y - 4, x, y + 1);
      ctx.quadraticCurveTo(x + 4.5, y - 4, x + 9, y + 2);
      ctx.stroke();
    }
  }

  // The side channel of the river, if it has been dug.
  if (extras.channel) {
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    extras.channel.line.forEach((p, i) => {
      const [x, y] = px(p);
      if (i) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    });
    const wide = extras.channel.half * 2 * unit;
    ctx.strokeStyle = `rgb(${INK.join(',')})`;
    ctx.lineWidth = wide + 3;
    ctx.stroke();
    ctx.strokeStyle = `rgb(${WATER.join(',')})`;
    ctx.lineWidth = wide;
    ctx.stroke();
    ctx.strokeStyle = `rgb(${WATER_MID.join(',')})`;
    ctx.lineWidth = wide * 0.35;
    ctx.stroke();
  }

  // The bridges and planks over the water: planks across, with a dark edge.
  for (const b of extras.bridges) {
    const [x, y] = px([b.x, b.y]);
    const [w, hh] = [b.w * unit, b.h * unit];
    ctx.fillStyle = '#c58f59';
    ctx.fillRect(x, y, w, hh);
    ctx.strokeStyle = 'rgba(91,58,30,0.55)';
    ctx.lineWidth = 1;
    const across = w > hh;
    for (let t = 3; t < (across ? w : hh); t += 4) {
      ctx.beginPath();
      if (across) {
        ctx.moveTo(x + t, y);
        ctx.lineTo(x + t, y + hh);
      } else {
        ctx.moveTo(x, y + t);
        ctx.lineTo(x + w, y + t);
      }
      ctx.stroke();
    }
    ctx.strokeStyle = `rgb(${INK.join(',')})`;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x + 0.75, y + 0.75, w - 1.5, hh - 1.5);
  }

  // The pictures: from the back (north) to the front, standing on their spot.
  const sprites = [...extras.sprites].sort((a, b) => a.at[1] - b.at[1]);
  const pics = await Promise.all(sprites.map((s) => picture(s.art)));
  if (!alive()) return;
  sprites.forEach((s, i) => {
    const pic = pics[i];
    if (!pic) return;
    const tall = s.h * unit * SPRITE_GROW;
    const wide = (tall * pic.naturalWidth) / pic.naturalHeight;
    const [x, y] = px(s.at);
    // A soft shadow on the ground under it.
    ctx.fillStyle = 'rgba(31,51,80,0.18)';
    ctx.beginPath();
    ctx.ellipse(x, y, wide * 0.36, wide * 0.12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.drawImage(pic, x - wide / 2, y - tall * 0.95, wide, tall);
  });
}
