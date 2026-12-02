import { useEffect, useState } from 'react';
import { drawKid, faceUrl, kidUrl, RIDE_CRANK, type Look, type Pose } from './draw';

// Everybody in the game as painted, generated parts instead of shapes drawn in code.
// The parts and kid.json come from scripts/art/kid-build.mjs: for two bodies (kid and grown-up) and
// three views (front, side, back) a bald base, every haircut, hat, piece of clothing and glasses.
// Each part has one picture with the colours that never change (outline, eyes, shoes) and a grey
// shading layer per colour that can be chosen; here those layers are tinted to a look and put
// together, once per look and view. Parts load the first time somebody needs them.

type Box = { x: number; y: number; w: number; h: number };
type Part = Box & { tints: Partial<Record<Tint, number>>; clip?: Box; erase?: Box };
/** One view, in pixels of its pictures: the feet, the height from head to shoes, where the legs start, the chin. */
type View = { w: number; h: number; feet: { x: number; y: number }; tall: number; legs: number; chin: number; waist: number; parts: Record<string, Part> };
type Meta = { bodies: Record<Body, { views: Record<ViewName, View> }> };
type Tint = 'skin' | 'shirt' | 'pants' | 'hair' | 'cap';
export type ViewName = 'front' | 'side' | 'back';
export type Body = 'kid' | 'adult';

const ROOT = `${import.meta.env.BASE_URL}art/kid/`;
let meta: Meta | null = null;
let loading: Promise<void> | null = null;
const images = new Map<string, HTMLImageElement>();
const pending = new Set<string>();
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((f) => f());

const file = (body: Body, view: ViewName, name: string, layer = '') =>
  `${body}-${name}${view === 'front' ? '' : `-${view}`}${layer ? `-${layer}` : ''}`;

/** Loads kid.json; the pictures come later, per part (see `need`). */
export function loadDoll(): Promise<void> {
  loading ??= (async () => {
    meta = (await (await fetch(`${ROOT}kid.json`)).json()) as Meta;
    notify();
  })();
  return loading;
}

/** Are all these pictures loaded? If not, they start loading, and everybody hears when they are there. */
function need(files: string[]): boolean {
  let all = true;
  for (const src of files) {
    if (images.has(src)) continue;
    all = false;
    if (pending.has(src)) continue;
    pending.add(src);
    const img = new Image();
    img.onload = () => {
      images.set(src, img);
      pending.delete(src);
      notify();
    };
    img.src = ROOT + src;
  }
  return all;
}

// ---- colour: tinting happens in Lab, so the painted shading keeps its depth in every colour ----
const lin = (c: number) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
function lab(hex: string): [number, number, number] {
  const [R, G, B] = [1, 3, 5].map((i) => lin(parseInt(hex.slice(i, i + 2), 16)));
  const x = f((R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047);
  const y = f(R * 0.2126 + G * 0.7152 + B * 0.0722);
  const z = f((R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
const inv = (t: number) => (t ** 3 > 0.008856 ? t ** 3 : (t - 16 / 116) / 7.787);
const gamma = (c: number) => Math.round(255 * Math.min(1, Math.max(0, c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055)));
function rgb(L: number, A: number, B: number): [number, number, number] {
  const fy = (L + 16) / 116;
  const X = inv(fy + A / 500) * 0.95047, Y = inv(fy), Z = inv(fy - B / 200) * 1.08883;
  return [
    gamma(3.2406 * X - 1.5372 * Y - 0.4986 * Z),
    gamma(-0.9689 * X + 1.8758 * Y + 0.0415 * Z),
    gamma(0.0557 * X - 0.204 * Y + 1.057 * Z),
  ];
}

const canvas = (w: number, h: number) => {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
};

/**
 * A shading layer in `colour`: the key colour's own lightness `ref` becomes the colour's lightness,
 * darker and lighter shading stays darker and lighter (squeezed so black stays black, white white).
 */
function tinted(img: HTMLImageElement, ref: number, colour: string): HTMLCanvasElement {
  const c = canvas(img.width, img.height);
  const ctx = c.getContext('2d')!;
  ctx.drawImage(img, 0, 0);
  const pixels = ctx.getImageData(0, 0, c.width, c.height);
  const d = pixels.data;
  const [Lt, a, b] = lab(colour);
  const table: [number, number, number][] = [];
  for (let v = 0; v < 256; v++) {
    const Lp = (v / 255) * 100;
    const L = Lp > ref ? Lt + ((Lp - ref) * (100 - Lt)) / (100 - ref) : (Lt * Lp) / ref;
    const k = Math.min(1.2, L / Math.max(Lt, 1)); // deep shadows a bit less colourful
    table.push(rgb(L, a * k, b * k));
  }
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    const t = table[d[i]];
    d[i] = t[0];
    d[i + 1] = t[1];
    d[i + 2] = t[2];
  }
  ctx.putImageData(pixels, 0, 0);
  return c;
}

const bodyOf = (look: Look): Body => look.body ?? 'kid';

/** The parts that make up a look, in drawing order. A hat's clip hides the hair under it. */
function partsOf(look: Look, v: View, ride: boolean) {
  const hat = look.cap ? `hat-${look.hat ?? 'cap'}` : null;
  const list: { name: string; under?: string }[] = [{ name: 'base' }];
  for (const name of [look.bottom && `bottom-${look.bottom}`, look.top && `top-${look.top}`, ride && 'ride']) if (name && v.parts[name]) list.push({ name });
  if (look.glasses && v.parts.glasses) list.push({ name: 'glasses' });
  const hair = `hair-${look.cut ?? (look.bun ? 'bun' : 'short')}`;
  if (v.parts[hair]) list.push({ name: hair, under: hat && v.parts[hat]?.clip ? hat : undefined });
  if (hat && v.parts[hat]) list.push({ name: hat });
  return list;
}

const sprites = new Map<string, HTMLCanvasElement>();

/** The whole person in this look, seen from `view`, at the size of the pictures; null while parts load. */
function sprite(look: Look, view: ViewName, ride = false): HTMLCanvasElement | null {
  if (!meta) {
    loadDoll().catch(() => undefined);
    return null;
  }
  const key = `${view}:${ride}:${JSON.stringify(look)}`;
  const cached = sprites.get(key);
  if (cached) return cached;
  const body = bodyOf(look);
  const v = meta.bodies[body]?.views[view];
  if (!v) return null;
  const list = partsOf(look, v, ride);
  const files = list.flatMap(({ name, under }) => {
    const part = v.parts[name];
    return [
      `${file(body, view, name)}.webp`,
      ...Object.keys(part.tints).map((t) => `${file(body, view, name, t)}.png`),
      ...(part.erase ? [`${file(body, view, name, 'erase')}.png`] : []),
      ...(under ? [`${file(body, view, under, 'clip')}.png`] : []),
    ];
  });
  if (!need(files)) return null;

  const out = canvas(v.w, v.h);
  const ctx = out.getContext('2d')!;
  const colours: Record<Tint, string> = { skin: look.skin, shirt: look.shirt, pants: look.pants, hair: look.hair, cap: look.cap ?? '#3fbf63' };
  // Small bits of skin or clothes in other parts use the base's lightness, so they match.
  const base = v.parts.base.tints;
  const refs: Partial<Record<Tint, number>> = { skin: base.skin, shirt: base.shirt, pants: base.pants };
  const draw = (c: CanvasRenderingContext2D, name: string) => {
    const part = v.parts[name];
    c.drawImage(images.get(`${file(body, view, name)}.webp`)!, part.x, part.y);
    for (const [tint, ref] of Object.entries(part.tints) as [Tint, number][]) {
      c.drawImage(tinted(images.get(`${file(body, view, name, tint)}.png`)!, refs[tint] ?? ref, colours[tint]), part.x, part.y);
    }
  };
  for (const { name, under } of list) {
    const part = v.parts[name];
    if (part.erase) {
      // What this piece uncovers goes first: trouser legs where shorts show bare legs.
      ctx.globalCompositeOperation = 'destination-out';
      ctx.drawImage(images.get(`${file(body, view, name, 'erase')}.png`)!, part.erase.x, part.erase.y);
      ctx.globalCompositeOperation = 'source-over';
    }
    if (!under) {
      draw(ctx, name);
      continue;
    }
    // Hair goes on its own sheet first, so the hat can hide what would stick out of it.
    const sheet = canvas(v.w, v.h);
    const hctx = sheet.getContext('2d')!;
    draw(hctx, name);
    const clip = v.parts[under].clip!;
    hctx.globalCompositeOperation = 'destination-out';
    hctx.drawImage(images.get(`${file(body, view, under, 'clip')}.png`)!, clip.x, clip.y);
    ctx.drawImage(sheet, 0, 0);
  }
  sprites.set(key, out);
  return out;
}

const urls = new Map<string, string>();
const remember = (key: string, make: () => HTMLCanvasElement | null): string | null => {
  if (urls.has(key)) return urls.get(key)!;
  const c = make();
  if (!c) return null;
  const url = c.toDataURL();
  urls.set(key, url);
  return url;
};

/** The painted person in this look as a picture, for the wardrobe; null while loading. */
export function dollUrl(look: Look, view: ViewName = 'front'): string | null {
  return remember(`${view}:${JSON.stringify(look)}`, () => {
    const s = sprite(look, view);
    if (!s || !meta) return null;
    // The same frame for every view, just around the person with room for the tallest hat and
    // widest hair, so it does not jump when it turns.
    const v = meta.bodies[bodyOf(look)].views[view];
    const h = v.tall * 1.2;
    const w = v.tall * 0.95;
    const out = canvas(w, h);
    out.getContext('2d')!.drawImage(s, v.feet.x - w / 2, v.feet.y + 6 - h, w, h, 0, 0, w, h);
    return out;
  });
}

/** A round portrait: head and shoulders, with room for the tallest hat. Null while loading. */
export function dollFaceUrl(look: Look): string | null {
  return remember(`face:${JSON.stringify(look)}`, () => {
    const s = sprite(look, 'front');
    if (!s || !meta) return null;
    const v = meta.bodies[bodyOf(look)].views.front;
    const size = (v.feet.y - v.chin) * 1.05;
    const bottom = v.chin + v.tall * 0.12;
    const out = canvas(168, 168);
    out.getContext('2d')!.drawImage(s, v.feet.x - size / 2, bottom - size, size, size, 0, 0, 168, 168);
    return out;
  });
}

/** The clothes on the body, without the head: for the clothes in the wardrobe and the shop. */
export function dollClothesUrl(look: Look): string | null {
  return remember(`clothes:${JSON.stringify(look)}`, () => {
    const s = sprite(look, 'front');
    if (!s || !meta) return null;
    const v = meta.bodies[bodyOf(look)].views.front;
    const top = v.chin - 6;
    const size = v.feet.y + 8 - top;
    const out = canvas(168, 168);
    out.getContext('2d')!.drawImage(s, v.feet.x - size / 2, top, size, size, 0, 0, 168, 168);
    return out;
  });
}

/** For React: renders again whenever more pictures have loaded. */
export function useDollReady(): number {
  const [version, setVersion] = useState(0);
  useEffect(() => {
    const changed = () => setVersion((n) => n + 1);
    listeners.add(changed);
    loadDoll().catch(() => undefined);
    return () => void listeners.delete(changed);
  }, []);
  return version;
}

/** A portrait: painted once its parts are there, the one drawn in code until then. */
export function playerFace(look: Look): string {
  return dollFaceUrl(look) ?? faceUrl(look);
}

/** A whole person as a picture: painted once its parts are there, drawn in code until then. */
export function playerKid(look: Look, view: ViewName = 'front'): string {
  return dollUrl(look, view) ?? kidUrl(look);
}

/** Clothes as a picture: painted once loaded, the whole kid drawn in code until then. */
export function playerClothes(look: Look): string {
  return dollClothesUrl(look) ?? kidUrl(look);
}

// ---- in the world ----

/** How tall people stand in the world, in world units: a kid as tall as the kid drawn in code, a grown-up taller. */
const TALL: Record<Body, number> = { kid: 80, adult: 98 };
const legSheets = new Map<HTMLCanvasElement, { legs: HTMLCanvasElement; far: HTMLCanvasElement }>();

/** The legs of a side view, cut off, and a darker copy for the far leg. */
function legsOf(s: HTMLCanvasElement, v: View) {
  let sheets = legSheets.get(s);
  if (sheets) return sheets;
  const h = v.feet.y + 4 - v.legs;
  const legs = canvas(v.w, h);
  legs.getContext('2d')!.drawImage(s, 0, v.legs, v.w, h, 0, 0, v.w, h);
  const far = canvas(v.w, h);
  const fctx = far.getContext('2d')!;
  fctx.drawImage(legs, 0, 0);
  fctx.globalCompositeOperation = 'source-atop';
  fctx.fillStyle = 'rgba(20,30,60,.28)';
  fctx.fillRect(0, 0, v.w, h);
  sheets = { legs, far };
  legSheets.set(s, sheets);
  return sheets;
}

/** How tall this person stands, in world units (for speech bubbles and names above the head). */
export function dollTall(look: Look): number {
  return TALL[bodyOf(look)];
}

/**
 * Draws the painted person standing at (x, y) and walking in `pose`, like `drawKid`. Returns false
 * (and draws nothing) while its parts are still loading.
 *
 * Riding a bike from the side, (x, y) is the kid's own (0, 0) as in `drawKid`: the hips sit on the
 * saddle 16 units above it, the arm reaches for the handlebar and the legs pedal round `RIDE_CRANK`.
 * Seen from the front or the back the legs just pump up and down.
 */
export function drawDoll(ctx: CanvasRenderingContext2D, x: number, y: number, look: Look, pose: Pose, held?: () => void): boolean {
  const view: ViewName = pose.facing === 'side' ? 'side' : pose.facing === 'up' ? 'back' : 'front';
  const sideRide = !!pose.ride && view === 'side';
  const s = sprite(look, view, sideRide);
  if (!s || !meta) return false;
  const v = meta.bodies[bodyOf(look)].views[view];
  const k = TALL[bodyOf(look)] / v.tall; // world units per picture pixel
  const moving = pose.moving || !!pose.ride;
  const swing = moving ? Math.sin(pose.phase) : 0;
  const bob = pose.ride ? 0 : (moving ? Math.abs(Math.cos(pose.phase)) * 2.5 : Math.sin(pose.time * 2.2) * 0.6) / k;

  ctx.save();
  ctx.translate(x, y);
  if (!pose.ride) {
    ctx.fillStyle = 'rgba(20,40,60,.2)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 18, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (pose.flip) ctx.scale(-1, 1);
  if (sideRide) {
    drawRider(ctx, s, v, k, pose.phase);
    if (held) {
      ctx.translate(16, -27);
      held();
    }
    ctx.restore();
    return true;
  }
  ctx.scale(k, k);
  ctx.translate(-v.feet.x, -v.feet.y);
  const hands = () => {
    // The thing in the hands: at the hands, in front of the body (beside it, walking away).
    ctx.save();
    ctx.translate(v.feet.x, v.feet.y);
    ctx.scale(1 / k, 1 / k);
    ctx.translate(view === 'side' ? 16 : view === 'back' ? 17 : 0, -27 - bob * k);
    held!();
    ctx.restore();
  };
  if (held && view === 'back') hands();

  const legH = v.feet.y + 4 - v.legs;
  if (view === 'side') {
    // Two copies of the legs swing like scissors from the hip; the far one a bit darker.
    const { legs, far } = legsOf(s, v);
    for (const [sheet, dir] of [[far, -1], [legs, 1]] as const) {
      ctx.save();
      ctx.translate(0, v.legs - bob);
      // A shear: the hip stays put, the foot moves forward or back (about 7 world units).
      ctx.transform(1, 0, dir * swing * 0.32, (legH + bob) / legH, 0, 0);
      ctx.drawImage(sheet, 0, 0);
      ctx.restore();
    }
  } else {
    // Each leg is its half of the picture under the hips: the leg you stand on stretches a little
    // with the bob, the other one shortens so its foot comes off the ground.
    for (const side of [-1, 1]) {
      const lift = (Math.max(0, side * swing) * 5) / k;
      const sx = side < 0 ? 0 : v.feet.x;
      const sw = side < 0 ? v.feet.x : v.w - v.feet.x;
      ctx.drawImage(s, sx, v.legs, sw, legH, sx, v.legs - bob, sw, legH + bob - lift);
    }
  }
  // The body above the legs, bobbing.
  ctx.drawImage(s, 0, 0, v.w, v.legs + 1, 0, -bob, v.w, v.legs + 1);
  if (held && view !== 'back') hands();
  ctx.restore();
  return true;
}

/**
 * The rider seen from the side. Each leg is cut in two at the knee (thigh and shin with the shoe)
 * and bends so the foot stays on its pedal: a little two-bone reach from the hip to the pedal.
 * Painted legs are short, so they are drawn a bit longer to reach the pedals of the bike.
 */
function drawRider(ctx: CanvasRenderingContext2D, s: HTMLCanvasElement, v: View, k: number, phase: number) {
  const { legs, far } = legsOf(s, v);
  const legH = v.feet.y + 4 - v.legs;
  const half = legH / 2;
  const hip: [number, number] = [0, -16];
  const reach = 21; // world units per leg segment
  const stretch = reach / (half * k);
  for (const [sheet, offset] of [[far, Math.PI], [legs, 0]] as const) {
    const a = phase * 0.9 + offset;
    const foot: [number, number] = [RIDE_CRANK[0] + Math.cos(a) * 7, RIDE_CRANK[1] + Math.sin(a) * 7];
    const dx = foot[0] - hip[0], dy = foot[1] - hip[1];
    const d = Math.min(reach * 2 - 0.01, Math.hypot(dx, dy));
    // The knee goes forward: the angle at the hip between the line to the foot and the thigh.
    const bend = Math.acos(d / (2 * reach));
    const toFoot = Math.atan2(dy, dx);
    const thigh = toFoot - bend;
    const knee: [number, number] = [hip[0] + Math.cos(thigh) * reach, hip[1] + Math.sin(thigh) * reach];
    const shin = Math.atan2(foot[1] - knee[1], foot[0] - knee[0]);
    // A segment of the leg picture hangs straight down from its top; turn it to point along the leg.
    const segment = (from: [number, number], angle: number, sy: number) => {
      ctx.save();
      ctx.translate(from[0], from[1]);
      ctx.rotate(angle - Math.PI / 2);
      ctx.scale(k * 1.12, k * stretch);
      ctx.drawImage(sheet, 0, sy, v.w, half + 2, -v.feet.x, 0, v.w, half + 2);
      ctx.restore();
    };
    segment(knee, shin, half);
    segment(hip, thigh, 0);
  }
  // The body: its hips (the top of the legs) on the saddle.
  ctx.save();
  ctx.translate(hip[0], hip[1]);
  ctx.scale(k, k);
  ctx.drawImage(s, 0, 0, v.w, v.legs + 1, -v.feet.x, -v.legs, v.w, v.legs + 1);
  ctx.restore();
}

/** Anybody in the world: painted once their parts are there, drawn in code until then. */
export function drawPerson(ctx: CanvasRenderingContext2D, x: number, y: number, look: Look, pose: Pose, held?: () => void) {
  if (!drawDoll(ctx, x, y, look, pose, held)) drawKid(ctx, x, y, look, pose, held);
}

/** Anybody's portrait: painted once their parts are there, drawn in code until then. */
export const faceOf = playerFace;
