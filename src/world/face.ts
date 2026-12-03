import type { Body, ViewName } from './doll';

// Faces that move: blinking, looking at whoever is near, a big grin on meeting somebody, a yawn when
// standing still for long, talking while a speech line is up. No extra pictures: the painted eyes and
// mouth are covered with the skin colour and drawn again in code, in the same ink, over the person
// as painted (see drawDoll). Everybody drawn with drawPerson gets this, the player and everyone else.

export type Eyes = 'open' | 'closed' | 'happy' | 'wide';
export type Mouth = 'smile' | 'grin' | 'o' | 'yawn' | 'talk';
/** `open`: how far a yawn is open, 0 to 1. */
export type Face = { eyes: Eyes; mouth: Mouth; look: [number, number]; blush: boolean; open?: number };
/** What somebody can be made to do for a moment (see `emote`). */
export type Emote = 'joy' | 'wow' | 'talk';

type Eye = { x: number; y: number; rx: number; ry: number };
/** Where the painted eyes and mouth are, in pixels of the sprite (measured from the base pictures in art/kid/). */
type Spots = { eyes: Eye[]; mouth: { x: number; y: number; w: number; h: number }; skin: [number, number]; line: number };
const SPOTS: Record<Body, Partial<Record<ViewName, Spots>>> = {
  kid: {
    front: {
      eyes: [{ x: 214, y: 293.5, rx: 17, ry: 23.5 }, { x: 313, y: 293.5, rx: 17, ry: 23.5 }],
      mouth: { x: 264, y: 338.5, w: 22, h: 6.5 },
      skin: [214, 335],
      line: 5.5,
    },
    side: {
      eyes: [{ x: 336.5, y: 284.5, rx: 15.5, ry: 23.5 }],
      mouth: { x: 356, y: 331, w: 10, h: 5 },
      skin: [330, 322],
      line: 5.5,
    },
  },
  adult: {
    front: {
      eyes: [{ x: 241, y: 206.5, rx: 7, ry: 10.5 }, { x: 286, y: 206.5, rx: 7, ry: 10.5 }],
      mouth: { x: 264, y: 231.5, w: 12, h: 3.5 },
      skin: [241, 226],
      line: 3,
    },
    side: {
      eyes: [{ x: 304, y: 203.5, rx: 6, ry: 10.5 }],
      mouth: { x: 307, y: 235, w: 7, h: 3 },
      skin: [292, 224],
      line: 3,
    },
  },
};

const NEUTRAL = (f: Face) => f.eyes === 'open' && f.mouth === 'smile' && !f.blush && !f.look[0] && !f.look[1];

/** The colours of a sprite's skin and ink, read from the picture once. */
const colours = new WeakMap<HTMLCanvasElement, { skin: string; ink: string }>();
function colourOf(s: HTMLCanvasElement, spots: Spots) {
  let c = colours.get(s);
  if (c) return c;
  const ctx = s.getContext('2d', { willReadFrequently: true })!;
  const [sx, sy] = spots.skin;
  const k = ctx.getImageData(sx, sy, 1, 1).data;
  // The ink: the darkest pixel across the middle of the first eye (its sparkles are white).
  const e = spots.eyes[0];
  const row = ctx.getImageData(Math.round(e.x - e.rx), Math.round(e.y), Math.round(e.rx * 2), 1).data;
  let best = 765;
  let ink = '#1c2150';
  for (let i = 0; i < row.length; i += 4) {
    const sum = row[i] + row[i + 1] + row[i + 2];
    if (row[i + 3] > 200 && sum < best) {
      best = sum;
      ink = `rgb(${row[i]},${row[i + 1]},${row[i + 2]})`;
    }
  }
  c = { skin: `rgb(${k[0]},${k[1]},${k[2]})`, ink };
  colours.set(s, c);
  return c;
}

/**
 * Draws `face` over a sprite that was just drawn, in its own pixels (the transform of drawDoll, the
 * body already moved up by `bob`). `glasses` draws the glasses part on top again, if the person wears them.
 */
export function drawFace(ctx: CanvasRenderingContext2D, s: HTMLCanvasElement, body: Body, view: ViewName, face: Face, bob: number, time: number, glasses?: () => void) {
  if (NEUTRAL(face)) return;
  const spots = SPOTS[body]?.[view];
  if (!spots) return;
  const { skin, ink } = colourOf(s, spots);
  const lw = spots.line;
  ctx.save();
  ctx.translate(0, -bob);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = lw;
  ctx.strokeStyle = ink;

  if (face.blush) {
    ctx.fillStyle = 'rgba(255,120,130,.35)';
    for (const e of spots.eyes) {
      const out = view === 'side' ? -0.9 : e.x < spots.mouth.x ? -0.55 : 0.55;
      ctx.beginPath();
      ctx.ellipse(e.x + out * e.rx, e.y + e.ry * 1.45, e.rx * 0.75, e.ry * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (face.eyes !== 'open' || face.look[0] || face.look[1]) {
    for (const e of spots.eyes) {
      ctx.fillStyle = skin;
      ctx.beginPath();
      ctx.ellipse(e.x, e.y, e.rx + lw * 0.7, e.ry + lw * 0.7, 0, 0, Math.PI * 2);
      ctx.fill();
      if (face.eyes === 'closed') {
        ctx.beginPath();
        ctx.moveTo(e.x - e.rx, e.y + e.ry * 0.15);
        ctx.quadraticCurveTo(e.x, e.y + e.ry * 0.75, e.x + e.rx, e.y + e.ry * 0.15);
        ctx.stroke();
      } else if (face.eyes === 'happy') {
        ctx.beginPath();
        ctx.moveTo(e.x - e.rx, e.y + e.ry * 0.3);
        ctx.quadraticCurveTo(e.x, e.y - e.ry * 0.85, e.x + e.rx, e.y + e.ry * 0.3);
        ctx.stroke();
      } else {
        const g = face.eyes === 'wide' ? 1.14 : 1;
        const x = e.x + face.look[0] * e.rx * 0.3;
        const y = e.y + face.look[1] * e.ry * 0.15;
        ctx.fillStyle = ink;
        ctx.beginPath();
        ctx.ellipse(x, y, e.rx * g, e.ry * g, 0, 0, Math.PI * 2);
        ctx.fill();
        // The shine: a big round one up and a little star-like one down, as painted.
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.ellipse(x + e.rx * 0.28 * g, y - e.ry * 0.38 * g, e.rx * 0.3 * g, e.ry * 0.24 * g, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x - e.rx * 0.38 * g, y + e.ry * 0.3 * g, e.rx * 0.13 * g, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  let mouth = face.mouth;
  if (mouth === 'talk') mouth = Math.sin(time * 15) + Math.sin(time * 9.3) > 0.3 ? 'o' : Math.sin(time * 6.1) > 0 ? 'grin' : 'smile';
  if (mouth !== 'smile') {
    const m = spots.mouth;
    const side = view === 'side';
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.ellipse(side ? m.x - 2 : m.x, m.y, m.w + lw * 0.6, m.h + lw * 1.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = ink;
    ctx.beginPath();
    if (mouth === 'grin') {
      // An open laugh: a straight top and a round bottom, the tongue in it.
      const w = side ? m.w * 0.9 : m.w * 0.95;
      const top = m.y - m.h * 0.6;
      const left = side ? m.x - w : m.x - w;
      const right = side ? m.x + w * 0.9 : m.x + w;
      ctx.moveTo(left, top);
      ctx.lineTo(right, top - (side ? m.h * 0.4 : 0));
      ctx.quadraticCurveTo(right - w * 0.1, m.y + m.w * 0.95, (left + right) / 2, m.y + m.w * 0.85);
      ctx.quadraticCurveTo(left + w * 0.05, m.y + m.w * 0.8, left, top);
      ctx.closePath();
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.fillStyle = '#e8606e';
      ctx.beginPath();
      ctx.ellipse((left + right) / 2, m.y + m.w * 0.85, w * 0.6, m.w * 0.38, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else {
      // A little "oh" (surprised, or a word), or a big yawn.
      const big = mouth === 'yawn' ? face.open ?? 1 : 0;
      const rx = m.w * (0.3 + 0.25 * big);
      const ry = m.w * (0.36 + 0.75 * big);
      const x = side ? m.x - 1 : m.x;
      const y = m.y + ry * (0.2 + 0.3 * big);
      ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#b8404e';
      ctx.beginPath();
      ctx.ellipse(x, y + ry * 0.35, rx * 0.6, ry * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  if (glasses && (face.eyes !== 'open' || face.look[0] || face.look[1])) glasses();
}

// ---- what a face does: one little life for everybody, by their look ----

type Life = {
  /** Where this person was last drawn: on which canvas, its world position, when. */
  canvas: HTMLCanvasElement | OffscreenCanvas | null;
  x: number;
  y: number;
  at: number;
  /** Since when they are seen without a break: people who were already there when a scene began do not greet. */
  since: number;
  /** Seed, so not everybody blinks at once. */
  seed: number;
  nextBlink: number;
  blinkUntil: number;
  glance: [number, number];
  glanceUntil: number;
  nextGlance: number;
  stillSince: number;
  movingSince: number;
  nextYawn: number;
  yawnUntil: number;
  emote: Emote | null;
  emoteUntil: number;
  lastMeet: number;
  /** When they last met somebody: the first moment of the greeting is an "oh!". */
  meetAt: number;
  /** The people this one is near at the moment. */
  near: Set<string>;
};

const lives = new Map<string, Life>();
const now = () => performance.now() / 1000;
const rand = (life: Life) => {
  // A small random of its own per person (mulberry32).
  let t = (life.seed += 0x6d2b79f5);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const hash = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
};

function lifeOf(key: string): Life {
  let life = lives.get(key);
  if (life) return life;
  const t = now();
  life = {
    canvas: null, x: 0, y: 0, at: 0, since: t, seed: hash(key), nextBlink: 0, blinkUntil: 0, glance: [0, 0], glanceUntil: 0, nextGlance: 0,
    stillSince: t, movingSince: t, nextYawn: 0, yawnUntil: 0, emote: null, emoteUntil: 0, lastMeet: -99, meetAt: -99, near: new Set(),
  };
  life.nextBlink = t + 1 + rand(life) * 3;
  life.nextGlance = t + 2 + rand(life) * 4;
  life.nextYawn = t + 20 + rand(life) * 25;
  lives.set(key, life);
  return life;
}

/** Makes somebody in this look laugh (`joy`), be amazed (`wow`) or talk for `seconds`. */
export function emote(key: string, kind: Emote, seconds: number) {
  const life = lifeOf(key);
  const t = now();
  life.emote = kind;
  life.emoteUntil = t + seconds;
  if (kind !== 'joy') life.meetAt = -99;
}

/** Near enough to look at each other, in world units; meeting is coming nearer than MEET after being further than APART. */
const LOOK = 150;
const MEET = 85;
const APART = 130;

/**
 * The face of the person in this look, drawn now at world (x, y) with the transform of `ctx`.
 * Also notes where they are, so the people around can look at them and greet them.
 */
export function faceNow(ctx: CanvasRenderingContext2D, key: string, x: number, y: number, moving: boolean, ride: boolean, facing: 'down' | 'up' | 'side'): Face {
  const t = now();
  const life = lifeOf(key);
  const m = ctx.getTransform();
  const scale = Math.hypot(m.a, m.b) || 1;
  // A position the same for everybody on this canvas whatever transform they were drawn with, in world units.
  const wx = (m.a * x + m.c * y + m.e) / scale;
  const wy = (m.b * x + m.d * y + m.f) / scale;
  // Somebody not seen for a while starts fresh: a new scene, not a meeting.
  const fresh = t - life.at > 0.5 || life.canvas !== ctx.canvas;
  if (fresh) life.since = t;
  life.canvas = ctx.canvas;
  life.x = wx;
  life.y = wy;
  life.at = t;
  if (moving || ride) life.stillSince = t;
  else life.movingSince = t;

  // Who is around: the nearest one to look at, and anybody who just came near to greet.
  let nearest: Life | null = null;
  let best = LOOK;
  for (const [other, o] of lives) {
    if (o === life) continue;
    if (t - o.at > 60) {
      lives.delete(other);
      continue;
    }
    if (o.canvas !== ctx.canvas || t - o.at > 0.25) {
      life.near.delete(other);
      continue;
    }
    const d = Math.hypot(o.x - wx, o.y - wy);
    if (d < best) {
      best = d;
      nearest = o;
    }
    if (d < MEET && !life.near.has(other)) {
      life.near.add(other);
      if (t - life.since > 0.6 && t - o.since > 0.6 && t - life.lastMeet > 8) {
        life.lastMeet = t;
        // An "oh!" first, then the laugh (see below).
        emote(key, 'joy', 1.9);
        life.meetAt = t;
      }
    } else if (d > APART) life.near.delete(other);
  }

  const face: Face = { eyes: 'open', mouth: 'smile', look: [0, 0], blush: false };

  // Looking: at the nearest person, else now and then somewhere else for a moment.
  if (nearest) {
    const dx = nearest.x - wx;
    const dy = nearest.y - wy;
    const d = Math.hypot(dx, dy) || 1;
    face.look = [dx / d, Math.max(-0.6, Math.min(0.8, dy / d))];
  } else {
    if (t > life.nextGlance) {
      const a = rand(life) * Math.PI * 2;
      life.glance = [Math.cos(a), Math.sin(a) * 0.6];
      life.glanceUntil = t + 0.8 + rand(life) * 1.2;
      life.nextGlance = life.glanceUntil + 2.5 + rand(life) * 5;
    }
    if (t < life.glanceUntil && !moving) face.look = life.glance;
  }
  // Seen from the side the eye looks where the head points; from the back there is no face.
  if (facing !== 'down') face.look = [0, 0];

  // Blinking, sometimes twice.
  if (t > life.nextBlink) {
    life.blinkUntil = t + 0.13;
    life.nextBlink = t + (rand(life) < 0.2 ? 0.28 : 2.2 + rand(life) * 3.5);
  }
  if (t < life.blinkUntil) face.eyes = 'closed';

  // Riding a bike is fun; walking a long way now and then too.
  if (ride) face.mouth = 'grin';
  else if (moving && t - life.movingSince > 2 && Math.sin(t * 0.7 + (life.seed % 100)) > 0.75) face.mouth = 'grin';

  // Standing still for long: a yawn now and then.
  if (!moving && !ride && t - life.stillSince > 7 && t > life.nextYawn && !nearest) {
    life.yawnUntil = t + 1.7;
    life.nextYawn = t + 25 + rand(life) * 30;
  }
  if (t < life.yawnUntil) {
    if (moving || nearest) life.yawnUntil = 0;
    else {
      face.mouth = 'yawn';
      face.eyes = 'closed';
      face.open = Math.sin((1 - (life.yawnUntil - t) / 1.7) * Math.PI) ** 0.6;
    }
  }

  // Something that happened: greeting, a cheer, talking.
  if (life.emote && t < life.emoteUntil) {
    if (life.emote === 'talk') face.mouth = 'talk';
    else if (life.emote === 'wow' || t - life.meetAt < 0.35) {
      face.eyes = t < life.blinkUntil ? 'closed' : 'wide';
      face.mouth = 'o';
    } else {
      face.eyes = 'happy';
      face.mouth = 'grin';
      face.blush = true;
    }
  }
  return face;
}
