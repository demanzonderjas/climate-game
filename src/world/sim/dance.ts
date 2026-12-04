// How somebody dances at the disco (the end of the game, src/world/reef/ending.ts): everybody gets their own
// style from who they are, so the crowd does not move as one.
//
//   const m = danceMove(danceSeed('lotte'), beat)   lift (up from the ground), tilt (radians), turned (look the other way),
//                                                   dx/dy (how far they have danced away from their spot)

/** A dancer's way of moving, from their seed. */
const STYLES = ['bounce', 'big', 'quick', 'sway', 'spin', 'offbeat', 'wiggle'] as const;
export type DanceStyle = (typeof STYLES)[number];

export type DanceMove = { lift: number; tilt: number; turned: boolean; dx: number; dy: number };

/** A number from a name, the same every time. */
export function danceSeed(name: string): number {
  let h = 2166136261;
  for (let i = 0; i < name.length; i++) h = Math.imul(h ^ name.charCodeAt(i), 16777619);
  return h >>> 0;
}

export const danceStyle = (seed: number): DanceStyle => STYLES[seed % STYLES.length];

/**
 * Where a dancer is in their dance, `beat` beats into the music. `size` scales how high they jump (1 for a person;
 * small animals hop less); `roam` is how far they wander from their spot. Each seed has its own style, its own
 * place in the beat, its own size of moves and its own way round its spot.
 */
export function danceMove(seed: number, beat: number, size = 1, roam = 18): DanceMove {
  const move = steps(seed, beat, size);
  // Away from their spot and back, slowly, in a loop of their own (an oval, wider than deep).
  const phase = ((seed >>> 16) % 628) / 100;
  const speed = 0.11 + ((seed >>> 20) % 5) * 0.025;
  return { ...move, dx: Math.sin(beat * speed * Math.PI + phase) * roam, dy: Math.sin(beat * speed * 1.7 * Math.PI + phase * 2) * roam * 0.45 };
}

/** The steps of a dance: up and down, tilting, turning round. */
function steps(seed: number, beat: number, size: number): Omit<DanceMove, 'dx' | 'dy'> {
  const style = danceStyle(seed);
  const late = ((seed >>> 4) % 4) * 0.25; // a quarter, half or three quarters of a beat behind
  const amp = (0.75 + ((seed >>> 8) % 5) * 0.12) * size;
  const b = beat + late;
  const hop = (x: number) => Math.abs(Math.sin(x * Math.PI));
  const turnEvery = 2 + ((seed >>> 12) % 3) * 2; // turn round every 2, 4 or 6 beats
  const turned = Math.floor(b / turnEvery) % 2 === 1;
  switch (style) {
    case 'bounce':
      return { lift: hop(b) * 11 * amp, tilt: 0, turned };
    case 'big':
      return { lift: hop(b / 2) ** 2 * 24 * amp, tilt: 0, turned: Math.floor(b / 2) % 2 === 1 };
    case 'quick':
      return { lift: hop(b * 2) * 6 * amp, tilt: 0, turned };
    case 'sway':
      return { lift: hop(b) * 3 * amp, tilt: Math.sin(b * Math.PI * 0.5) * 0.16, turned: Math.sin(b * Math.PI * 0.5) < 0 };
    case 'spin':
      return { lift: hop(b) * 8 * amp, tilt: 0, turned: Math.floor(b) % 2 === 1 };
    case 'offbeat':
      return { lift: hop(b + 0.5) ** 3 * 16 * amp, tilt: 0, turned };
    case 'wiggle':
      return { lift: hop(b * 2) * 4 * amp, tilt: Math.sin(b * Math.PI * 2) * 0.1, turned };
  }
}
