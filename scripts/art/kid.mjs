// The people in the game as generated, recolourable parts: the player's kid and the islanders.
//
//   node --env-file=<.env with GEMINI_API_KEY> scripts/art/kid.mjs            # generate what is missing
//   ... kid-hair-long-side --force                                             # redo one
//
// There are two bodies, a kid and a grown-up (old people are grown-ups with grey hair and glasses).
// For each body and each view (front, side, back) there is a bald base, and every haircut, hat,
// piece of clothing and the glasses are drawn as that same base with that one thing changed, so the
// parts line up. Colours that can be chosen are drawn in key colours, which `kid-build.mjs` turns
// into shading layers that the game tints at run time:
//   skin: natural peach, shirt and hat: bright green, trousers: bright blue, hair: bright red.
// Raw output goes to art-raw/kid/.

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { STYLE } from './manifest.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const KID_RAW = path.join(ROOT, 'art-raw/kid');
const MODEL = process.env.ART_MODEL ?? 'gemini-3-pro-image';
const CONCURRENCY = 8;

const POSE =
  'standing straight up and seen exactly from the front, facing the viewer, arms hanging relaxed next to the body with a small gap between arms and body, feet slightly apart. ';
const FACE = 'Big friendly dark oval eyes with a white sparkle, a small happy smile, no rosy cheeks, no blush, no freckles. ';
const CLOTHES =
  'Plain smooth peach skin. A plain short-sleeved T-shirt in pure bright green (#22CC22) without any print, ' +
  'plain long trousers in pure bright blue (#2266FF), plain white sneakers. No belt, no bag, no backpack, no jewellery.';
const BODIES = {
  kid: {
    noun: 'child',
    base:
      `A cute cartoon child of about 8 years old, a full-body character for a top-down adventure game, ${POSE}` +
      `Chibi proportions: a big round head (about a third of the total height), a small rounded body. ${FACE}${CLOTHES}`,
  },
  adult: {
    noun: 'grown-up',
    ref: 'kid-base',
    base:
      'Use the reference image ONLY for the drawing style (outline thickness, flat colouring with soft cel shading, the shape of the eyes and smile, the key colours). ' +
      'Do NOT copy its proportions: draw a grown-up, not a child. ' +
      `A friendly cartoon grown-up of about 35 years old, a full-body character for the same game, ${POSE}` +
      'Grown-up proportions, still cute and simple: the head is about one fifth of the total height (much smaller compared to the body than the child\'s), ' +
      'a visible neck, broad shoulders, a long body and long legs: the legs are about half of the total height. A grown-up face with slightly smaller eyes. ' +
      `${FACE}${CLOTHES}`,
  },
};

const BASE_HEAD = 'The head is completely bald: a smooth round peach head with no hair at all, no eyebrows above the eyes, no beard and no hat.';
const HAIR_COLOUR = 'The hair is pure bright red (#E02020), one flat red colour with soft cel shading, no other hair colours.';
const HAT_COLOUR = 'The main fabric of the hat is pure bright green (#22CC22).';
const KEEP_BOTTOM = 'Keep the trousers pure bright blue and the sneakers white.';
const KEEP_TOP = 'Keep the T-shirt pure bright green.';

/**
 * The other views: the same bald person turned. The side view faces right (the game mirrors it for
 * walking left); the back view shows no face.
 */
const VIEWS = {
  side: (n) =>
    `now seen exactly from the side, a flat profile view, facing to the right: we see the right side of the ${n}, one eye, the nose and smile in profile at the right edge of the face, ` +
    'one ear in the middle of the head, one arm hanging down along the body, both legs next to each other with the feet pointing to the right.',
  back: (n) =>
    `now seen exactly from behind, the ${n} faces away from the viewer: we see the back of the bald head with both ears, the back of the T-shirt, ` +
    'both arms hanging down, the back of the trousers and the heels of the sneakers. No face, no eyes visible.',
};
const SEEN = { side: 'seen from the side, facing right', back: 'seen from behind' };

/** Everything for one body. Parts and options are the same for every body unless `only` limits them. */
function body(name, only = {}) {
  const { noun } = BODIES[name];
  const id = (part, view) => `${name}-${part}${view ? `-${view}` : ''}`;
  const same = `The same ${noun} as in the reference image: identical pose, position and size in the picture, identical face, body, outline and art style. Only one thing changes:`;
  const sameView =
    `The first reference image shows the ${noun} in the right pose and viewing angle; the second shows the same ${noun} from the front. ` +
    `Draw the ${noun} exactly as in the first image: identical pose, viewing angle, position, size, face, body, clothes, colours, outline and art style. Only one thing changes:`;
  const turn =
    `The same ${noun} as in the reference image: identical design, proportions, size, bald head, clothes, colours, outline thickness and art style, ` +
    'standing straight up in the same relaxed way, the same height in the picture. Keep the T-shirt pure bright green and the trousers pure bright blue. Only the viewing angle changes:';
  /** A part in all views: `front` is its text from the front, `other(view)` from another view. */
  const variants = (part, front, other, extra = {}) => [
    { id: id(part), body: name, refs: [id('base')], prompt: `${same} ${front}`, ...extra },
    ...Object.keys(VIEWS)
      .filter((view) => !extra.views || extra.views.includes(view))
      .map((view) => ({ id: id(part, view), body: name, view, refs: [id('base', view), id(part)], prompt: `${sameView} ${other(view)}`, ...extra })),
  ];
  const hair = (cut, text) =>
    variants(`hair-${cut}`, `the ${noun} now has hair: ${text} Keep the clothes as they are. ${HAIR_COLOUR}`, (view) =>
      `the ${noun} now has exactly the same hair as in the second image (${text}), ${SEEN[view]}. ${HAIR_COLOUR}`);
  /**
   * `clip: false`: hair shows around the hat (a crown sits on top of the hair instead of covering it).
   * `fixed: true`: the green stays green (the leaves of a wreath), the hat is not recoloured.
   */
  const hat = (kind, text, front, extra = {}) => {
    const bald = `The ${noun} is completely bald under the hat: no hair visible anywhere.`;
    return variants(`hat-${kind}`, `the ${noun} now wears ${text}${front ? `, ${front}` : ''}. ${HAT_COLOUR} ${bald}`, (view) =>
      `the ${noun} now wears exactly the same hat as in the second image (${text}), ${SEEN[view]}. ${HAT_COLOUR} ${bald}`, extra);
  };
  /** Clothes: a top replaces the T-shirt, a bottom the trousers (and sometimes the shoes). */
  const wear = (kind, slot, text) => {
    const keep = slot === 'top' ? KEEP_BOTTOM : KEEP_TOP;
    return variants(`${slot}-${kind}`, `the ${noun} now wears ${text} instead. ${keep} Still bald.`, (view) =>
      `the ${noun} now wears exactly the same clothes as in the second image (${text}), ${SEEN[view]}. ${keep} Still bald.`, { slot });
  };
  /** Something worn over the clothes, in its own colours: it goes on top of whatever top the person has on. */
  const over = (kind, text) =>
    variants(`over-${kind}`, `the ${noun} now wears ${text}, over the T-shirt. ${KEEP_TOP} ${KEEP_BOTTOM} Still bald.`, (view) =>
      `the ${noun} now wears exactly the same thing over the T-shirt as in the second image (${text}), ${SEEN[view]}. ${KEEP_TOP} ${KEEP_BOTTOM} Still bald.`, { slot: 'over' });
  const pick = (list, key) => list.filter(([k]) => !only[key] || only[key].includes(k));
  return [
    { id: id('base'), body: name, refs: BODIES[name].ref ? [BODIES[name].ref] : [], prompt: `${BODIES[name].base} ${BASE_HEAD}` },
    ...Object.entries(VIEWS).map(([view, text]) => ({ id: id('base', view), body: name, view, refs: [id('base')], prompt: `${turn} ${text(noun)}` })),
    ...pick(HAIRS, 'hair').flatMap(([cut, text]) => hair(cut, text)),
    ...pick(HATS, 'hat').flatMap(([kind, text, front, extra]) => hat(kind, text, front, extra)),
    ...pick(TOPS, 'top').flatMap(([kind, text]) => wear(kind, 'top', text)),
    ...pick(BOTTOMS, 'bottom').flatMap(([kind, text]) => wear(kind, 'bottom', text)),
    ...pick(OVERS, 'over').flatMap(([kind, text]) => over(kind, text)),
    // On the bike, seen from the side: the arm reaches for the handlebar (the legs pedal in code).
    {
      id: id('ride', 'side'), body: name, view: 'side', refs: [id('base', 'side')], slot: 'ride',
      prompt:
        `The same ${noun} as in the reference image, seen from the side facing right: identical position, size, face, bald head, body, clothes, colours, outline and art style. ` +
        'Only the arm changes: it is now stretched forward at chest height, slightly bent at the elbow, the hand closed in a fist in front of the body as if holding a bicycle handlebar. ' +
        'Everything else, the legs and feet included, stays exactly the same. Keep the T-shirt pure bright green and the trousers pure bright blue.',
    },
    // Glasses sit on the face, so there is nothing to see of them from behind.
    ...variants('glasses', `the ${noun} now wears round glasses with thin dark navy frames. Still bald.`, (view) =>
      `the ${noun} now wears exactly the same round glasses with thin dark navy frames as in the second image, ${SEEN[view]}. Still bald.`, { views: ['side'], accessory: true }),
  ];
}

const HAIRS = [
  ['short', 'short boyish hair, neatly covering the top of the head with a soft fringe on the forehead, the ears free.'],
  ['long', 'long straight hair with a fringe, falling down on both sides of the face to the shoulders and a bit past them.'],
  ['curls', 'long wavy curly hair with a fringe, big soft curls falling down on both sides of the face over the shoulders.'],
  ['tails', 'two pigtails: hair with a fringe, tied into two bunches that stick out on the left and right side of the head, at ear height.'],
  ['curly', 'a big round fluffy afro of short tight curls all around the top and sides of the head, like a round cloud.'],
  ['bun', 'hair combed back with a small fringe, tied into one round bun on the very top of the head.'],
  ['spiky', 'short spiky hair: the hair on top stands straight up in a few chunky soft spikes, short at the sides, the ears free.'],
  ['buzz', 'a very short buzz cut: a thin even layer of hair close to the scalp over the top, back and sides of the head, following its round shape, with a straight hairline on the forehead, the ears free.'],
  ['mop', 'a thick shaggy mop of straight hair, cut in a rounded shape, a fringe that ends just above the eyebrows so the eyes stay fully visible, and the hair covering the ears and the back of the neck.'],
];
const HATS = [
  ['cap', 'a baseball cap with a small white button on top', 'seen from the front, the peak pointing straight at the viewer'],
  ['straw', 'a wide-brimmed summer sun hat with a round top and a red ribbon around it'],
  ['crown', 'a cheerful paper crown with five points and one small red gem at the front', '', { clip: false }],
  ['beanie', 'a woolly beanie hat with a white pompom on top and a white turned-up rim'],
  ['helmet', 'a round bicycle helmet: a high rounded shell with a few air slots and a thin white rim, a thin strap under the chin'],
  ['wreath', 'a flower wreath on the head: a band of small green leaves around the head with five little flowers in white, yellow and red', '', { clip: false, fixed: true }],
  ['goggles', 'a diving mask pushed up on the forehead with its glass facing forward, and a yellow snorkel with a red mouthpiece sticking up beside the head', '', { clip: false }],
];
const TOPS = [
  ['stripes', 'a short-sleeved T-shirt with broad horizontal stripes, alternating pure bright green (#22CC22) and white'],
  ['hoodie', 'a cosy hoodie in pure bright green (#22CC22) with long sleeves, the hood lying down behind the neck, a front pocket and two white drawstrings'],
  ['raincoat', 'a raincoat in pure bright green (#22CC22) reaching to the middle of the thighs, with long sleeves, the hood down behind the neck and round white buttons'],
  ['coat', 'a puffy padded winter coat in pure bright green (#22CC22) with horizontal quilted bands, long sleeves and a white fluffy collar, reaching just below the waist'],
];
const BOTTOMS = [
  ['shorts', 'short trousers in pure bright blue (#2266FF) ending above the knees, bare legs below them, short white socks and white sneakers'],
  ['skirt', 'a knee-length flared skirt in pure bright blue (#2266FF) with white knee socks and white sneakers'],
  ['overalls', 'dungarees in pure bright blue (#2266FF): long trousers with a bib over the front of the T-shirt, held up by two shoulder straps with small white buttons, and white sneakers'],
  ['wellies', 'long trousers in pure bright blue (#2266FF) tucked into tall shiny dark red rubber rain boots that reach to just below the knees'],
  ['flippers', 'swimming shorts in pure bright blue (#2266FF) ending above the knees, bare legs, and big orange diving flippers on the bare feet'],
];

// Worn over the clothes. Waterland lends a life jacket to whoever goes on the water.
const OVERS = [
  ['vest', 'a chunky padded life jacket in bright orange (#FF8A1E): a sleeveless vest that covers the chest and belly down to the waist, with a thick padded orange collar around the neck, one black strap with a grey buckle across the chest and two light-grey reflective stripes. The arms and the short green sleeves of the T-shirt stay completely free and visible'],
];

export const KID_ASSETS = [
  ...body('kid'),
  ...body('adult', {
    hat: ['cap', 'straw', 'beanie', 'helmet'],
    bottom: ['shorts', 'skirt', 'overalls', 'wellies'],
    over: [],
  }),
];

async function callGemini(asset) {
  const parts = [];
  for (const id of asset.refs ?? []) {
    const ref = await sharp(path.join(KID_RAW, `${id}.png`)).png().toBuffer();
    parts.push({ inline_data: { mime_type: 'image/png', data: ref.toString('base64') } });
  }
  parts.push({ text: `${asset.prompt}\n\n${STYLE}` });
  const body = { contents: [{ parts }], generationConfig: { responseModalities: ['IMAGE'], imageConfig: { aspectRatio: '3:4' } } };
  let lastError;
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message ?? `HTTP ${res.status}`);
      const image = (json.candidates?.[0]?.content?.parts ?? []).map((p) => p.inlineData ?? p.inline_data).find(Boolean);
      if (!image) throw new Error(`no image returned (${json.candidates?.[0]?.finishReason ?? 'unknown'})`);
      return Buffer.from(image.data, 'base64');
    } catch (error) {
      lastError = error;
      await new Promise((r) => setTimeout(r, 1500 * attempt));
    }
  }
  throw lastError;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  const force = args.includes('--force');
  const wanted = args.filter((a) => !a.startsWith('--'));
  await fs.mkdir(KID_RAW, { recursive: true });
  const exists = (p) => fs.access(p).then(() => true, () => false);
  const todo = [];
  for (const a of KID_ASSETS) {
    if (wanted.length && !wanted.includes(a.id)) continue;
    if (!force && (await exists(path.join(KID_RAW, `${a.id}.png`)))) continue;
    todo.push(a);
  }
  // In rounds: an image is made once the images it is drawn from exist.
  const done = new Set();
  for (let round = 0; todo.length && round < 5; round++) {
    const ready = [];
    for (const a of todo) {
      const refs = await Promise.all((a.refs ?? []).map((r) => exists(path.join(KID_RAW, `${r}.png`))));
      if (refs.every(Boolean) && (a.refs ?? []).every((r) => !todo.some((t) => t.id === r) || done.has(r))) ready.push(a);
    }
    const queue = [...ready];
    await Promise.all(Array.from({ length: CONCURRENCY }, async () => {
      for (let a = queue.shift(); a; a = queue.shift()) {
        try {
          await fs.writeFile(path.join(KID_RAW, `${a.id}.png`), await callGemini(a));
          console.log(`ok    ${a.id}`);
        } catch (e) {
          console.log(`FAIL  ${a.id}: ${e.message}`);
        }
        done.add(a.id);
        todo.splice(todo.indexOf(a), 1);
      }
    }));
  }
}
