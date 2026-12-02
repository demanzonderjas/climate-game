// Tiny synthesised sound effects, so the app needs no audio files.
type SoundName = 'tap' | 'good' | 'bad' | 'win' | 'flip' | 'honk' | 'bell';

let ctx: AudioContext | null = null;
let enabled = true;

export function setSoundEnabled(value: boolean) {
  enabled = value;
}

function tone(
  ac: AudioContext,
  freq: number,
  delay: number,
  duration: number,
  type: OscillatorType = 'sine',
  volume = 0.12,
) {
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  const t0 = ac.currentTime + delay;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(volume, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.02);
}

/**
 * One strike on a bicycle bell: a metal dome rings with a few overtones that are not in tune with each
 * other (that is what makes it sound like metal), starting at once and dying away, the high ones first.
 */
function strike(ac: AudioContext, delay: number, loud: number) {
  const t0 = ac.currentTime + delay;
  const out = ac.createGain();
  out.gain.value = 0.05 * loud;
  out.connect(ac.destination);
  for (const [ratio, level, ring] of [[1, 1, 0.55], [2.41, 0.5, 0.35], [3.86, 0.28, 0.2], [5.4, 0.12, 0.12]]) {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1480 * ratio, t0);
    // A tiny wobble, as a real bell has.
    osc.frequency.linearRampToValueAtTime(1480 * ratio * 0.997, t0 + ring);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(level, t0 + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + ring);
    osc.connect(gain).connect(out);
    osc.start(t0);
    osc.stop(t0 + ring + 0.02);
  }
}

export function play(name: SoundName) {
  if (!enabled) return;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    const ac = ctx;
    switch (name) {
      case 'tap':
        tone(ac, 520, 0, 0.07, 'triangle', 0.08);
        break;
      case 'flip':
        tone(ac, 380, 0, 0.06, 'triangle', 0.07);
        break;
      case 'good':
        tone(ac, 660, 0, 0.1, 'triangle');
        tone(ac, 880, 0.08, 0.16, 'triangle');
        break;
      case 'bad':
        tone(ac, 220, 0, 0.16, 'sine', 0.14);
        tone(ac, 175, 0.1, 0.22, 'sine', 0.14);
        break;
      case 'bell':
        // Tring... tring: twice a quick burr of little hammer strikes on the bell.
        for (const group of [0, 0.32]) {
          for (let k = 0; k < 4; k++) strike(ac, group + k * 0.045, k === 3 ? 0.9 : 0.55 + k * 0.1);
        }
        break;
      case 'honk':
        // Toet toet: a little car horn.
        tone(ac, 415, 0, 0.12, 'square', 0.035);
        tone(ac, 330, 0, 0.12, 'square', 0.035);
        tone(ac, 415, 0.17, 0.16, 'square', 0.035);
        tone(ac, 330, 0.17, 0.16, 'square', 0.035);
        break;
      case 'win':
        [523, 659, 784, 1047].forEach((f, i) => tone(ac, f, i * 0.11, 0.22, 'triangle'));
        break;
    }
  } catch {
    // Audio is a nice-to-have; never let it break a game.
  }
}
