// Settings kept on this device for every player (the game itself is kept per player, see world/save.ts).
export type Progress = {
  sound: boolean;
};

const KEY = 'klimaatkanjers.progress.v1';
const EMPTY: Progress = { sound: true };

export function loadProgress(): Progress {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return EMPTY;
    const data = JSON.parse(raw) as Partial<Progress>;
    return { sound: data.sound ?? true };
  } catch {
    return EMPTY;
  }
}

export function saveProgress(progress: Progress) {
  try {
    localStorage.setItem(KEY, JSON.stringify(progress));
  } catch {
    // Storage can be unavailable (private mode); the app still works without it.
  }
}
