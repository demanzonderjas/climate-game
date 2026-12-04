import { audio, soundEnabled } from './sound';

// Disco music for the party at the end of the game, made on the spot like every other sound (no files):
// a four-on-the-floor kick, open hi-hats on the off-beats, hand claps, a bouncing octave bass and bright chord
// stabs over Am7 - Dm7 - G - Cmaj7, with a little bell tune on top every other bar.
//
//   holdDisco(0.8)   keep it playing (call it every frame); it fades out by itself shortly after the last call
//   discoBeat(t)     where in the beat a clock in seconds is, so dancers can hop on the music

const BPM = 118;
const STEP = 60 / BPM / 4; // a sixteenth
const LEVEL = 0.34;

/** The chords, one a bar: the bass root (Hz) and the notes of the stab. */
const BARS: { root: number; chord: number[] }[] = [
  { root: 55.0, chord: [220.0, 261.63, 329.63, 392.0] }, // Am7
  { root: 73.42, chord: [293.66, 349.23, 440.0, 523.25] }, // Dm7
  { root: 49.0, chord: [246.94, 293.66, 392.0, 493.88] }, // G
  { root: 65.41, chord: [261.63, 329.63, 392.0, 493.88] }, // Cmaj7
];
/** The bell tune of every other bar, by sixteenth (0 is a rest), on top of the chord of that bar. */
const BELL: number[][] = [
  [880, 0, 0, 1046.5, 0, 0, 1318.5, 0, 1174.7, 0, 1046.5, 0, 880, 0, 0, 0],
  [880, 0, 0, 1046.5, 0, 0, 1174.7, 0, 1318.5, 0, 0, 1568, 1318.5, 0, 0, 0],
];

let bus: GainNode | null = null;
let level = 0;
let until = 0;
let next = 0; // the audio-clock time of the next sixteenth
let step = 0;
let timer = 0;
let noise: AudioBuffer | null = null;

function noiseOf(ac: BaseAudioContext): AudioBuffer {
  if (noise) return noise;
  noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return noise;
}

function kick(ac: AudioContext, out: AudioNode, t: number) {
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.frequency.setValueAtTime(150, t);
  o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
  g.gain.setValueAtTime(0.9, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + 0.3);
}

function hiss(ac: AudioContext, out: AudioNode, t: number, dur: number, hz: number, vol: number, kind: BiquadFilterType = 'highpass') {
  const src = ac.createBufferSource();
  src.buffer = noiseOf(ac);
  const f = ac.createBiquadFilter();
  f.type = kind;
  f.frequency.value = hz;
  const g = ac.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(f).connect(g).connect(out);
  src.start(t, Math.random() * 0.5);
  src.stop(t + dur + 0.02);
}

function note(ac: AudioContext, out: AudioNode, t: number, hz: number, dur: number, type: OscillatorType, vol: number, cutoff: number) {
  const o = ac.createOscillator();
  o.type = type;
  o.frequency.value = hz;
  const f = ac.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.setValueAtTime(cutoff, t);
  f.frequency.exponentialRampToValueAtTime(Math.max(200, cutoff / 3), t + dur);
  const g = ac.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(f).connect(g).connect(out);
  o.start(t);
  o.stop(t + dur + 0.02);
}

/** One sixteenth of the song, `i` counted from the start. */
function play(ac: AudioContext, out: AudioNode, t: number, i: number) {
  const s = i % 16;
  const bar = Math.floor(i / 16);
  const { root, chord } = BARS[bar % BARS.length];
  if (s % 4 === 0) kick(ac, out, t);
  if (s % 4 === 2) hiss(ac, out, t, 0.16, 7000, 0.22); // open hat
  else hiss(ac, out, t, 0.035, 9000, 0.07); // closed hat
  if (s === 4 || s === 12) {
    for (const d of [0, 0.012, 0.024]) hiss(ac, out, t + d, 0.12, 1400, 0.3, 'bandpass'); // clap
  }
  // The octave bass: low, high, low, high on the eighths.
  if (s % 2 === 0) note(ac, out, t, s % 4 === 0 ? root : root * 2, STEP * 1.7, 'sawtooth', 0.32, 900);
  // Chord stabs on the off-beats.
  if (s === 2 || s === 6 || s === 10 || s === 14 || s === 7) {
    for (const hz of chord) note(ac, out, t, hz, STEP * 1.4, 'sawtooth', 0.045, 3200);
  }
  if (bar % 2 === 1) {
    const hz = BELL[(bar >> 1) % BELL.length][s];
    if (hz) note(ac, out, t, hz, 0.3, 'triangle', 0.08, 6000);
  }
}

function pump() {
  const a = audio();
  if (!a || !bus) return;
  const now = a.ac.currentTime;
  if (!soundEnabled() || performance.now() > until) {
    bus.gain.setTargetAtTime(0, now, 0.15);
    level = 0;
    window.clearInterval(timer);
    timer = 0;
    return;
  }
  if (next < now) next = now + 0.05;
  while (next < now + 0.2) {
    play(a.ac, bus, next, step++);
    next += STEP;
  }
}

/** Keeps the disco going at `want` (0-1). Ask again every frame; `lasts` seconds after the last ask it fades out. */
export function holdDisco(want: number, lasts = 0.3) {
  if (!soundEnabled()) return;
  const a = audio();
  if (!a || a.ac.state !== 'running') return;
  try {
    if (!bus) {
      bus = a.ac.createGain();
      bus.gain.value = 0;
      bus.connect(a.out);
    }
    const v = Math.max(0, Math.min(1, want));
    if (Math.abs(v - level) > 0.02) {
      level = v;
      bus.gain.setTargetAtTime(v * LEVEL, a.ac.currentTime, 0.2);
    }
    until = performance.now() + lasts * 1000;
    if (!timer) {
      next = a.ac.currentTime + 0.05;
      timer = window.setInterval(pump, 40);
      pump();
    }
  } catch {
    // Audio is a nice-to-have; never let it break a game.
  }
}

/** How many beats of the disco have gone by after `t` seconds of dancing (the whole part is the beat, the rest how far into it). */
export const discoBeat = (t: number) => (t * BPM) / 60;
