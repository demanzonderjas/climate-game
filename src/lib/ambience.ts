import { audio, onSoundToggle, soundEnabled } from './sound';

// The sounds of the islands themselves: the sea on the beach, wind, rain, birds. Everything is made
// here from noise and little tones (no audio files), softly, under the sound effects of sound.ts.
//
// The world tells where the player is (`setAmbience`); from that comes a mix: how loud each of the
// endless sounds is (the "beds": waves, wind, rain, a hum of engines) and how often each of the short
// ones is heard (a bird, crickets, bubbles, the ice creaking, far thunder). The mix follows the game:
// a sick island hums and has few birds, a healthy one sings; rain sends the birds to shelter.

/** The kind of place an island is, for its sound. */
export type Place = 'meadow' | 'city' | 'farm' | 'ice' | 'delta' | 'reef';
/** Where the player is now. `health` is 0 (sick) to 1 (healthy); `inside` is a screen on top of the island. */
export type Scene = { place: Place; weather: string; health: number; inside: boolean };

const BEDS = ['waves', 'wind', 'rain', 'hum'] as const;
const CALLS = ['birds', 'crickets', 'bubbles', 'creaks', 'thunder'] as const;
type Bed = (typeof BEDS)[number];
type Call = (typeof CALLS)[number];
type Mix = Record<Bed | Call, number>;

const SILENT: Mix = { waves: 0, wind: 0, rain: 0, hum: 0, birds: 0, crickets: 0, bubbles: 0, creaks: 0, thunder: 0 };

/** What every kind of place sounds like on a fine day, when it is healthy. */
const PLACES: Record<Place, Partial<Mix>> = {
  meadow: { waves: 0.7, wind: 0.15, birds: 1, hum: 0.35 },
  city: { wind: 0.12, birds: 0.7, hum: 1 },
  farm: { wind: 0.32, birds: 1.2, crickets: 0.2 },
  ice: { wind: 0.9, waves: 0.2, creaks: 1 },
  delta: { waves: 0.3, wind: 0.3, birds: 0.9 },
  reef: { waves: 1, wind: 0.1, birds: 0.3, bubbles: 1 },
};

/** How loud each bed is at full strength, and how loud all of it is together. */
const LEVEL: Record<Bed, number> = { waves: 0.28, wind: 0.42, rain: 0.12, hum: 0.07 };
const LOUD = 0.3;
/** How slowly the island fades in the first time it is heard, so the game never starts with a blast. */
const FIRST_FADE = 1.5;
/** A screen on top of the island (a game, the shop): the island is heard from further away. */
const INSIDE = 0.3;
/** How often each short sound comes at full strength, per second. */
const RATE: Record<Call, number> = { birds: 0.3, crickets: 0.3, bubbles: 0.25, creaks: 0.035, thunder: 0.05 };
const TICK = 0.5;

function mixOf(scene: Scene): Mix {
  const m: Mix = { ...SILENT, ...PLACES[scene.place] };
  const h = Math.max(0, Math.min(1, scene.health));
  // A sick island: engines hum and few birds sing. On the ice, warm weather makes the ice crack more.
  m.birds *= 0.2 + 0.8 * h;
  m.hum *= 1 - h;
  m.creaks *= 1.4 - h;
  switch (scene.weather) {
    case 'cloudy':
    case 'fog':
      m.birds *= 0.6;
      break;
    case 'rain':
      m.rain = 1;
      m.birds *= 0.1;
      m.crickets = 0;
      break;
    case 'storm':
      m.rain = 1.25;
      m.wind += 0.8;
      m.thunder = 1;
      m.birds = 0;
      m.crickets = 0;
      break;
    case 'snow':
      m.wind += 0.15;
      m.waves *= 0.7;
      m.birds *= 0.3;
      break;
    case 'wind':
      m.wind += 0.7;
      break;
    case 'smog':
      m.hum += 0.4;
      m.birds *= 0.4;
      break;
    case 'heat':
      if (scene.place !== 'ice' && scene.place !== 'reef') m.crickets += 1;
      m.birds *= 0.5;
      break;
  }
  return m;
}

// ---------- the sound itself ----------

let scene: Scene | null = null;
let mix: Mix = SILENT;
/** Everything of the island goes through here. */
let bus: GainNode | null = null;
let beds: Record<Bed, GainNode> | null = null;
let noise: AudioBuffer | null = null;
let ticker = 0;
let sleeper = 0;
let armed = false;
/** Whether the island has been heard yet: the first time it fades in slowly. */
let heard = false;

const rand = (from: number, to: number) => from + Math.random() * (to - from);
const whole = (from: number, to: number) => Math.floor(rand(from, to + 1));

/** A few seconds of soft ("pink") noise, like a waterfall far away: the stuff waves, wind and rain are made of. */
function pinkNoise(ac: AudioContext, seconds: number): AudioBuffer {
  const buf = ac.createBuffer(1, Math.floor(ac.sampleRate * seconds), ac.sampleRate);
  const data = buf.getChannelData(0);
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  for (let i = 0; i < data.length; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99765 * b0 + white * 0.099046;
    b1 = 0.963 * b1 + white * 0.2965164;
    b2 = 0.57 * b2 + white * 1.0526913;
    data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.22;
  }
  return buf;
}

function build(ac: AudioContext, out: AudioNode) {
  const all = ac.createGain();
  all.gain.value = 0;
  all.connect(out);
  bus = all;
  const grain = pinkNoise(ac, 6);
  noise = grain;

  /** The noise, going round and round, each time from another place in it. */
  const source = (rate: number) => {
    const src = ac.createBufferSource();
    src.buffer = grain;
    src.loop = true;
    src.playbackRate.value = rate;
    src.start(0, Math.random() * 5);
    return src;
  };
  const filter = (type: BiquadFilterType, hz: number, q = 0.7) => {
    const f = ac.createBiquadFilter();
    f.type = type;
    f.frequency.value = hz;
    f.Q.value = q;
    return f;
  };
  const gain = (value: number) => {
    const g = ac.createGain();
    g.gain.value = value;
    return g;
  };
  /** Something that slowly goes up and down by itself: a swell, a gust. */
  const sway = (hz: number, depth: number, what: AudioParam, late = 0) => {
    const osc = ac.createOscillator();
    osc.frequency.value = hz;
    osc.connect(gain(depth)).connect(what);
    osc.start(ac.currentTime + late);
  };
  const bed = () => {
    const g = gain(0);
    g.connect(all);
    return g;
  };

  // Waves: a deep rush that swells and sinks about every twelve seconds, and the foam hissing just after.
  const waves = bed();
  const swell = gain(0.55);
  sway(0.085, 0.4, swell.gain);
  sway(0.031, 0.12, swell.gain);
  source(1).connect(filter('lowpass', 520)).connect(swell).connect(waves);
  const foam = gain(0.16);
  sway(0.085, 0.15, foam.gain, 2.6);
  source(1.3).connect(filter('bandpass', 2600, 0.5)).connect(foam).connect(waves);

  // Wind: a whoosh that wanders in pitch and comes in gusts.
  const wind = bed();
  const whoosh = filter('bandpass', 420, 0.7);
  sway(0.07, 170, whoosh.frequency);
  sway(0.023, 90, whoosh.frequency);
  const gust = gain(0.6);
  sway(0.11, 0.3, gust.gain);
  sway(0.043, 0.2, gust.gain);
  source(0.9).connect(whoosh).connect(gust).connect(wind);

  // Rain: a bright, even hiss, with the patter on the ground under it.
  const rain = bed();
  source(1.1).connect(filter('highpass', 1500)).connect(filter('lowpass', 7500)).connect(rain);
  source(0.8).connect(filter('bandpass', 450, 0.4)).connect(gain(0.5)).connect(rain);

  // Engines far away: a low hum that never quite stops.
  const hum = bed();
  const drone = gain(0.9);
  sway(0.05, 0.2, drone.gain);
  source(0.6).connect(filter('lowpass', 150)).connect(drone).connect(hum);

  beds = { waves, wind, rain, hum };
}

/** Where a short sound comes from: somewhere to the left or right, near or a bit further away. */
function somewhere(ac: AudioContext): AudioNode {
  const far = ac.createGain();
  far.gain.value = rand(0.45, 1);
  if (typeof ac.createStereoPanner === 'function') {
    const pan = ac.createStereoPanner();
    pan.pan.value = rand(-0.8, 0.8);
    far.connect(pan).connect(bus!);
  } else far.connect(bus!);
  return far;
}

/** One little tone that glides from `from` to `to` hertz. */
function note(ac: AudioContext, into: AudioNode, from: number, to: number, at: number, dur: number, vol: number, type: OscillatorType = 'sine') {
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, at);
  osc.frequency.exponentialRampToValueAtTime(to, at + dur);
  g.gain.setValueAtTime(0.0001, at);
  g.gain.linearRampToValueAtTime(vol, at + Math.min(0.012, dur * 0.3));
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  osc.connect(g).connect(into);
  osc.start(at);
  osc.stop(at + dur + 0.02);
}

const TUNE = [1, 1.125, 1.25, 1.5, 1.667];

function bird(ac: AudioContext) {
  const into = somewhere(ac);
  const t = ac.currentTime + 0.03;
  const f = rand(2400, 4200);
  switch (whole(0, 3)) {
    case 0:
      // Tjilp tjilp: a few quick chirps that go up.
      for (let i = 0, n = whole(2, 4); i < n; i++) note(ac, into, f, f * 1.28, t + i * 0.13, 0.09, 0.09);
      break;
    case 1:
      // Ti-tu, ti-tu: high and low, like a great tit.
      for (let i = 0, n = whole(2, 3); i < n; i++) {
        note(ac, into, f * 1.15, f * 1.15, t + i * 0.34, 0.13, 0.08);
        note(ac, into, f * 0.9, f * 0.9, t + i * 0.34 + 0.16, 0.14, 0.08);
      }
      break;
    case 2:
      // A trill: many very short notes.
      for (let i = 0, n = whole(6, 11); i < n; i++) note(ac, into, f * rand(0.98, 1.02), f * 1.03, t + i * 0.055, 0.04, 0.06);
      break;
    default: {
      // A little tune of longer notes that glide, like a blackbird.
      const base = rand(1500, 2000);
      let at = t;
      for (let i = 0, n = whole(3, 5); i < n; i++) {
        const dur = rand(0.14, 0.26);
        note(ac, into, base * TUNE[whole(0, 4)], base * TUNE[whole(0, 4)], at, dur, 0.08);
        at += dur + 0.04;
      }
    }
  }
}

/** Crickets: one chirrs for a moment, very high. */
function cricket(ac: AudioContext) {
  const into = somewhere(ac);
  const t = ac.currentTime + 0.03;
  const f = rand(4000, 4600);
  for (let i = 0, n = whole(10, 22); i < n; i++) note(ac, into, f, f, t + i * 0.045, 0.022, 0.03);
}

/** Bubbles rising in the lagoon: blub, blub. */
function bubble(ac: AudioContext) {
  const into = somewhere(ac);
  let at = ac.currentTime + 0.03;
  for (let i = 0, n = whole(1, 4); i < n; i++) {
    const f = rand(380, 680);
    note(ac, into, f, f * 2.2, at, 0.08, 0.08);
    at += rand(0.09, 0.17);
  }
}

/** The ice creaks: a deep thud far away, with a small crack on top. */
function creak(ac: AudioContext) {
  const into = somewhere(ac);
  const t = ac.currentTime + 0.03;
  note(ac, into, 300, 120, t, 0.12, 0.05, 'triangle');
  note(ac, into, 85, 42, t + 0.02, 0.7, 0.16);
  if (Math.random() < 0.5) note(ac, into, 70, 38, t + 0.4, 0.6, 0.08);
}

/** Thunder, far away: a low rumble that rolls on for a few seconds. */
function thunder(ac: AudioContext) {
  if (!noise) return;
  const t = ac.currentTime + 0.03;
  const len = rand(3, 4.5);
  const src = ac.createBufferSource();
  src.buffer = noise;
  src.playbackRate.value = 0.5;
  const low = ac.createBiquadFilter();
  low.type = 'lowpass';
  low.frequency.value = 170;
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(0.9, t + 0.18);
  g.gain.setTargetAtTime(0.35, t + 0.3, 0.25);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  src.connect(low).connect(g).connect(somewhere(ac));
  src.start(t, Math.random() * 3);
  src.stop(t + len + 0.05);
}

const CALL: Record<Call, (ac: AudioContext) => void> = { birds: bird, crickets: cricket, bubbles: bubble, creaks: creak, thunder };

// ---------- when it sounds ----------

const wanted = () => scene !== null && soundEnabled();

/** Sets every volume to what the scene asks for, gently: one island fades into the next. */
function apply(ac: AudioContext) {
  if (!bus || !beds) return;
  const now = ac.currentTime;
  mix = scene ? mixOf(scene) : SILENT;
  const on = wanted();
  bus.gain.setTargetAtTime(on ? LOUD * (scene!.inside ? INSIDE : 1) : 0, now, on && !heard ? FIRST_FADE : 0.4);
  if (on) heard = true;
  for (const name of BEDS) beds[name].gain.setTargetAtTime(mix[name] * LEVEL[name], now, 1.2);
}

function tick() {
  const ac = audio()?.ac;
  if (!ac || ac.state !== 'running' || document.hidden || !wanted() || !bus) return;
  for (const name of CALLS) {
    if (Math.random() < RATE[name] * mix[name] * TICK) {
      try {
        CALL[name](ac);
      } catch {
        // A sound that fails is just not heard.
      }
    }
  }
}

function sync() {
  window.clearTimeout(sleeper);
  if (!wanted()) {
    window.clearInterval(ticker);
    ticker = 0;
    const ac = bus ? audio()?.ac : null;
    if (!ac) return;
    apply(ac);
    // Once it has faded away the audio goes to sleep (a sound effect wakes it again): nothing runs for nothing.
    sleeper = window.setTimeout(() => {
      if (!wanted() && ac.state === 'running') void ac.suspend().catch(() => undefined);
    }, 2500);
    return;
  }
  const a = audio();
  if (!a) return;
  try {
    if (!bus) build(a.ac, a.out);
    if (a.ac.state !== 'running') void a.ac.resume().catch(() => undefined);
    apply(a.ac);
    if (!ticker) ticker = window.setInterval(tick, TICK * 1000);
  } catch {
    // Sound is a nice-to-have; never let it break the game.
  }
}

/** A browser only lets sound start after a tap or a key: from then on the island is heard. */
function arm() {
  if (armed || typeof window === 'undefined') return;
  armed = true;
  const wake = () => {
    if (!wanted()) return;
    const ac = bus ? audio()?.ac : null;
    if (!ac || ac.state !== 'running') sync();
  };
  window.addEventListener('pointerdown', wake, true);
  window.addEventListener('keydown', wake, true);
  // In the background (another tab, the phone locked) it is quiet.
  document.addEventListener('visibilitychange', () => {
    const ac = bus ? audio()?.ac : null;
    if (!ac) return;
    if (document.hidden) void ac.suspend().catch(() => undefined);
    else if (wanted()) sync();
  });
  onSoundToggle(() => sync());
}

/** Where the player is now; null when they are not on an island (choosing a player). */
export function setAmbience(next: Scene | null) {
  scene = next;
  arm();
  // Before the first tap there is no audio yet: `wake` starts it. After that every change is heard at once.
  if (bus || !next) sync();
}

