// The building blocks of a picture's description, for manifest.mjs and the files in ./water.

export const OBJECT = 'It is an object, so it has no face and no eyes.';

export const thing = (id, subject, extra = {}) => ({ id, prompt: `${subject} ${OBJECT}`, ...extra });
/**
 * A plant the player puts in the ground somewhere on an island. It always stands outside, so it is
 * drawn as a whole living plant growing out of the ground, like the sunflower (its style reference):
 * never in a pot, planter or vase, never a cut branch, a picked flower or a loose fruit. Its stems end in a
 * small flat patch of earth, so it looks rooted in the ground instead of standing on top of it.
 */
export const PLANTED =
  'Draw it as a whole living plant standing upright, growing straight out of the ground outdoors, the way the plant in the reference image stands. ' +
  'At the very bottom the stems disappear into the ground: a small, flat, low oval patch of brown earth, seen from slightly above, so the plant clearly grows out of the ground and is rooted there. ' +
  'No pot, no planter, no box, no vase, no raised mound, not cut, not picked, not lying down. ' +
  'Same art style, outline thickness and colouring as the reference image.';
export const plant = (id, subject, extra = {}) => thing(id, `${subject} ${PLANTED}`, { ref: 'g-sunflower', ...extra });
export const creature = (id, subject, extra = {}) => ({ id, prompt: subject, ...extra });
