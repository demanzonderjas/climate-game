// The weather over an island: what it is now, how it changes, and how it looks on the canvas.
// It changes every minute or two. A sick island gets grey, smoggy or too-hot weather more often;
// a healthy one gets more sun. Every island has its own mix (see `weather` in its theme).

export const WEATHERS = ['sun', 'partly', 'cloudy', 'drizzle', 'rain', 'storm', 'snow', 'fog', 'wind', 'smog', 'heat'] as const;
export type Wx = (typeof WEATHERS)[number];

/** How often each kind of weather comes, on the island at its sickest and at its healthiest. */
export type WxMix = { sick: Partial<Record<Wx, number>>; well: Partial<Record<Wx, number>> };

/** The picture for the badge at the top right. */
export const WX_ART: Record<Wx, string> = {
  sun: 'sun',
  partly: 'wx-partly',
  cloudy: 'wx-cloudy',
  drizzle: 'wx-drizzle',
  rain: 'wx-rain',
  storm: 'wx-storm',
  snow: 'wx-snow',
  fog: 'wx-fog',
  wind: 'wx-wind',
  smog: 'wx-smog',
  heat: 'wx-heat',
};

export const WX_DEFAULT: WxMix = {
  sick: { smog: 4, cloudy: 3, drizzle: 1, rain: 2, storm: 1 },
  well: { sun: 4, partly: 4, drizzle: 1.5, rain: 2, wind: 2, fog: 1, storm: 0.5 },
};

/** Seconds a kind of weather lasts, and how long one fades into the next. */
const LASTS = [70, 130] as const;
const FADE = 8;
/**
 * Seconds each weather takes to come in (and go). Rain, storms and snow are slowest: the sky darkens
 * first, then a few drops, then more and more. Fog, smog and wind also build up bit by bit.
 */
const SLOW: Partial<Record<Wx, number>> = { drizzle: 12, rain: 16, storm: 18, snow: 16, fog: 14, smog: 14, wind: 12, heat: 12, cloudy: 10 };

/** How far (0-1) the fade from `from` to `to` is, `since` seconds after the change. Eased at both ends. */
export function fadeOf(from: Wx | null, to: Wx, since: number): number {
  const dur = Math.max(SLOW[to] ?? FADE, from ? (SLOW[from] ?? FADE) : 0);
  const q = Math.min(1, Math.max(0, since / dur));
  return q * q * (3 - 2 * q);
}

/**
 * Rain, storms and fog come much less often than an island's mix says, so most of the time the weather is
 * just ordinary. They never follow themselves; any other weather may simply carry on for another while.
 */
const ROUGH: Partial<Record<Wx, number>> = { rain: 0.35, storm: 0.35, fog: 0.3 };

/**
 * Picks the next weather for an island that is `h` (0-1) healthy; may be `now` again unless it is rough.
 * `asked`: the child tapped the badge for new weather, so it is always another one, and rough weather is as
 * likely as the island's mix says (that is what makes tapping fun).
 */
export function pickWeather(mix: WxMix, h: number, now: Wx | null, asked = false): Wx {
  const weights = WEATHERS.map((k) =>
    k === now && (asked || ROUGH[k])
      ? 0
      : ((mix.sick[k] ?? 0) * (1 - h) + (mix.well[k] ?? 0) * h) * (asked ? 1 : (ROUGH[k] ?? 1)),
  );
  const sum = weights.reduce((a, b) => a + b, 0);
  if (sum <= 0) return now ?? 'sun';
  let r = Math.random() * sum;
  for (let i = 0; i < WEATHERS.length; i++) {
    r -= weights[i];
    if (r <= 0 && weights[i] > 0) return WEATHERS[i];
  }
  return WEATHERS[weights.findIndex((w) => w > 0)];
}

export const lasts = () => LASTS[0] + Math.random() * (LASTS[1] - LASTS[0]);

/** A number from 0 to 1 that is always the same for the same `i`. */
const rnd = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const wrap = (v: number, n: number) => ((v % n) + n) % n;

export type WxScene = {
  ctx: CanvasRenderingContext2D;
  /** Screen size in CSS pixels; the canvas is set to screen space. */
  vw: number;
  vh: number;
  /** How far the camera is, in screen pixels, so rain and clouds stay put in the world as you walk. */
  ox: number;
  oy: number;
  zoom: number;
  t: number;
  /** Draws a picture at a place on the screen, `size` pixels tall. */
  sprite: (id: string, sx: number, sy: number, size: number, alpha: number, rot?: number) => void;
};

/** Draws one kind of weather, at strength `a` (0-1, for fading from one weather to the next). */
export function drawWeather(kind: Wx, a: number, w: WxScene) {
  if (a <= 0.001) return;
  const { ctx, vw, vh, t } = w;
  const area = (vw * vh) / 1e6; // in screen megapixels
  const tint = (rgb: string, alpha: number) => {
    ctx.fillStyle = `rgba(${rgb},${alpha * a})`;
    ctx.fillRect(0, 0, vw, vh);
  };

  switch (kind) {
    case 'sun':
      glow(w, '255,236,150', 0.38 * a);
      break;
    case 'heat':
      tint('255,150,60', 0.1);
      glow(w, '255,170,70', 0.5 * a);
      shimmer(w, a);
      break;
    case 'partly':
      glow(w, '255,236,150', 0.18 * a);
      shadows(w, Math.ceil(3 * a), 0.14 * a);
      break;
    case 'cloudy':
      tint('70,90,120', 0.1);
      shadows(w, Math.ceil(6 * a), 0.16 * a);
      break;
    case 'drizzle':
      // Light rain: just a few drops and hardly any splashes, under a slightly grey sky.
      tint('70,90,120', 0.08);
      shadows(w, Math.ceil(3 * a), 0.1 * a);
      rain(w, Math.round(55 * area * a * a), 0.6 * Math.min(1, 0.35 + a), 0.1);
      break;
    case 'rain':
      tint('50,70,110', 0.17);
      rain(w, Math.round(260 * area * a * a), 0.55 * Math.min(1, 0.35 + a), 0.18);
      break;
    case 'storm':
      tint('28,38,78', 0.28);
      rain(w, Math.round(420 * area * a * a), 0.6 * Math.min(1, 0.35 + a), 0.12 + 0.23 * a);
      if (a > 0.7) flash(w, (a - 0.7) / 0.3);
      break;
    case 'snow':
      tint('215,232,255', 0.12);
      snow(w, Math.round(220 * area * a * a), Math.min(1, 0.35 + a));
      break;
    case 'fog':
      tint('236,241,246', 0.26);
      fog(w, a);
      break;
    case 'wind':
      gusts(w, a);
      break;
    case 'smog':
      tint('125,108,86', 0.16);
      for (let i = 0; i < Math.ceil(6 * a); i++) {
        const span = vw + 500;
        const x = wrap(rnd(i) * span + t * (14 + i * 3) - w.ox * 0.6, span) - 250;
        const y = wrap(rnd(i + 9) * vh - w.oy * 0.6, vh + 200) - 100;
        w.sprite('smoke', x, y, 170 + rnd(i + 3) * 120, 0.22 * a);
      }
      break;
  }
}

/** Warm light from the top right corner, where the sun is. */
function glow(w: WxScene, rgb: string, alpha: number) {
  const { ctx, vw, vh } = w;
  const r = Math.max(vw, vh) * 0.75;
  const g = ctx.createRadialGradient(vw, 0, 0, vw, 0, r);
  g.addColorStop(0, `rgba(${rgb},${alpha})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, vw, vh);
}

/** Wobbly hot air rising. */
function shimmer(w: WxScene, a: number) {
  const { ctx, vw, vh, t } = w;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  const n = Math.round(((vw * vh) / 60000) * a);
  for (let i = 0; i < n; i++) {
    const life = 3 + rnd(i) * 2;
    const q = wrap(t / life + rnd(i + 1), 1);
    const x = wrap(rnd(i + 2) * vw - w.ox, vw);
    const y = vh - q * vh * 0.9;
    ctx.strokeStyle = `rgba(255,240,210,${0.35 * a * Math.sin(q * Math.PI)})`;
    ctx.beginPath();
    for (let k = 0; k <= 6; k++) ctx.lineTo(x + Math.sin(t * 3 + k + i) * 4, y - k * 7);
    ctx.stroke();
  }
}

/** Shadows of clouds sliding over the island. */
function shadows(w: WxScene, n: number, alpha: number) {
  const { ctx, vw, vh, t, zoom } = w;
  for (let i = 0; i < n; i++) {
    const r = (180 + rnd(i) * 160) * zoom;
    const span = vw + r * 4;
    const x = wrap(rnd(i + 4) * span + t * 16 * zoom - w.ox, span) - r * 2;
    const y = wrap(rnd(i + 7) * (vh + r * 2) - w.oy, vh + r * 2) - r;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, 0.55);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, `rgba(30,50,80,${alpha})`);
    g.addColorStop(0.6, `rgba(30,50,80,${alpha * 0.7})`);
    g.addColorStop(1, 'rgba(30,50,80,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

/** Falling rain, slanted by the wind, with little splashes on the ground. */
function rain(w: WxScene, n: number, alpha: number, slant: number) {
  const { ctx, vw, vh, t } = w;
  ctx.lineCap = 'round';
  ctx.lineWidth = 2;
  ctx.strokeStyle = `rgba(215,232,255,${alpha})`;
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const speed = 900 + rnd(i) * 400;
    const len = 16 + rnd(i + 1) * 12;
    const y = wrap(rnd(i + 2) * (vh + 60) + t * speed - w.oy, vh + 60) - 30;
    const x = wrap(rnd(i + 3) * (vw + 80) + y * slant - w.ox, vw + 80) - 40;
    ctx.moveTo(x, y);
    ctx.lineTo(x - len * slant, y - len);
  }
  ctx.stroke();
  // Splashes: rings that open up and fade, each at a new place every time.
  ctx.lineWidth = 1.5;
  for (let i = 0; i < n / 6; i++) {
    const life = 0.45;
    const k = Math.floor(t / life + rnd(i));
    const q = t / life + rnd(i) - k;
    const x = wrap(rnd(i * 31 + k) * vw - w.ox, vw);
    const y = wrap(rnd(i * 17 + k * 3) * vh - w.oy, vh);
    ctx.strokeStyle = `rgba(225,240,255,${alpha * (1 - q)})`;
    ctx.beginPath();
    ctx.ellipse(x, y, 2 + q * 9, 1 + q * 3.5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

/** Now and then the sky lights up for a moment (twice, quickly). Soft, not scary. */
function flash(w: WxScene, a: number) {
  const { ctx, vw, vh, t } = w;
  const every = 9;
  const k = Math.floor(t / every);
  const since = t - k * every - rnd(k) * 4;
  if (since < 0 || since > 0.5) return;
  const f = Math.max(0, 1 - since / 0.12) * 0.32 + Math.max(0, 1 - Math.abs(since - 0.25) / 0.1) * 0.22;
  ctx.fillStyle = `rgba(245,248,255,${f * a})`;
  ctx.fillRect(0, 0, vw, vh);
}

function snow(w: WxScene, n: number, a: number) {
  const { ctx, vw, vh, t } = w;
  ctx.fillStyle = `rgba(255,255,255,${0.9 * a})`;
  ctx.strokeStyle = `rgba(120,150,190,${0.35 * a})`;
  ctx.lineWidth = 1;
  for (let i = 0; i < n; i++) {
    const speed = 35 + rnd(i) * 55;
    const r = 2 + rnd(i + 1) * 3.2;
    const y = wrap(rnd(i + 2) * (vh + 20) + t * speed - w.oy, vh + 20) - 10;
    const x = wrap(rnd(i + 3) * (vw + 40) + Math.sin(t * (0.6 + rnd(i + 4)) + i) * 22 - w.ox, vw + 40) - 20;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}

/** Banks of mist drifting slowly across. */
function fog(w: WxScene, a: number) {
  const { ctx, vw, vh, t, zoom } = w;
  for (let i = 0; i < Math.ceil(7 * a); i++) {
    const r = (260 + rnd(i) * 200) * zoom;
    const span = vw + r * 2;
    const x = wrap(rnd(i + 5) * span + t * (8 + rnd(i + 6) * 8) * zoom - w.ox, span) - r;
    const y = wrap(rnd(i + 8) * (vh + r) - w.oy, vh + r) - r / 2;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1.6, 0.6);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, `rgba(245,248,252,${0.5 * a})`);
    g.addColorStop(1, 'rgba(245,248,252,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

/** Streaks of wind and leaves tumbling along with them. */
function gusts(w: WxScene, a: number) {
  const { ctx, vw, vh, t } = w;
  ctx.lineCap = 'round';
  ctx.lineWidth = 3;
  const lines = Math.round(((vw * vh) / 90000) * a);
  for (let i = 0; i < lines; i++) {
    const life = 1.6 + rnd(i) * 1.2;
    const k = Math.floor(t / life + rnd(i + 1));
    const q = t / life + rnd(i + 1) - k;
    const len = 90 + rnd(i + k) * 110;
    const x0 = wrap(rnd(i * 13 + k) * vw - w.ox, vw) - len / 2 + q * 260;
    const y0 = wrap(rnd(i * 7 + k * 5) * vh - w.oy, vh);
    const head = Math.min(1, q * 2.2);
    const tail = Math.max(0, q * 2.2 - 1.2);
    ctx.strokeStyle = `rgba(255,255,255,${0.55 * a * Math.sin(q * Math.PI)})`;
    ctx.beginPath();
    for (let s = tail; s <= head + 0.001; s += 0.05) {
      const x = x0 + s * len;
      ctx.lineTo(x, y0 + Math.sin(s * 5 + i) * 7);
    }
    ctx.stroke();
  }
  const leaves = Math.round(((vw * vh) / 140000 + 3) * a);
  for (let i = 0; i < leaves; i++) {
    const span = vw + 120;
    const speed = 160 + rnd(i) * 120;
    const x = wrap(rnd(i + 2) * span + t * speed - w.ox, span) - 60;
    const y = wrap(rnd(i + 3) * vh + Math.sin(t * 2 + i) * 30 - w.oy, vh);
    w.sprite('leaf', x, y, 26 + rnd(i + 5) * 12, 0.95 * a, t * (2 + rnd(i) * 3) + i);
  }
}
