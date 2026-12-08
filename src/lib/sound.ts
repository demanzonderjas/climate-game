import { loadProgress } from '../state/progress';

// Synthesised sound effects, so the app needs no audio files: every sound is built from little tones,
// bursts of noise and (for the animals) a buzzing "voice" pushed through a filter. The sounds of the
// islands themselves (the sea, the wind, the birds) are in ambience.ts; both play through the same
// output (see `audio`).
//
// Three ways to make a sound:
//   play('knock')            one short sound, from the list in SOUNDS below
//   voice('koe')             the call of an animal, by its picture
//   hold('engine', 0.8)      a sound that goes on (a tractor, radio static) for as long as it is asked for

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
// The choice is remembered, so a muted game is silent from the very first screen.
let enabled = loadProgress().sound;
// Signing up (choosing a player, the age, the title and the first clothes) is quiet: the sound starts once
// the player is in the world (`soundFromNowOn`).
let waiting = true;
const watchers: ((on: boolean) => void)[] = [];
const tellAll = () => {
  for (const tell of watchers) tell(soundEnabled());
};

export function setSoundEnabled(value: boolean) {
  enabled = value;
  tellAll();
}

/** True: the player is in the world and sounds may be heard. False: back to the quiet of signing up. */
export function soundFromNowOn(value: boolean) {
  if (waiting === !value) return;
  waiting = !value;
  tellAll();
}

export const soundEnabled = () => enabled && !waiting;

/** Tells when the sound is switched on or off. */
export function onSoundToggle(tell: (on: boolean) => void) {
  watchers.push(tell);
}

/**
 * The one audio context, and where every sound goes: a master volume with a limiter behind it, so many
 * sounds at once (the bell is 32 little tones) never crackle. Null where there is no audio at all.
 */
export function audio(): { ac: AudioContext; out: AudioNode } | null {
  try {
    if (!ctx) {
      ctx = new AudioContext();
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -14;
      limiter.knee.value = 10;
      limiter.ratio.value = 8;
      limiter.attack.value = 0.003;
      limiter.release.value = 0.2;
      master = ctx.createGain();
      master.gain.value = 0.9;
      master.connect(limiter).connect(ctx.destination);
    }
    return { ac: ctx, out: master! };
  } catch {
    return null;
  }
}

// ---------- what sounds are made of ----------

/** Where and when one sound is made: `rate` shifts its pitch, `dur` is how long it lasts (for sounds that can stretch). */
type Kit = { ac: BaseAudioContext; into: AudioNode; t0: number; rate: number; dur: number };
type Recipe = (k: Kit) => void;

const rnd = (from: number, to: number) => from + Math.random() * (to - from);

// ---------- recordings ----------
// A few sounds are real recordings (CC0, in public/sounds), where a synthesised one never sounds right.
// Each is loaded once per audio context; until it is there, the recipe plays its synthesised stand-in.

/** The recordings: their file. Car horn: BigSoundBank #0258 "Recent Car Horn #2", CC0. */
const RECORDINGS = { 'car-horn': '/sounds/car-horn.mp3' } as const;
type Recording = keyof typeof RECORDINGS;

const loaded = new WeakMap<BaseAudioContext, Map<Recording, AudioBuffer | 'loading' | 'failed'>>();

function recording(ac: BaseAudioContext, name: Recording): AudioBuffer | null {
  let mine = loaded.get(ac);
  if (!mine) loaded.set(ac, (mine = new Map()));
  const got = mine.get(name);
  if (got instanceof AudioBuffer) return got;
  if (!got) {
    mine.set(name, 'loading');
    fetch(RECORDINGS[name])
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .then((data) => ac.decodeAudioData(data))
      .then((buf) => mine.set(name, buf), () => mine.set(name, 'failed'));
  }
  return null;
}

/** Loads the recordings ahead, so the first time one is needed it is already there. */
export function preloadRecordings() {
  const ac = audio()?.ac;
  if (ac) for (const name of Object.keys(RECORDINGS) as Recording[]) recording(ac, name);
}

/**
 * A piece of a recording: from `from` seconds, `len` long, ending in a short fade. False when the
 * recording is not loaded (yet), so the recipe can play its stand-in.
 */
function sample(k: Kit, name: Recording, at: number, from: number, len: number, vol = 1): boolean {
  const buf = recording(k.ac, name);
  if (!buf) return false;
  const src = k.ac.createBufferSource();
  src.buffer = buf;
  src.playbackRate.value = k.rate;
  const gain = k.ac.createGain();
  const t = k.t0 + at;
  const real = len / k.rate;
  const fade = Math.min(0.06, real * 0.3);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.setValueAtTime(vol, t + real - fade);
  gain.gain.linearRampToValueAtTime(0.0001, t + real);
  src.connect(gain).connect(k.into);
  src.start(t, from, len);
  src.stop(t + real + 0.02);
  return true;
}

/** A tone; with `to` it glides there. */
function tone(k: Kit, freq: number, at: number, dur: number, type: OscillatorType = 'sine', vol = 0.12, to?: number, attack = 0.015) {
  const { ac } = k;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  const t = k.t0 + at;
  osc.type = type;
  osc.frequency.setValueAtTime(freq * k.rate, t);
  if (to) osc.frequency.exponentialRampToValueAtTime(to * k.rate, t + dur);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(vol, t + Math.min(attack, dur * 0.3));
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(k.into);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

const grains = new WeakMap<BaseAudioContext, AudioBuffer>();
/** Two seconds of plain noise: the stuff water, wind, rustling and crunching are made of. */
function grain(ac: BaseAudioContext): AudioBuffer {
  let buf = grains.get(ac);
  if (!buf) {
    buf = ac.createBuffer(1, Math.floor(ac.sampleRate * 2), ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    grains.set(ac, buf);
  }
  return buf;
}

type Hiss = { to?: number; q?: number; kind?: BiquadFilterType; attack?: number };
/** A burst of noise through a filter at `freq` hertz; with `to` the filter slides there. */
function hiss(k: Kit, at: number, dur: number, freq: number, vol: number, o: Hiss = {}) {
  const { ac } = k;
  const t = k.t0 + at;
  const src = ac.createBufferSource();
  src.buffer = grain(ac);
  src.loop = true;
  const filter = ac.createBiquadFilter();
  filter.type = o.kind ?? 'bandpass';
  filter.Q.value = o.q ?? 0.9;
  filter.frequency.setValueAtTime(freq * k.rate, t);
  if (o.to) filter.frequency.exponentialRampToValueAtTime(o.to * k.rate, t + dur);
  const gain = ac.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(vol, t + Math.min(o.attack ?? 0.008, dur * 0.4));
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter).connect(gain).connect(k.into);
  src.start(t, Math.random());
  src.stop(t + dur + 0.02);
}

type Cry = { type?: OscillatorType; vol?: number; q?: number; trem?: number; depth?: number; breath?: number; attack?: number };
/**
 * The voice of an animal: a buzzing tone that follows `pitch` (a few points, spread evenly over the
 * call), shaped by a mouth (a filter that moves from `mouth[0]` to `mouth[1]` hertz). `trem` makes it
 * tremble that many times a second (a sheep, a frog), `breath` adds air (a bark, a grunt).
 */
function cry(k: Kit, at: number, dur: number, pitch: number[], mouth: [number, number], o: Cry = {}) {
  const { ac } = k;
  const t = k.t0 + at;
  const osc = ac.createOscillator();
  osc.type = o.type ?? 'sawtooth';
  osc.frequency.setValueAtTime(pitch[0] * k.rate, t);
  for (let i = 1; i < pitch.length; i++) osc.frequency.linearRampToValueAtTime(pitch[i] * k.rate, t + (dur * i) / (pitch.length - 1));
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.value = o.q ?? 3;
  filter.frequency.setValueAtTime(mouth[0] * k.rate, t);
  filter.frequency.linearRampToValueAtTime(mouth[1] * k.rate, t + dur);
  const gain = ac.createGain();
  const vol = o.vol ?? 0.1;
  const attack = Math.min(o.attack ?? 0.02, dur * 0.3);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(vol, t + attack);
  gain.gain.setValueAtTime(vol, t + dur * 0.7);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(filter);
  if (o.breath) {
    const air = ac.createBufferSource();
    air.buffer = grain(ac);
    air.loop = true;
    const level = ac.createGain();
    level.gain.value = o.breath;
    air.connect(level).connect(filter);
    air.start(t, Math.random());
    air.stop(t + dur + 0.02);
  }
  let last: AudioNode = filter;
  if (o.trem) {
    const depth = o.depth ?? 0.6;
    const shake = ac.createGain();
    shake.gain.value = 1 - depth / 2;
    const lfo = ac.createOscillator();
    lfo.frequency.value = o.trem;
    const by = ac.createGain();
    by.gain.value = depth / 2;
    lfo.connect(by).connect(shake.gain);
    lfo.start(t);
    lfo.stop(t + dur + 0.02);
    filter.connect(shake);
    last = shake;
  }
  last.connect(gain).connect(k.into);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

/**
 * Something hard is struck and rings: metal, glass. A few overtones that are not in tune with each
 * other (that is what makes it sound like metal), starting at once and dying away, the high ones first.
 */
function ring(k: Kit, at: number, freq: number, loud: number, long = 0.55) {
  const { ac } = k;
  const t = k.t0 + at;
  const all = ac.createGain();
  all.gain.value = 0.05 * loud;
  all.connect(k.into);
  for (const [ratio, level, part] of [[1, 1, 1], [2.41, 0.5, 0.64], [3.86, 0.28, 0.36], [5.4, 0.12, 0.22]]) {
    const f = freq * ratio * k.rate;
    if (f > 16000) continue;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    const len = long * part;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f, t);
    // A tiny wobble, as a real bell has.
    osc.frequency.linearRampToValueAtTime(f * 0.997, t + len);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(level, t + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + len);
    osc.connect(gain).connect(all);
    osc.start(t);
    osc.stop(t + len + 0.02);
  }
}

/** Water: a short hiss of noise that falls in pitch, with a little plop under it. */
function splash(k: Kit, loud: number) {
  hiss(k, 0, 0.45, 1800, 0.16 * loud, { to: 500, attack: 0.02 });
  tone(k, 420, 0, 0.14, 'sine', 0.1 * loud, 120, 0.01);
}

/** A few chirps that go up: any small bird. */
function chirps(k: Kit, freq: number, n: number, vol = 0.07) {
  for (let i = 0; i < n; i++) tone(k, freq, i * 0.12, 0.08, 'sine', vol, freq * 1.28, 0.01);
}

/** Blub, blub: bubbles rising. */
function bubbles(k: Kit, n: number, vol = 0.07) {
  let at = 0;
  for (let i = 0; i < n; i++) {
    const f = rnd(380, 680);
    tone(k, f, at, 0.08, 'sine', vol, f * 2.2, 0.01);
    at += rnd(0.09, 0.16);
  }
}

// ---------- the sounds ----------

const SOUNDS = {
  // --- buttons and answers ---
  tap: (k) => tone(k, 520, 0, 0.07, 'triangle', 0.08),
  flip: (k) => tone(k, 380, 0, 0.06, 'triangle', 0.07),
  good: (k) => {
    tone(k, 660, 0, 0.1, 'triangle');
    tone(k, 880, 0.08, 0.16, 'triangle');
  },
  bad: (k) => {
    tone(k, 220, 0, 0.16, 'sine', 0.14);
    tone(k, 175, 0.1, 0.22, 'sine', 0.14);
  },
  win: (k) => [523, 659, 784, 1047].forEach((f, i) => tone(k, f, i * 0.11, 0.22, 'triangle')),
  /** "Not yet": a soft uh-uh, for a hint rather than a mistake. */
  hmm: (k) => {
    tone(k, 392, 0, 0.11, 'sine', 0.09);
    tone(k, 330, 0.12, 0.17, 'sine', 0.09);
  },
  /** Somebody says something: a few babbling syllables. `rate` is how high their voice is. */
  talk: (k) => {
    for (let i = 0; i < 3; i++) tone(k, 300 * rnd(0.85, 1.3), i * 0.075, 0.06, 'triangle', 0.05);
  },
  /** Climate points. */
  coin: (k) => {
    tone(k, 1568, 0, 0.05, 'triangle', 0.06);
    tone(k, 2093, 0.045, 0.13, 'triangle', 0.06);
  },
  /** One star lighting up. */
  star: (k) => ring(k, 0, 1760, 0.8, 0.5),
  /** The island got healthier: a little run of notes going up. */
  chime: (k) => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(k, f, i * 0.09, 0.32, 'sine', 0.06)),
  /** Glitter: something special comes out of a box. */
  sparkle: (k) => [2093, 2637, 3136, 2349, 3520, 2794].forEach((f, i) => tone(k, f, i * 0.06, 0.16, 'sine', 0.035)),
  pop: (k) => {
    tone(k, 400, 0, 0.06, 'sine', 0.12, 950, 0.005);
    hiss(k, 0, 0.03, 2500, 0.05);
  },
  whoosh: (k) => hiss(k, 0, 0.28, 600, 0.14, { to: 2400, q: 0.8, attack: 0.08 }),
  /** Vanishing in a puff. */
  poof: (k) => hiss(k, 0, 0.3, 900, 0.2, { to: 250, kind: 'lowpass', attack: 0.02 }),
  /** A hop into the air. */
  jump: (k) => tone(k, 300, 0, 0.14, 'sine', 0.08, 620),
  /** A page of a book is turned. */
  page: (k) => {
    hiss(k, 0, 0.16, 2500, 0.1, { to: 4500, q: 0.7, attack: 0.03 });
    hiss(k, 0.06, 0.1, 1800, 0.06, { q: 0.7 });
  },
  /** A pencil writes. */
  write: (k) => {
    for (let i = 0; i < 3; i++) hiss(k, i * 0.07, 0.05, 3600, 0.1, { q: 2, to: 3000 });
  },
  /** Counting down: three of these, then `beep-go`. */
  beep: (k) => tone(k, 660, 0, 0.14, 'square', 0.035),
  'beep-go': (k) => {
    tone(k, 990, 0, 0.42, 'square', 0.035);
    tone(k, 1320, 0, 0.42, 'sine', 0.04);
  },
  /** A crowd cheering. */
  cheer: (k) => {
    hiss(k, 0, 1.6, 900, 0.1, { to: 1500, q: 0.5, attack: 0.3 });
    hiss(k, 0.1, 1.4, 2400, 0.04, { q: 0.6, attack: 0.3 });
    tone(k, 1800, 0.3, 0.25, 'sine', 0.025, 2500);
    tone(k, 2000, 0.75, 0.3, 'sine', 0.025, 2700);
  },

  // --- feet ---
  'step-grass': (k) => hiss(k, 0, 0.07, 2600, 0.06, { q: 0.6 }),
  'step-sand': (k) => hiss(k, 0, 0.09, 1400, 0.065, { q: 0.5 }),
  'step-wood': (k) => {
    tone(k, 280, 0, 0.06, 'triangle', 0.05, 180, 0.004);
    hiss(k, 0, 0.02, 1800, 0.04);
  },
  'step-stone': (k) => {
    hiss(k, 0, 0.03, 2200, 0.05);
    tone(k, 320, 0, 0.03, 'triangle', 0.03, 240, 0.003);
  },
  'step-snow': (k) => {
    hiss(k, 0, 0.11, 1100, 0.11, { to: 700, q: 1.2 });
    hiss(k, 0.02, 0.06, 3000, 0.04);
  },
  'step-ice': (k) => {
    hiss(k, 0, 0.025, 3200, 0.035);
    tone(k, 320, 0, 0.03, 'triangle', 0.025, 240, 0.003);
  },
  'step-water': (k) => {
    hiss(k, 0, 0.14, 1500, 0.08, { to: 700 });
    tone(k, 500, 0, 0.07, 'sine', 0.03, 250);
  },

  // --- things in your hands ---
  /** Paper, leaves, a bag of seeds. */
  rustle: (k) => {
    hiss(k, 0, 0.05, 4000, 0.1);
    hiss(k, 0.05, 0.06, 3200, 0.1);
    hiss(k, 0.11, 0.05, 4500, 0.08);
  },
  /** Glass: a bottle, a jar. */
  clink: (k) => {
    ring(k, 0, 2600, 0.8, 0.25);
    tone(k, 3100, 0.01, 0.08, 'sine', 0.03);
  },
  /** Metal: a can, a tool, a bucket. */
  clank: (k) => {
    ring(k, 0, 900, 0.7, 0.3);
    hiss(k, 0, 0.02, 3000, 0.05);
  },
  /** Something heavy or soft lands: a crate, a sack, fruit in the grass. */
  thud: (k) => {
    tone(k, 110, 0, 0.12, 'sine', 0.12, 60, 0.005);
    tone(k, 260, 0, 0.07, 'triangle', 0.05, 130, 0.004);
    hiss(k, 0, 0.03, 700, 0.07, { kind: 'lowpass' });
  },
  /** Something wet or soft: peels, compost, a wet net. */
  squish: (k) => {
    hiss(k, 0, 0.14, 700, 0.16, { to: 300, q: 2, attack: 0.02 });
    tone(k, 260, 0, 0.1, 'sine', 0.05, 140);
  },
  /** Something small and hard: an egg, a nut, a pebble. */
  tok: (k) => tone(k, 900, 0, 0.035, 'sine', 0.08, 700, 0.003),
  /** Pulled out of the ground or off a branch. */
  pluck: (k) => {
    tone(k, 180, 0, 0.09, 'triangle', 0.08, 420, 0.005);
    hiss(k, 0, 0.06, 1200, 0.05);
  },

  // --- work ---
  /** A shovel goes into the earth. */
  dig: (k) => {
    hiss(k, 0, 0.16, 1100, 0.13, { to: 350, q: 1 });
    tone(k, 95, 0, 0.1, 'sine', 0.12, 55, 0.005);
    hiss(k, 0.14, 0.12, 2500, 0.03);
  },
  /** Water pours out for `dur` seconds (one second if not said). */
  pour: (k) => {
    const d = k.dur || 1;
    hiss(k, 0, d, 2200, 0.1, { to: 1700, q: 0.9, attack: 0.1 });
    for (let at = 0.05; at < d - 0.1; at += rnd(0.06, 0.11)) {
      const f = rnd(500, 1100);
      tone(k, f, at, 0.05, 'sine', 0.035, f * 1.6, 0.008);
    }
  },
  /** Glug glug: a can or bucket fills up, higher and higher. */
  gurgle: (k) => {
    [240, 290, 350, 430].forEach((f, i) => tone(k, f, i * 0.14, 0.09, 'sine', 0.09, f * 1.9, 0.01));
    hiss(k, 0, 0.6, 900, 0.03, { q: 0.7, attack: 0.05 });
  },
  /** A wrench or ratchet turning, for `dur` seconds. */
  ratchet: (k) => {
    for (let at = 0; at < (k.dur || 0.6); at += 0.085) {
      hiss(k, at, 0.012, 3200, 0.1);
      tone(k, 1400, at, 0.015, 'square', 0.03, undefined, 0.002);
    }
  },
  /** Shaking something out: seeds from a bag, bugs from a jar. */
  rattle: (k) => {
    let at = 0;
    for (let i = 0; i < 7; i++) {
      hiss(k, at, 0.02, rnd(4200, 5600), 0.1);
      at += rnd(0.03, 0.07);
    }
  },
  /** One sweep of a broom. */
  sweep: (k) => hiss(k, 0, 0.24, 2500, 0.11, { to: 4200, q: 0.6, attack: 0.05 }),
  /** Scissors. */
  snip: (k) => {
    ring(k, 0, 3800, 0.7, 0.06);
    ring(k, 0.07, 4300, 0.6, 0.06);
    hiss(k, 0, 0.015, 6000, 0.07);
  },
  /** One push of a bicycle pump. */
  pump: (k) => hiss(k, 0, 0.28, 1500, 0.15, { to: 3500, q: 1.5, attack: 0.04 }),
  /** A heavy lever or handle is pulled. */
  clunk: (k) => {
    tone(k, 160, 0, 0.1, 'triangle', 0.14, 70, 0.004);
    ring(k, 0, 620, 0.4, 0.12);
    hiss(k, 0, 0.02, 2000, 0.06);
  },
  hammer: (k) => {
    hiss(k, 0, 0.015, 2500, 0.1);
    tone(k, 300, 0, 0.05, 'triangle', 0.1, 200, 0.003);
  },
  /** A switch, a button, a buckle. */
  click: (k) => {
    hiss(k, 0, 0.008, 4500, 0.09, { attack: 0.001 });
    tone(k, 1900, 0, 0.012, 'square', 0.03, undefined, 0.002);
  },
  /** A plug goes into its socket. */
  plug: (k) => {
    hiss(k, 0, 0.008, 4500, 0.09, { attack: 0.001 });
    tone(k, 120, 0.01, 0.08, 'sine', 0.1, 80, 0.004);
  },
  /** Electricity. */
  zap: (k) => {
    cry(k, 0, 0.22, [110, 110], [2400, 3600], { vol: 0.16, q: 2, trem: 55, depth: 0.9 });
    hiss(k, 0, 0.2, 5000, 0.05, { q: 3 });
  },
  /** A machine winds down and stops. */
  'power-down': (k) => {
    tone(k, 220, 0, 1.1, 'sawtooth', 0.04, 45);
    tone(k, 110, 0, 1.3, 'sine', 0.07, 30);
    hiss(k, 0, 1, 1200, 0.04, { to: 200, kind: 'lowpass' });
  },
  /** A machine or a light comes on. */
  'power-up': (k) => {
    tone(k, 120, 0, 0.6, 'sawtooth', 0.025, 520, 0.1);
    tone(k, 240, 0, 0.6, 'sine', 0.04, 1040, 0.1);
  },
  /** Knock knock, on a wooden door. */
  knock: (k) => {
    for (const at of [0, 0.17]) {
      tone(k, 210, at, 0.05, 'triangle', 0.16, 150, 0.003);
      tone(k, 420, at, 0.03, 'sine', 0.04, undefined, 0.003);
      hiss(k, at, 0.012, 1500, 0.08, { attack: 0.001 });
    }
  },
  /** A door opens: the latch, and a little creak. */
  door: (k) => {
    hiss(k, 0, 0.008, 4000, 0.08, { attack: 0.001 });
    tone(k, 300, 0, 0.03, 'triangle', 0.06, 200, 0.003);
    cry(k, 0.06, 0.38, [170, 215, 195, 240], [1100, 1500], { vol: 0.1, q: 4 });
  },
  /** A door falls shut. */
  'door-shut': (k) => {
    tone(k, 130, 0, 0.11, 'sine', 0.11, 70, 0.004);
    tone(k, 300, 0, 0.06, 'triangle', 0.05, 150, 0.004);
    hiss(k, 0, 0.03, 900, 0.08, { kind: 'lowpass' });
    hiss(k, 0.05, 0.008, 4000, 0.05, { attack: 0.001 });
  },
  /** Wood or metal that groans as it moves: a drawbridge, the beam of a scale. */
  creak: (k) => cry(k, 0, k.dur || 0.7, [140, 170, 150, 190, 160], [900, 1200], { vol: 0.18, q: 4, attack: 0.08 }),
  /** Leaves: a tree is shaken. */
  leaves: (k) => {
    let at = 0;
    for (let i = 0; i < 7; i++) {
      hiss(k, at, 0.07, rnd(3500, 6000), 0.09, { q: 0.6, attack: 0.02 });
      at += rnd(0.05, 0.09);
    }
  },
  /** Something small drops into water. */
  plop: (k) => {
    tone(k, 520, 0, 0.12, 'sine', 0.1, 160, 0.006);
    hiss(k, 0, 0.12, 1600, 0.05, { to: 700 });
  },
  /** A metal lid or a bin. */
  clang: (k) => {
    ring(k, 0, 480, 0.8, 0.5);
    hiss(k, 0, 0.02, 2500, 0.06);
  },
  /** Water moving about: wading, a floe that dips. */
  slosh: (k) => {
    hiss(k, 0, 0.35, 900, 0.09, { to: 400, q: 0.8, attack: 0.06 });
    tone(k, 300, 0, 0.2, 'sine', 0.04, 180, 0.03);
  },
  /** Water lapping against a boat. */
  lap: (k) => hiss(k, 0, 0.25, 800, 0.11, { to: 500, q: 1, attack: 0.08 }),
  /** Biting into ice or packed snow: a drill, a boot. */
  crunch: (k) => {
    hiss(k, 0, 0.09, 1800, 0.24, { to: 900, q: 1.5 });
    hiss(k, 0.03, 0.05, 5000, 0.08);
  },
  /** Ice cracks. */
  crack: (k) => {
    hiss(k, 0, 0.03, 3500, 0.12, { kind: 'highpass', attack: 0.001 });
    tone(k, 900, 0, 0.18, 'triangle', 0.07, 180, 0.003);
    tone(k, 140, 0.03, 0.5, 'triangle', 0.07, 70);
  },
  /** One drop falls. */
  drip: (k) => {
    tone(k, 900, 0, 0.045, 'sine', 0.07, 1900, 0.004);
    tone(k, 1400, 0.05, 0.03, 'sine', 0.03, undefined, 0.004);
  },
  /** A jet of milk into a metal bucket; a higher `rate` as the bucket fills. */
  squirt: (k) => {
    hiss(k, 0, 0.13, 2800, 0.15, { to: 1800, q: 1.2, attack: 0.01 });
    ring(k, 0.02, 700, 0.45, 0.18);
  },
  /** A blade goes through something soft. */
  slice: (k) => hiss(k, 0, 0.18, 5000, 0.11, { to: 2500, q: 1, attack: 0.02 }),
  bubble: (k) => bubbles(k, 3),
  /** Steam or air escaping. */
  steam: (k) => hiss(k, 0, k.dur || 0.7, 5000, 0.05, { kind: 'highpass', attack: 0.1 }),
  /** An animal eats. */
  munch: (k) => {
    for (let i = 0; i < 3; i++) hiss(k, i * 0.11, 0.05, 1500, 0.2, { q: 2 });
  },
  /** A plant shoots up. */
  grow: (k) => {
    tone(k, 400, 0, 0.35, 'sine', 0.05, 800, 0.05);
    tone(k, 1600, 0.3, 0.12, 'sine', 0.03);
  },
  /** Wings: a bird takes off. */
  flap: (k) => {
    for (let i = 0; i < 4; i++) hiss(k, i * 0.07, 0.05, 900, 0.18, { kind: 'lowpass', attack: 0.015 });
  },
  /** A crane or a motor whirrs. */
  whir: (k) => {
    tone(k, 180, 0, k.dur || 0.5, 'sawtooth', 0.04, 240, 0.05);
    tone(k, 360, 0, k.dur || 0.5, 'square', 0.016, 480, 0.05);
  },
  /** A boat bumps into the quay, or something heavy into something else. */
  thump: (k) => {
    tone(k, 85, 0, 0.16, 'sine', 0.13, 50, 0.005);
    tone(k, 210, 0, 0.09, 'triangle', 0.06, 100, 0.004);
    hiss(k, 0, 0.03, 600, 0.1, { kind: 'lowpass' });
  },
  /** Coins on a counter. */
  coins: (k) => {
    ring(k, 0, 3300, 0.75, 0.12);
    ring(k, 0.05, 4100, 0.65, 0.1);
  },
  /** The till: ka-ching, and the drawer. */
  till: (k) => {
    ring(k, 0, 2100, 0.8, 0.6);
    ring(k, 0.02, 2800, 0.5, 0.4);
    tone(k, 3200, 0.12, 0.03, 'sine', 0.03);
    tone(k, 3600, 0.17, 0.03, 'sine', 0.03);
    tone(k, 110, 0.24, 0.1, 'sine', 0.12, 60, 0.005);
  },
  /** An ice cube in a glass. */
  'ice-clink': (k) => {
    ring(k, 0, 3100, 0.6, 0.2);
    ring(k, 0.06, 2500, 0.4, 0.15);
  },
  /** One tick: a freewheel, a counter. */
  tick: (k) => {
    hiss(k, 0, 0.008, 5000, 0.14, { attack: 0.001 });
    tone(k, 2400, 0, 0.012, 'square', 0.04, undefined, 0.002);
  },

  // --- going places ---
  /** Tring... tring: twice a quick burr of little hammer strikes on the bell of a bike. */
  bell: (k) => {
    for (const group of [0, 0.32]) {
      for (let i = 0; i < 4; i++) ring(k, group + i * 0.045, 1480, i === 3 ? 0.9 : 0.55 + i * 0.1);
    }
  },
  /** Toet toet: a car horn, two short toots (the recording). A lower `rate` is a lorry. */
  honk: (k) => {
    if (sample(k, 'car-horn', 0, 0.05, 0.16, 0.55) && sample(k, 'car-horn', 0.24, 0.05, 0.24, 0.55)) return;
    tone(k, 415, 0, 0.12, 'square', 0.035);
    tone(k, 330, 0, 0.12, 'square', 0.035);
    tone(k, 415, 0.17, 0.16, 'square', 0.035);
    tone(k, 330, 0.17, 0.16, 'square', 0.035);
  },
  /** You rode into a car: a bump, and straight away one hard, long blast of its horn. */
  'honk-hard': (k) => {
    tone(k, 85, 0, 0.14, 'sine', 0.14, 50, 0.003);
    hiss(k, 0, 0.04, 900, 0.12, { kind: 'lowpass', attack: 0.002 });
    if (sample(k, 'car-horn', 0.02, 0, 0.85, 1)) return;
    tone(k, 420, 0.03, 0.55, 'square', 0.07, undefined, 0.004);
    tone(k, 528, 0.03, 0.55, 'square', 0.06, undefined, 0.004);
    tone(k, 840, 0.03, 0.55, 'sawtooth', 0.02, undefined, 0.004);
  },
  /** The horn of a ship. */
  horn: (k) => {
    tone(k, 146, 0, 1, 'sawtooth', 0.05, undefined, 0.08);
    tone(k, 110, 0, 1, 'sawtooth', 0.05, undefined, 0.08);
    tone(k, 220, 0, 1, 'square', 0.015, undefined, 0.08);
  },
  /** A car or lorry drives off. */
  vroom: (k) => {
    tone(k, 80, 0, 0.6, 'sawtooth', 0.07, 150, 0.08);
    hiss(k, 0, 0.6, 400, 0.09, { to: 900, kind: 'lowpass', attack: 0.1 });
  },
  /** A plane flies over. */
  plane: (k) => {
    hiss(k, 0, 1.2, 500, 0.14, { to: 2500, q: 1, attack: 0.4 });
    tone(k, 180, 0, 1.2, 'sawtooth', 0.02, 320, 0.3);
  },
  /** The doors of a bus: pssh. */
  pssh: (k) => hiss(k, 0, 0.35, 6000, 0.05, { to: 3500, kind: 'highpass', attack: 0.02 }),
  /** One stroke of a skate over the ice. */
  skate: (k) => hiss(k, 0, 0.2, 4500, 0.1, { to: 3000, q: 1.2, attack: 0.03 }),
  /** Something is thrown. */
  throw: (k) => hiss(k, 0, 0.18, 900, 0.15, { to: 3000, q: 1, attack: 0.04 }),
  /** A snowball hits. */
  splat: (k) => {
    hiss(k, 0, 0.1, 700, 0.14, { to: 250, kind: 'lowpass' });
    tone(k, 160, 0, 0.08, 'sine', 0.08, 80, 0.004);
  },
  /** Suddenly going faster. */
  boost: (k) => {
    tone(k, 400, 0, 0.3, 'sine', 0.05, 1200, 0.03);
    hiss(k, 0, 0.3, 800, 0.05, { to: 3000, q: 0.8, attack: 0.08 });
  },
  splash: (k) => splash(k, 1),

  // --- instruments ---
  /** A crackle of radio noise. */
  static: (k) => hiss(k, 0, 0.12, 3000, 0.08, { q: 0.5 }),
  /** Di-di-dah: a message goes out over the radio. */
  morse: (k) => {
    tone(k, 800, 0, 0.06, 'sine', 0.06);
    tone(k, 800, 0.1, 0.06, 'sine', 0.06);
    tone(k, 800, 0.2, 0.18, 'sine', 0.06);
  },

  // --- animals (see `voice`) ---
  duck: (k) => {
    for (let i = 0; i < 3; i++) cry(k, i * 0.19, 0.13, [520, 430], [1500, 1100], { vol: 0.18 });
  },
  frog: (k) => {
    for (let i = 0; i < 2; i++) cry(k, i * 0.3, 0.22, [110, 95], [900, 700], { vol: 0.22, q: 4, trem: 28, depth: 0.9 });
  },
  buzz: (k) => cry(k, 0, 0.55, [190, 230, 200, 240, 210], [1200, 1400], { vol: 0.08, q: 1.5, trem: 30, depth: 0.4, attack: 0.08 }),
  /** Wings too small to hear, almost: a butterfly, a ladybug. */
  flutter: (k) => {
    for (let i = 0; i < 4; i++) hiss(k, i * 0.06, 0.04, 1600, 0.09, { kind: 'lowpass', attack: 0.012 });
  },
  tweet: (k) => chirps(k, rnd(2800, 3600), 3),
  squirrel: (k) => {
    for (let i = 0; i < 6; i++) tone(k, 1800, i * 0.06, 0.035, 'square', 0.04, 1500, 0.004);
  },
  /** A hedgehog snuffling about. */
  snuffle: (k) => {
    for (let i = 0; i < 3; i++) hiss(k, i * 0.13, 0.08, 1400, 0.16, { q: 2, attack: 0.02 });
  },
  /** A rabbit thumps its foot. */
  rabbit: (k) => {
    for (const at of [0, 0.16]) {
      tone(k, 120, at, 0.08, 'sine', 0.11, 60, 0.004);
      tone(k, 260, at, 0.05, 'triangle', 0.05, 130, 0.004);
    }
  },
  /** Roe-koe: a pigeon. */
  coo: (k) => {
    cry(k, 0, 0.22, [350, 400], [500, 600], { type: 'triangle', vol: 0.12, q: 1, trem: 22, depth: 0.5, attack: 0.05 });
    cry(k, 0.28, 0.36, [385, 330], [600, 450], { type: 'triangle', vol: 0.12, q: 1, trem: 22, depth: 0.5, attack: 0.05 });
  },
  miaow: (k) => cry(k, 0, 0.55, [520, 760, 700, 480], [900, 1800], { vol: 0.14, q: 3, attack: 0.06 }),
  cluck: (k) => {
    for (let i = 0; i < 3; i++) cry(k, i * 0.16, 0.07, [620, 480], [1400, 1200], { vol: 0.15 });
  },
  /** A hen that has just laid an egg: tok tok tok to-KAAK. */
  cackle: (k) => {
    for (let i = 0; i < 3; i++) cry(k, i * 0.14, 0.07, [620, 480], [1400, 1200], { vol: 0.15 });
    cry(k, 0.46, 0.32, [500, 900, 700], [1400, 2000], { vol: 0.16 });
  },
  baa: (k) => cry(k, 0, 0.7, [330, 350, 320], [1100, 900], { vol: 0.15, q: 2.5, trem: 9, depth: 0.7, attack: 0.05 }),
  oink: (k) => {
    for (let i = 0; i < 2; i++) cry(k, i * 0.2, 0.14, [95, 80], [600, 400], { vol: 0.12, q: 2, trem: 38, depth: 0.8, breath: 0.3 });
  },
  moo: (k) => cry(k, 0, 1.1, [105, 150, 155, 120], [400, 650], { vol: 0.17, q: 2.5, attack: 0.12 }),
  /** Boerrrp: a cow burps (methane!). */
  burp: (k) => cry(k, 0, 0.36, [85, 110, 78], [520, 300], { vol: 0.13, q: 2, trem: 30, depth: 0.5, attack: 0.03 }),
  bark: (k) => {
    for (let i = 0; i < 2; i++) cry(k, i * 0.22, 0.11, [480, 300], [1100, 700], { vol: 0.12, q: 2, breath: 0.5, attack: 0.005 });
  },
  /** Ar ar ar: a seal. */
  seal: (k) => {
    for (let i = 0; i < 3; i++) cry(k, i * 0.25, 0.17, [330, 280], [900, 700], { type: 'square', vol: 0.13, trem: 35, depth: 0.5 });
  },
  growl: (k) => cry(k, 0, 0.8, [75, 90, 70], [450, 350], { vol: 0.13, q: 1.5, trem: 26, depth: 0.6, breath: 0.4, attack: 0.1 }),
  /** The high bark of a fox. */
  yap: (k) => {
    for (let i = 0; i < 2; i++) cry(k, i * 0.2, 0.09, [900, 650], [1800, 1300], { vol: 0.12, q: 2.5, breath: 0.3, attack: 0.005 });
  },
  /** A reindeer, a pelican, a spoonbill: a short low grunt. */
  grunt: (k) => cry(k, 0, 0.3, [130, 110], [500, 400], { vol: 0.1, q: 2, trem: 30, depth: 0.6 }),
  hoot: (k) => {
    for (const at of [0, 0.4]) tone(k, 380, at, 0.26, 'sine', 0.1, 355, 0.05);
  },
  walrus: (k) => cry(k, 0, 0.7, [70, 95, 65], [350, 500], { vol: 0.13, q: 2, trem: 18, depth: 0.7, attack: 0.08 }),
  /** Arrr: a puffin growls like a little chainsaw. */
  puffin: (k) => cry(k, 0, 0.6, [230, 200, 170], [900, 700], { vol: 0.13, trem: 45, depth: 0.8, attack: 0.05 }),
  /** Grut-to, grut-to: the godwit says its own name. */
  godwit: (k) => {
    for (const at of [0, 0.32]) {
      tone(k, 1800, at, 0.1, 'sine', 0.07, 2600, 0.01);
      tone(k, 2600, at + 0.11, 0.12, 'sine', 0.07, 2000, 0.01);
    }
  },
  /** The wings of a dragonfly. */
  whirr: (k) => cry(k, 0, 0.35, [140, 150], [2200, 2600], { type: 'square', vol: 0.09, q: 2, trem: 60, depth: 0.8, attack: 0.05 }),
  /** A stork clatters its bill, faster and faster. */
  clatter: (k) => {
    let at = 0;
    for (let i = 0; i < 12; i++) {
      tone(k, 1100, at, 0.012, 'square', 0.05, undefined, 0.002);
      hiss(k, at, 0.008, 2500, 0.05, { attack: 0.001 });
      at += 0.09 - i * 0.005;
    }
  },
  /** Kraak! A heron's hoarse croak. */
  heron: (k) => {
    cry(k, 0, 0.32, [420, 300], [1600, 900], { type: 'sawtooth', vol: 0.11, q: 1.5, trem: 70, depth: 0.7, attack: 0.01 });
    hiss(k, 0, 0.25, 1800, 0.05, { q: 1 });
  },
  /** Kie-wiet: the lapwing says its name, the second part sliding up. */
  peewit: (k) => {
    tone(k, 1500, 0, 0.1, 'sine', 0.07, 1100, 0.01);
    tone(k, 1100, 0.14, 0.22, 'sine', 0.07, 2300, 0.02);
  },
  /** Pitsj: a coot's short sharp call. */
  coot: (k) => {
    for (const at of [0, 0.22]) cry(k, at, 0.07, [1400, 1100], [3000, 2400], { type: 'square', vol: 0.06, q: 3, attack: 0.004 });
  },
  /** Tjiet: a kingfisher's thin high whistle as it darts off. */
  kingfisher: (k) => {
    for (let i = 0; i < 3; i++) tone(k, 4200, i * 0.1, 0.06, 'sine', 0.05, 3700, 0.005);
  },
  /** A beaver slaps the water with its flat tail. */
  beaver: (k) => {
    tone(k, 140, 0, 0.09, 'sine', 0.14, 70, 0.002);
    hiss(k, 0, 0.05, 1200, 0.18, { attack: 0.002 });
    splash(k, 0.6);
  },
  /** Kluut, kluut: an avocet's clear fluting. */
  avocet: (k) => {
    for (const at of [0, 0.3]) tone(k, 1900, at, 0.14, 'sine', 0.07, 2300, 0.015);
  },
  /** An otter squeaks. */
  squeak: (k) => {
    for (let i = 0; i < 3; i++) tone(k, 2400, i * 0.12, 0.07, 'sine', 0.06, 3100, 0.01);
  },
  /** A dolphin: clicks and a whistle. */
  dolphin: (k) => {
    for (let i = 0; i < 7; i++) hiss(k, i * 0.035, 0.005, 6000, 0.05, { attack: 0.001 });
    tone(k, 2500, 0.28, 0.14, 'sine', 0.05, 5200, 0.02);
    tone(k, 5200, 0.42, 0.14, 'sine', 0.05, 3200, 0.02);
  },
} satisfies Record<string, Recipe>;

export type SoundName = keyof typeof SOUNDS;

/** How a sound is played: louder or softer, higher or lower, to one side, a little later, or for how long. */
export type Opt = { vol?: number; rate?: number; pan?: number; at?: number; dur?: number };

/** Each sound once at a time: the same one twice in the same instant would only be twice as loud. */
const lastAt = new Map<SoundName, number>();

/** For the makers, in the browser console: the sounds asked for last (the newest last; `~` for one that goes on). */
export const played: string[] = [];
const log = (name: string) => {
  played.push(name);
  if (played.length > 60) played.shift();
};

export function play(name: SoundName, opt: Opt = {}) {
  if (!soundEnabled()) return;
  const ac = audio()?.ac;
  if (!ac) return;
  const now = performance.now() + (opt.at ?? 0) * 1000;
  if (Math.abs(now - (lastAt.get(name) ?? -1e9)) < 25) return;
  lastAt.set(name, now);
  log(name);
  // A context that sleeps (before the first tap, or after the app was in the background) wakes first:
  // sounds planned on a sleeping clock come all at once later, or never (iOS Safari).
  if (ac.state === 'running') renderSound(ac, master ?? ac.destination, name, opt);
  else void ac.resume().then(() => renderSound(ac, master ?? ac.destination, name, opt), () => undefined);
}

/** Makes the sound in `ac`, going to `out`. `play` is this on the game's own output; the makers use it to measure a sound. */
export function renderSound(ac: BaseAudioContext, out: AudioNode, name: SoundName, opt: Opt = {}) {
  try {
    let into = out;
    if (opt.vol !== undefined || opt.pan) {
      const level = ac.createGain();
      level.gain.value = opt.vol ?? 1;
      if (opt.pan && typeof ac.createStereoPanner === 'function') {
        const pan = ac.createStereoPanner();
        pan.pan.value = Math.max(-1, Math.min(1, opt.pan));
        level.connect(pan).connect(out);
      } else level.connect(out);
      into = level;
    }
    SOUNDS[name]({ ac, into, t0: ac.currentTime + (opt.at ?? 0), rate: opt.rate ?? 1, dur: opt.dur ?? 0 });
  } catch {
    // Audio is a nice-to-have; never let it break a game.
  }
}

// ---------- feet ----------

/** What the player walks on. */
export type Ground = 'grass' | 'sand' | 'wood' | 'stone' | 'snow' | 'ice' | 'water';

/** One footstep; no two are quite the same. */
export function step(ground: Ground, vol = 1) {
  play(`step-${ground}`, { rate: rnd(0.88, 1.12), vol: vol * rnd(0.8, 1) });
}

// ---------- animals ----------

/** Which call belongs to which picture of an animal. */
const VOICE: Record<string, SoundName> = {
  'g-butterfly': 'flutter', 'g-ladybug': 'flutter', lieveheersbeestjes: 'flutter',
  'g-duck': 'duck', bee: 'buzz', honingbij: 'buzz', hommel: 'buzz', 'g-frog': 'frog', 'g-rabbit': 'rabbit', 'g-bird': 'tweet',
  'g-squirrel': 'squirrel', 'g-hedgehog': 'snuffle',
  duif: 'coo', kat: 'miaow', mus: 'tweet',
  kip: 'cluck', schaap: 'baa', varken: 'oink', koe: 'moo',
  hond: 'bark', husky: 'bark', zeehond: 'seal', polarbear: 'growl', ijsbeer: 'growl', poolvos: 'yap', rendier: 'grunt',
  sneeuwuil: 'hoot', walrus: 'walrus', papegaaiduiker: 'puffin',
  grutto: 'godwit', lepelaar: 'grunt', libel: 'whirr', ooievaar: 'clatter', otter: 'squeak',
  reiger: 'heron', kievit: 'peewit', meerkoet: 'coot', ijsvogel: 'kingfisher', bever: 'beaver', kluut: 'avocet',
  dolfijn: 'dolphin', pelikaan: 'grunt', clownvis: 'bubble', zeepaardje: 'bubble', schildpad: 'bubble', krab: 'bubble', zeester: 'bubble',
};

/** The call of the animal with this picture. False when it has none (then the caller picks another sound). */
export function voice(art: string, opt: Opt = {}): boolean {
  const name = VOICE[art];
  if (!name) return false;
  // No two calls quite the same.
  play(name, { ...opt, rate: (opt.rate ?? 1) * rnd(0.94, 1.06) });
  return true;
}

// ---------- sounds that go on ----------

/** A sound that goes on for as long as it is asked for: an engine, the hiss of a sled, radio noise. */
export type LoopName = 'engine' | 'diesel' | 'factory' | 'ship' | 'sled' | 'static' | 'carrier' | 'boil';
/** Sets the pitch or speed of a running loop. */
type Tune = (rate: number, at: number) => void;

/** An engine: a low buzz that chugs `beat` times a second. */
function chug(ac: AudioContext, into: AudioNode, base: number, beat: number, cutoff: number): Tune {
  const saw = ac.createOscillator();
  saw.type = 'sawtooth';
  saw.frequency.value = base;
  const sub = ac.createOscillator();
  sub.type = 'square';
  sub.frequency.value = base / 2;
  const half = ac.createGain();
  half.gain.value = 0.5;
  const low = ac.createBiquadFilter();
  low.type = 'lowpass';
  low.frequency.value = cutoff;
  const pulse = ac.createGain();
  pulse.gain.value = 0.6;
  const lfo = ac.createOscillator();
  lfo.frequency.value = beat;
  const by = ac.createGain();
  by.gain.value = 0.4;
  lfo.connect(by).connect(pulse.gain);
  saw.connect(low);
  sub.connect(half).connect(low);
  low.connect(pulse).connect(into);
  saw.start();
  sub.start();
  lfo.start();
  return (rate, at) => {
    saw.frequency.setTargetAtTime(base * rate, at, 0.1);
    sub.frequency.setTargetAtTime((base / 2) * rate, at, 0.1);
    lfo.frequency.setTargetAtTime(beat * rate, at, 0.1);
  };
}

/** Noise through a filter, going round and round; `wobble` makes it come and go that many times a second. */
function rush(ac: AudioContext, into: AudioNode, kind: BiquadFilterType, hz: number, q: number, wobble: number[] = []): Tune {
  const src = ac.createBufferSource();
  src.buffer = grain(ac);
  src.loop = true;
  const filter = ac.createBiquadFilter();
  filter.type = kind;
  filter.frequency.value = hz;
  filter.Q.value = q;
  let last: AudioNode = src.connect(filter);
  for (const beat of wobble) {
    const pulse = ac.createGain();
    pulse.gain.value = 0.55;
    const lfo = ac.createOscillator();
    lfo.frequency.value = beat;
    const by = ac.createGain();
    by.gain.value = 0.45;
    lfo.connect(by).connect(pulse.gain);
    lfo.start();
    last = last.connect(pulse);
  }
  last.connect(into);
  src.start(0, Math.random());
  return (rate, at) => filter.frequency.setTargetAtTime(hz * rate, at, 0.1);
}

const LOOPS: Record<LoopName, { level: number; build: (ac: AudioContext, into: AudioNode) => Tune }> = {
  /** A tractor: `rate` goes up as it drives faster. */
  engine: { level: 0.16, build: (ac, into) => chug(ac, into, 55, 11, 650) },
  /** A generator rattling away. */
  diesel: { level: 0.13, build: (ac, into) => chug(ac, into, 68, 18, 850) },
  /** A factory: a low rumble with a slow thump in it. */
  factory: {
    level: 0.08,
    build: (ac, into) => {
      const noise = rush(ac, into, 'lowpass', 380, 0.7, [7]);
      const hum = chug(ac, into, 50, 3.5, 300);
      return (rate, at) => {
        noise(rate, at);
        hum(rate, at);
      };
    },
  },
  /** The engine of a big ship, lying at the quay. */
  ship: { level: 0.16, build: (ac, into) => chug(ac, into, 46, 5, 420) },
  /** The runners of a sled over snow. */
  sled: { level: 0.06, build: (ac, into) => rush(ac, into, 'bandpass', 3200, 0.6) },
  /** Radio noise between two stations. */
  static: { level: 0.07, build: (ac, into) => rush(ac, into, 'bandpass', 2400, 0.4, [17]) },
  /** The tone of a radio station coming through. */
  carrier: {
    level: 0.04,
    build: (ac, into) => {
      const osc = ac.createOscillator();
      osc.frequency.value = 620;
      osc.connect(into);
      osc.start();
      return (rate, at) => osc.frequency.setTargetAtTime(620 * rate, at, 0.05);
    },
  },
  /** Something simmering in a pot: `rate` goes up as it gets hotter. */
  boil: { level: 0.14, build: (ac, into) => rush(ac, into, 'bandpass', 420, 3, [11, 7.3]) },
};

type Loop = { gain: GainNode; tune: Tune; level: number; rate: number; until: number };
const loops = new Map<LoopName, Loop>();
let watch = 0;

/**
 * Keeps a going-on sound going: `level` is how loud (0-1), `rate` how fast or high. It has to be asked
 * for again and again (every frame, or with every move of a knob): `lasts` seconds after the last time
 * it fades out by itself, so a sound can never be left hanging when a screen closes.
 */
export function hold(name: LoopName, level: number, rate = 1, lasts = 0.2) {
  if (!soundEnabled()) return;
  const a = audio();
  if (!a || a.ac.state !== 'running') return;
  try {
    let loop = loops.get(name);
    if (!loop) {
      const gain = a.ac.createGain();
      gain.gain.value = 0;
      gain.connect(a.out);
      loop = { gain, tune: LOOPS[name].build(a.ac, gain), level: 0, rate: 1, until: 0 };
      loops.set(name, loop);
    }
    const now = a.ac.currentTime;
    const want = Math.max(0, Math.min(1, level));
    if (Math.abs(want - loop.level) > 0.01) {
      if (loop.level === 0) log(`~${name}`);
      loop.level = want;
      loop.gain.gain.setTargetAtTime(want * LOOPS[name].level, now, 0.07);
    }
    if (Math.abs(rate - loop.rate) > 0.01) {
      loop.rate = rate;
      loop.tune(rate, now);
    }
    loop.until = performance.now() + lasts * 1000;
    if (!watch) watch = window.setInterval(hush, 100);
  } catch {
    // Audio is a nice-to-have; never let it break a game.
  }
}

/** Fades out every going-on sound nobody asked for lately. */
function hush() {
  const now = performance.now();
  let busy = false;
  for (const loop of loops.values()) {
    if (loop.level === 0) continue;
    if (soundEnabled() && now < loop.until) {
      busy = true;
      continue;
    }
    loop.level = 0;
    loop.gain.gain.setTargetAtTime(0, ctx?.currentTime ?? 0, 0.08);
  }
  if (!busy) {
    window.clearInterval(watch);
    watch = 0;
  }
}
