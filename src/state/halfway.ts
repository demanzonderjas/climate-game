// Some screens remember what was done when they are closed halfway (the words already placed in the ice
// cave, the notes already on the board). That is kept in memory, not in the save, so it has to be
// forgotten when another player takes over or the game starts again.

const forgetters: (() => void)[] = [];

/** A screen says how to forget what it kept halfway. */
export function keepsHalfway(forget: () => void) {
  forgetters.push(forget);
}

/** Another player, or a fresh start: nothing is halfway any more. */
export function forgetHalfway() {
  for (const forget of forgetters) forget();
}
