// Prototype: turns the raw kid images (see kid.mjs) into layers the game recolours.
//
//   node scripts/art/kid-build.mjs
//
// For every part it writes, to public/art/kid/:
//   <part>.webp            the pixels that keep their colour (outline, eyes, shoes, white details)
//   <part>-<colour>.png    one shading layer per colour the player chooses: grey = lightness, with alpha
// and kid.json with where each part goes and the lightness of its key colour.
//
// Hair and hats are cut from their own image: what differs from the bald base kid, after lining
// both up on the eyes, and lies around the key colour (red hair, green hat).

import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { cutOut } from './cutout.mjs';
import { KID_ASSETS, KID_RAW } from './kid.mjs';

const OUT = path.resolve(KID_RAW, '../../public/art/kid');
const SCALE = 0.5; // the raw images are 896 × 1200

// ---- colour ----
const lin = (c) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
function lab(r, g, b) {
  const [R, G, B] = [lin(r), lin(g), lin(b)];
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const x = f((R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047);
  const y = f(R * 0.2126 + G * 0.7152 + B * 0.0722);
  const z = f((R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

const NONE = 0, INK = 1, SKIN = 2, GREEN = 3, BLUE = 4, RED = 5, OTHER = 6;
/**
 * Which key colour a pixel shows. Shading, highlights and soft edges of a key colour still count
 * as that colour, so they get tinted too. Only in hair images is red its own colour: in the
 * other images every warm tone is skin (shadows on the arms, the lips).
 */
function classify(r, g, b, hair) {
  const [L, A, B] = lab(r, g, b);
  const c = Math.hypot(A, B);
  const h = ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360;
  if (c > 12 && h > 100 && h < 175) return GREEN;
  if (c > 15 && h > 235 && h < 320 && L > 30) return BLUE;
  const warm = h < 95 || h > 345;
  if (hair && warm && c > 20 && (h < 42 || h > 345 || c > 60 || (L < 45 && c > 35))) return RED;
  // A red ribbon or gem on a hat is no skin: skin is never this bright.
  if (warm && c > 6 && L > 35 && (hair || c < 58)) return SKIN;
  if (L < 40) return INK;
  return OTHER;
}

// ---- images ----
async function load(id) {
  const png = await cutOut(await fs.readFile(path.join(KID_RAW, `${id}.png`)), { trim: false });
  const { data, info } = await sharp(png).raw().toBuffer({ resolveWithObject: true });
  return { data, w: info.width, h: info.height };
}

function classes(img, hair = false) {
  const n = img.w * img.h;
  const cls = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const d = img.data;
    cls[i] = d[i * 4 + 3] < 40 ? NONE : classify(d[i * 4], d[i * 4 + 1], d[i * 4 + 2], hair);
  }
  return cls;
}

/** Connected parts of `mask` (4-neighbours): a label per pixel and the size of each label. */
function components(mask, w, h) {
  const label = new Int32Array(w * h).fill(-1);
  const sizes = [];
  const stack = [];
  for (let s = 0; s < w * h; s++) {
    if (!mask[s] || label[s] >= 0) continue;
    const id = sizes.length;
    let size = 0;
    label[s] = id;
    stack.push(s);
    while (stack.length) {
      const i = stack.pop();
      size++;
      const x = i % w;
      for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) {
        if (j >= 0 && j < w * h && mask[j] && label[j] < 0) {
          label[j] = id;
          stack.push(j);
        }
      }
    }
    sizes.push(size);
  }
  return { label, sizes };
}

/** The two pupils: the biggest dark blobs inside the upper half, apart from the outline. */
function eyes(img, cls) {
  const { w, h } = img;
  const ink = cls.map((c, i) => (c === INK && i < w * h * 0.55 ? 1 : 0));
  const { label, sizes } = components(ink, w, h);
  const sum = sizes.map(() => [0, 0, 0, w, 0, h, 0]);
  for (let i = 0; i < w * h; i++) {
    const l = label[i];
    if (l < 0) continue;
    const x = i % w, y = (i - x) / w;
    sum[l][0] += x;
    sum[l][1] += y;
    sum[l][3] = Math.min(sum[l][3], x);
    sum[l][4] = Math.max(sum[l][4], x);
    sum[l][5] = Math.min(sum[l][5], y);
    sum[l][6] = Math.max(sum[l][6], y);
  }
  // How much of the ring around a blob is skin: eyes sit in a face, the air slots of a helmet or
  // the dots on a hat do not.
  const skinAround = (l) => {
    const r = 12, [, , , x0, x1, y0, y1] = sum[l];
    let skin = 0, all = 0;
    for (let y = Math.max(0, y0 - r); y <= Math.min(h - 1, y1 + r); y++) {
      for (let x = Math.max(0, x0 - r); x <= Math.min(w - 1, x1 + r); x++) {
        const i = y * w + x;
        if (label[i] === l || cls[i] === INK) continue;
        all++;
        if (cls[i] === SKIN) skin++;
      }
    }
    return all ? skin / all : 0;
  };
  const blobs = sizes
    .map((size, l) => ({ size, l, x: sum[l][0] / size, y: sum[l][1] / size, wide: sum[l][4] - sum[l][3] }))
    .filter((b) => b.size > 400 && b.size < 20000 && b.wide < w * 0.15) // a grown-up's eyes are smaller
    .filter((b) => skinAround(b.l) > 0.3)
    .sort((a, b) => a.y - b.y);
  // The eyes are the highest pair of alike dark blobs side by side (lower down, drawstrings or a
  // pocket can look like a pair too).
  let pair = null;
  for (let i = 0; i < blobs.length && !pair; i++) {
    for (let j = i + 1; j < blobs.length && !pair; j++) {
      const [a, b] = [blobs[i], blobs[j]];
      const alike = Math.max(a.size, b.size) / Math.min(a.size, b.size) < 2;
      if (alike && Math.abs(a.y - b.y) < 30 && Math.abs(a.x - b.x) > w * 0.05) pair = [a, b].sort((p, q) => p.x - q.x);
    }
  }
  if (!pair) throw new Error('eyes not found');
  return { mx: (pair[0].x + pair[1].x) / 2, my: (pair[0].y + pair[1].y) / 2, d: pair[1].x - pair[0].x };
}

/** Moves and scales `img` so its eyes lie on `to`'s eyes (bilinear, premultiplied). */
function align(img, from, to, w, h) {
  const s = from.d / to.d; // source pixels per target pixel
  const out = Buffer.alloc(w * h * 4);
  const src = img.data;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const sx = (x - to.mx) * s + from.mx;
      const sy = (y - to.my) * s + from.my;
      const x0 = Math.floor(sx), y0 = Math.floor(sy);
      if (x0 < 0 || y0 < 0 || x0 >= img.w - 1 || y0 >= img.h - 1) continue;
      const fx = sx - x0, fy = sy - y0;
      const acc = [0, 0, 0, 0];
      for (const [dx, dy, k] of [[0, 0, (1 - fx) * (1 - fy)], [1, 0, fx * (1 - fy)], [0, 1, (1 - fx) * fy], [1, 1, fx * fy]]) {
        const i = ((y0 + dy) * img.w + x0 + dx) * 4;
        const a = (src[i + 3] / 255) * k;
        acc[0] += src[i] * a;
        acc[1] += src[i + 1] * a;
        acc[2] += src[i + 2] * a;
        acc[3] += a;
      }
      const o = (y * w + x) * 4;
      if (acc[3] > 0) for (let c = 0; c < 3; c++) out[o + c] = Math.round(acc[c] / acc[3]);
      out[o + 3] = Math.round(acc[3] * 255);
    }
  }
  return { data: out, w, h };
}

// ---- masks ----
function dilate(mask, w, h, r) {
  const tmp = new Uint8Array(w * h);
  const out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    let last = -1e9;
    for (let x = 0; x < w; x++) if (mask[y * w + x]) last = x; else if (x - last <= r) tmp[y * w + x] = 1;
    last = 1e9;
    for (let x = w - 1; x >= 0; x--) {
      if (mask[y * w + x]) { last = x; tmp[y * w + x] = 1; } else if (last - x <= r) tmp[y * w + x] = 1;
    }
  }
  for (let x = 0; x < w; x++) {
    let last = -1e9;
    for (let y = 0; y < h; y++) if (tmp[y * w + x]) last = y; else if (y - last <= r) out[y * w + x] = 1;
    last = 1e9;
    for (let y = h - 1; y >= 0; y--) {
      if (tmp[y * w + x]) { last = y; out[y * w + x] = 1; } else if (last - y <= r) out[y * w + x] = 1;
    }
  }
  return out;
}
const invert = (m) => m.map((v) => 1 - v);
const erode = (m, w, h, r) => invert(dilate(invert(m), w, h, r));

/** What the hair or hat adds to the base kid: everything that differs, around the key colour. */
function partMask(part, base, seed, w, h, near, below, open = 3) {
  const n = w * h;
  const diff = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const aP = part.data[i * 4 + 3], aB = base.data[i * 4 + 3];
    if (aP < 100) continue;
    if (aB < 100) { diff[i] = 1; continue; }
    const d = Math.hypot(part.data[i * 4] - base.data[i * 4], part.data[i * 4 + 1] - base.data[i * 4 + 1], part.data[i * 4 + 2] - base.data[i * 4 + 2]);
    if (d > 70) diff[i] = 1;
  }
  // Small specks go (a face drawn a hair differently), but not so much that thin lines (glasses) go too.
  const opened = dilate(erode(diff, w, h, open), w, h, open);
  const { label, sizes } = components(opened, w, h);
  const hits = new Int32Array(sizes.length);
  for (let i = 0; i < n; i++) if (seed[i] && label[i] >= 0) hits[label[i]]++;
  const around = dilate(seed, w, h, near);
  // A piece without the key colour still belongs if it touches one that has it (a white pompom on a beanie).
  const keep = new Uint8Array(n);
  for (let i = 0; i < n; i++) keep[i] = label[i] >= 0 && hits[label[i]] > 200 ? 1 : 0;
  const touching = dilate(keep, w, h, 10);
  const join = new Uint8Array(sizes.length);
  for (let i = 0; i < n; i++) if (touching[i] && label[i] >= 0 && sizes[label[i]] > 300) join[label[i]] = 1;
  let mask = new Uint8Array(n);
  for (let i = 0; i < n; i++) mask[i] = label[i] >= 0 && join[label[i]] && around[i] && i < below * w ? 1 : 0;
  mask = erode(dilate(mask, w, h, 4), w, h, 4); // close small gaps
  const grown = dilate(mask, w, h, 2); // and take the soft edge with it
  for (let i = 0; i < n; i++) mask[i] = grown[i] && part.data[i * 4 + 3] > 0 ? 1 : 0;
  return mask;
}

// ---- output ----
async function write(name, img, mask, cls, tintOf) {
  const { w, h } = img;
  let x0 = w, y0 = h, x1 = 0, y1 = 0;
  for (let i = 0; i < w * h; i++) {
    if (!mask[i] || img.data[i * 4 + 3] === 0) continue;
    const x = i % w, y = (i - x) / w;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  // Whole output pixels after scaling.
  x0 = Math.floor(x0 / 2) * 2; y0 = Math.floor(y0 / 2) * 2;
  const cw = Math.ceil((x1 - x0 + 1) / 2) * 2, ch = Math.ceil((y1 - y0 + 1) / 2) * 2;
  const layers = { fixed: Buffer.alloc(cw * ch * 4) };
  const lights = {};
  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      const i = (y0 + y) * w + x0 + x;
      if (y0 + y >= h || x0 + x >= w || !mask[i]) continue;
      const o = (y * cw + x) * 4;
      const tint = tintOf(cls[i]);
      if (!tint) {
        img.data.copy(layers.fixed, o, i * 4, i * 4 + 4);
        continue;
      }
      layers[tint] ??= Buffer.alloc(cw * ch * 4);
      const L = lab(img.data[i * 4], img.data[i * 4 + 1], img.data[i * 4 + 2])[0];
      const v = Math.round((L / 100) * 255);
      layers[tint][o] = layers[tint][o + 1] = layers[tint][o + 2] = v;
      layers[tint][o + 3] = img.data[i * 4 + 3];
      if (img.data[i * 4 + 3] > 250) (lights[tint] ??= []).push(L);
    }
  }
  const size = { width: Math.round(cw * SCALE), height: Math.round(ch * SCALE) };
  const meta = { x: x0 * SCALE, y: y0 * SCALE, w: size.width, h: size.height, tints: {} };
  for (const [key, buf] of Object.entries(layers)) {
    const pipe = sharp(buf, { raw: { width: cw, height: ch, channels: 4 } }).resize(size);
    if (key === 'fixed') await pipe.webp({ quality: 90, alphaQuality: 95 }).toFile(path.join(OUT, `${name}.webp`));
    else {
      await pipe.png().toFile(path.join(OUT, `${name}-${key}.png`));
      const list = (lights[key] ?? [50]).sort((a, b) => a - b);
      meta.tints[key] = Math.round(list[list.length >> 1] * 10) / 10;
    }
  }
  return meta;
}

/**
 * Where hair is hidden under a hat: everything above the hat's lower edge, per column, so hair
 * that is higher or wider than the bald head does not stick out of the hat.
 */
async function clip(name, mask, cls, w, h) {
  const bottom = new Int32Array(w).fill(-1);
  for (let i = 0; i < w * h; i++) if (mask[i] && cls[i] !== SKIN && cls[i] !== NONE) bottom[i % w] = Math.max(bottom[i % w], Math.floor(i / w));
  const xs = [...bottom.keys()].filter((x) => bottom[x] >= 0);
  const [first, last] = [xs[0], xs[xs.length - 1]];
  // Beside the hat the edge slants down, so wide hair comes out from under the hat instead of being cut flat.
  for (let x = 0; x < w; x++) if (bottom[x] < 0) bottom[x] = x < first ? bottom[first] + (first - x) : x > last ? bottom[last] + (x - last) : 0;
  const ch = Math.max(...bottom) + 1;
  const buf = Buffer.alloc(w * ch * 4);
  for (let x = 0; x < w; x++) for (let y = 0; y < bottom[x]; y++) buf[(y * w + x) * 4 + 3] = 255;
  const size = { width: Math.round(w * SCALE), height: Math.round(ch * SCALE) };
  await sharp(buf, { raw: { width: w, height: ch, channels: 4 } }).blur(2).resize(size).png().toFile(path.join(OUT, `${name}-clip.png`));
  return { x: 0, y: 0, w: size.width, h: size.height };
}

await fs.mkdir(OUT, { recursive: true });
/** Room above and beside the base kid, for tall hats and wide hair. */
function pad(img, top, side) {
  const w = img.w + side * 2, h = img.h + top;
  const data = Buffer.alloc(w * h * 4);
  for (let y = 0; y < img.h; y++) img.data.copy(data, ((y + top) * w + side) * 4, y * img.w * 4, (y + 1) * img.w * 4);
  return { data, w, h };
}

/**
 * Where to line a picture up: the eyes from the front. From the side and the back the trousers,
 * which no hair or hat covers; clothes change the trousers, so those go by the bald head instead.
 */
function anchor(img, cls, view, by = 'pants') {
  // Glasses hide the eyes, so they go by the head from every side.
  if (view === 'front' && by !== 'face') return eyes(img, cls);
  const head = by === 'head' || by === 'face';
  // Only the biggest area of that colour: soft edges elsewhere can look like it too.
  const { label, sizes } = components(cls.map((c, i) => (head ? c === SKIN && i < img.w * img.h * 0.55 : c === BLUE) ? 1 : 0), img.w, img.h);
  const biggest = sizes.indexOf(Math.max(...sizes));
  let x0 = img.w, x1 = 0, y0 = img.h, y1 = 0;
  for (let i = 0; i < img.w * img.h; i++) {
    if (label[i] !== biggest) continue;
    const x = i % img.w, y = (i - x) / img.w;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  return head ? { mx: (x0 + x1) / 2, my: y0, d: x1 - x0 } : { mx: (x0 + x1) / 2, my: y0, d: y1 - y0 };
}

/**
 * What a piece of clothing changes: everything that differs from the base, in the body part it
 * belongs to (or in its own key colour), and what it takes away from the base (`erase`: trouser
 * legs where shorts show bare legs).
 */
function clothMask(part, base, cls, slot, w, h, rows) {
  const n = w * h;
  const diff = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const aP = part.data[i * 4 + 3], aB = base.data[i * 4 + 3];
    if (aP < 100) continue;
    if (aB < 100) { diff[i] = 1; continue; }
    const d = Math.hypot(part.data[i * 4] - base.data[i * 4], part.data[i * 4 + 1] - base.data[i * 4 + 1], part.data[i * 4 + 2] - base.data[i * 4 + 2]);
    if (d > 70) diff[i] = 1;
  }
  if (slot === 'top') return { mask: topMask(part, cls, diff, w, h, rows[2]), erase: new Uint8Array(n) };
  const opened = dilate(erode(diff, w, h, 3), w, h, 3);
  const { label, sizes } = components(opened, w, h);
  const hits = new Int32Array(sizes.length);
  const key = slot === 'bottom' ? BLUE : GREEN; // trousers and the like, or the arm on the bike
  for (let i = 0; i < n; i++) {
    const y = Math.floor(i / w);
    if (label[i] >= 0 && (cls[i] === key || (y >= rows[0] && y <= rows[1]))) hits[label[i]]++;
  }
  let mask = new Uint8Array(n);
  for (let i = 0; i < n; i++) mask[i] = label[i] >= 0 && hits[label[i]] > 300 && Math.floor(i / w) >= rows[2] ? 1 : 0;
  mask = erode(dilate(mask, w, h, 4), w, h, 4);
  const grown = dilate(mask, w, h, 2);
  for (let i = 0; i < n; i++) mask[i] = grown[i] && part.data[i * 4 + 3] > 0 ? 1 : 0;
  const near = dilate(mask, w, h, 30);
  const erase = new Uint8Array(n);
  for (let i = 0; i < n; i++) erase[i] = near[i] && Math.floor(i / w) >= rows[2] && base.data[i * 4 + 3] > 100 && part.data[i * 4 + 3] < 60 ? 1 : 0;
  return { mask, erase: dilate(erase, w, h, 1) };
}

/**
 * A top is the whole garment, found by its key colour (green) rather than by what differs from the
 * base: a coat is as green as the T-shirt under it, and the person in its picture may stand a little
 * differently, so a difference would catch legs and arms that do not belong to it. Closing the green
 * area fills in what sits on it (white stripes, buttons, pockets); details at its edge (a fluffy
 * collar, drawstrings) come from what differs, close to the green.
 */
function topMask(part, cls, diff, w, h, from) {
  const n = w * h;
  const green = cls.map((c, i) => (c === GREEN && i >= from * w ? 1 : 0));
  // Only the garment itself: no specks of green elsewhere.
  const { label, sizes } = components(green, w, h);
  for (let i = 0; i < n; i++) if (green[i] && sizes[label[i]] < 2000) green[i] = 0;
  const body = erode(dilate(dilate(green, w, h, 3), w, h, 14), w, h, 14);
  const near = dilate(green, w, h, 16);
  const mask = new Uint8Array(n);
  for (let i = 0; i < n; i++) mask[i] = (body[i] || (diff[i] && near[i])) && part.data[i * 4 + 3] > 0 ? 1 : 0;
  return mask;
}

/**
 * Something worn over the clothes in its own bright colour (an orange life jacket). The garment is the
 * biggest areas of that colour between the chin and the legs, closed so that what sits on it (a strap,
 * stripes, highlights) belongs to it, with the outline around it. An arm hanging in front of it and
 * the shirt in its neck are not part of it: there the person's own clothes show.
 */
function overMask(part, cls, w, h, from, to) {
  const n = w * h;
  const own = new Uint8Array(n);
  for (let i = from * w; i < Math.min(n, to * w); i++) {
    if (part.data[i * 4 + 3] < 100) continue;
    const [L, A, B] = lab(part.data[i * 4], part.data[i * 4 + 1], part.data[i * 4 + 2]);
    const hue = ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360;
    if (Math.hypot(A, B) >= 58 && hue > 20 && hue < 85 && L > 40) own[i] = 1;
  }
  const { label, sizes } = components(own, w, h);
  for (let i = 0; i < n; i++) if (own[i] && sizes[label[i]] < 1500) own[i] = 0;
  const body = erode(dilate(own, w, h, 26), w, h, 26);
  // Bigger areas of skin, shirt or trousers inside it: an arm, the neck of the T-shirt.
  const other = new Uint8Array(n);
  for (let i = 0; i < n; i++) other[i] = body[i] && !own[i] && (cls[i] === SKIN || cls[i] === GREEN || cls[i] === BLUE) ? 1 : 0;
  const inside = components(other, w, h);
  for (let i = 0; i < n; i++) if (other[i] && inside.sizes[inside.label[i]] > 500) body[i] = 0;
  const edge = dilate(body, w, h, 5);
  const mask = new Uint8Array(n);
  for (let i = 0; i < n; i++) mask[i] = (body[i] || (edge[i] && cls[i] === INK)) && part.data[i * 4 + 3] > 0 ? 1 : 0;
  return mask;
}

/** A mask as a picture (alpha only), for the game to cut away with. */
async function maskFile(name, mask, w, h) {
  let y1 = 0;
  for (let i = 0; i < w * h; i++) if (mask[i]) y1 = Math.floor(i / w);
  const buf = Buffer.alloc(w * h * 4);
  for (let i = 0; i < w * h; i++) if (mask[i]) buf[i * 4 + 3] = 255;
  const size = { width: Math.round(w * SCALE), height: Math.round(h * SCALE) };
  await sharp(buf, { raw: { width: w, height: h, channels: 4 } }).resize(size).png().toFile(path.join(OUT, `${name}.png`));
  return y1 > 0 ? { x: 0, y: 0, w: size.width, h: size.height } : null;
}

const bodyTint = (c) => (c === SKIN ? 'skin' : c === GREEN ? 'shirt' : c === BLUE ? 'pants' : null);
const VIEW_NAMES = ['front', 'side', 'back'];
const meta = { bodies: {} };
// `node kid-build.mjs kid` rebuilds only the kid; the other bodies keep what kid.json had.
const only = process.argv.slice(2);
try {
  Object.assign(meta.bodies, JSON.parse(await fs.readFile(path.join(OUT, 'kid.json'), 'utf8')).bodies ?? {});
} catch {
  // No kid.json yet.
}
for (const body of ['kid', 'adult'].filter((b) => !only.length || only.includes(b))) {
  meta.bodies[body] = { views: {} };
  for (const view of VIEW_NAMES) {
    const suffix = view === 'front' ? '' : `-${view}`;
    const base = pad(await load(`${body}-base${suffix}`), 160, 80);
    const baseCls = classes(base);
    const { w, h } = base;
    // The person's own size: from the top of the bald head to under the shoes, and where the feet are.
    let top = h, bottom = 0, fx0 = w, fx1 = 0;
    for (let i = 0; i < w * h; i++) if (base.data[i * 4 + 3] > 128) { const y = Math.floor(i / w); top = Math.min(top, y); bottom = Math.max(bottom, y); }
    for (let x = 0; x < w; x++) if (base.data[((bottom - 2) * w + x) * 4 + 3] > 128) { fx0 = Math.min(fx0, x); fx1 = Math.max(fx1, x); }
    const out = { w: w * SCALE, h: h * SCALE, feet: { x: ((fx0 + fx1) / 2) * SCALE, y: bottom * SCALE }, tall: (bottom - top) * SCALE, parts: {} };
    out.parts.base = await write(`${body}-base${suffix}`, base, base.data.filter((_, i) => i % 4 === 3).map((a) => (a > 0 ? 1 : 0)), baseCls, bodyTint);

    // The chin: the top of the shirt (its biggest green area). Hats stay above it.
    const shirt = components(baseCls.map((c) => (c === GREEN ? 1 : 0)), w, h);
    const biggestShirt = shirt.sizes.indexOf(Math.max(...shirt.sizes));
    let chin = h;
    for (let i = 0; i < w * h && chin === h; i++) if (shirt.label[i] === biggestShirt) chin = Math.floor(i / w);
    // Where the legs start, for walking: from the front and back a third down the trousers;
    // from the side just under the hand, which hangs over the hip.
    const waist = anchor(base, baseCls, 'side').my;
    let legs = Math.round(waist + (bottom - waist) * 0.33);
    if (view === 'side') {
      for (let i = waist * w; i < w * h; i++) if (baseCls[i] === SKIN) legs = Math.max(legs, Math.floor(i / w) + 6);
    }
    out.legs = legs * SCALE;
    out.chin = chin * SCALE;
    out.waist = waist * SCALE;

    for (const asset of KID_ASSETS.filter((a) => a.body === body && (a.view ?? 'front') === view && !a.id.includes('-base'))) {
      const key = asset.id.slice(body.length + 1, asset.id.length - suffix.length); // hair-short, top-hoodie…
      const kind = asset.slot ? 'cloth' : asset.accessory ? 'glasses' : key.split('-')[0];
      const hat = kind === 'hat';
      const raw = await load(asset.id);
      const rawCls = classes(raw, kind === 'hair');
      const by = kind === 'glasses' ? 'face' : kind === 'cloth' ? 'head' : 'pants';
      let part;
      try {
        part = align(raw, anchor(raw, rawCls, view, by), anchor(base, baseCls, view, by), w, h);
      } catch (error) {
        throw new Error(`${asset.id}: ${error.message}`);
      }
      const cls = classes(part, kind === 'hair');
      let mask, erase = null;
      if (asset.slot === 'over') {
        mask = overMask(part, cls, w, h, chin - 70, legs + 40);
      } else if (kind === 'cloth') {
        // A top belongs between the chin and the legs; a bottom from the waist down (and a bib up to the chin).
        const rows = asset.slot === 'bottom' ? [waist, h, chin - 10] : [chin, legs, chin - 60];
        ({ mask, erase } = clothMask(part, base, cls, asset.slot, w, h, rows));
      } else {
        const seed = cls.map((c, i) =>
          (hat ? c === GREEN && i < chin * w : kind === 'glasses' ? (c === INK || c === OTHER) && i < chin * w : c === RED) ? 1 : 0);
        mask = partMask(part, base, seed, w, h, hat ? 130 : kind === 'glasses' ? 30 : 16, hat || kind === 'glasses' ? chin : h, kind === 'glasses' ? 1 : 3);
      }
      if (!mask.some(Boolean)) throw new Error(`${asset.id}: nothing found for this part`);
      out.parts[key] = await write(asset.id, part, mask, cls, (c) =>
        asset.slot === 'over' ? null // its own colours, never the player's
        : c === SKIN ? 'skin'
        : hat && c === GREEN ? (asset.fixed ? null : 'cap')
        : kind === 'hair' && c === RED ? 'hair'
        : c === GREEN ? 'shirt' : c === BLUE ? 'pants' : null);
      if (hat && asset.clip !== false) out.parts[key].clip = await clip(asset.id, mask, cls, w, h);
      if (asset.slot === 'ride') {
        // The fist at the front of the reaching arm: the frontmost skin, so a vehicle can put it on its handlebar.
        let front = 0;
        for (let i = 0; i < w * h; i++) if (mask[i] && cls[i] === SKIN) front = Math.max(front, i % w);
        let n = 0, sx = 0, sy = 0;
        for (let i = 0; i < w * h; i++) {
          if (!mask[i] || cls[i] !== SKIN || i % w < front - 30) continue;
          n++; sx += i % w; sy += Math.floor(i / w);
        }
        if (n) out.parts[key].hand = { x: (sx / n) * SCALE, y: (sy / n) * SCALE };
      }
      if (erase) {
        const box = await maskFile(`${asset.id}-erase`, erase, w, h);
        if (box) out.parts[key].erase = box;
      }
      console.log(`ok    ${asset.id}`);
    }
    meta.bodies[body].views[view] = out;
  }
}
await fs.writeFile(path.join(OUT, 'kid.json'), JSON.stringify(meta, null, 1));
console.log('wrote', OUT);
