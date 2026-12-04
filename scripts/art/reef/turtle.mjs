import { creature, thing } from '../kit.mjs';

// The pictures of the Koraalzee's turtle part (job 9 `schildpad`, src/world/reef/turtle.ts). Spread into ./index.mjs.
// Generate with: node --env-file=/Users/demanzonderjas/projects/mikki-world/.env scripts/art/generate.mjs <id> <id> ...
// Reused: schildpad (the mother turtle), graafschep (the spade), palm.

/** Seen from above at a steep angle, as things lie on the map's beach. */
const ABOVE = 'Seen from above at a steep angle, as if looking down at the beach.';

export default [
  // A nest on the beach: closed (a low mound of sand), and dug open (the eggs inside).
  thing('nestheuvel', `A small low round mound of smooth pale yellow beach sand, slightly dome shaped, with a few faint turtle flipper tracks leading to it from one side. ${ABOVE} Nothing else: no eggs, no plants, no stones.`, { size: 260 }),
  thing('schildpadnest', `A small round pit dug in pale yellow beach sand, with a rim of loose sand around it, and in the pit a heap of about twenty round white sea turtle eggs, like ping-pong balls, lying close together. ${ABOVE}`, { size: 320 }),
  // The same pit with the eggs taken out: the screen lays its own eggs in it, to be counted (NestCount).
  thing('nestkuil', 'The same small round pit in pale yellow beach sand as in the reference image (identical shape, rim of loose sand, colours and art style), but now it is EMPTY: no eggs at all, only damp darker sand at the bottom of the pit. Seen from above at a steep angle.', { size: 420, ref: 'schildpadnest' }),
  // One egg, for counting in tens (NestCount).
  thing('schildpadei', 'One single round sea turtle egg: a perfectly round soft white ball, like a ping-pong ball, with a faint cream tint, a small glossy highlight and a few grains of sand stuck to it. Nothing else.', { size: 160, trim: true }),
  // The bucket the eggs are carried in, with damp sand in it.
  thing('eieremmer', 'A small sturdy turquoise plastic beach bucket with a curved handle, filled to the top with damp pale sand, and in the sand a few round white turtle eggs peeking out. Seen from the front, a little from above.', { size: 260 }),
  // The probe thermometer you push into the sand of a nest: its dial is drawn by the screen, so it is empty.
  thing(
    'prikthermometer',
    'A probe thermometer for measuring sand: a long thin straight steel spike pointing straight down, with on top of it a chunky round orange plastic head holding one round dial. ' +
      'The dial is completely empty and plain white: no numbers, no marks, no pointer. Very much taller than it is wide. Seen from the front.',
    { size: 320, trim: true },
  ),
  // Shade over a hot nest: palm leaves on a low frame of sticks.
  thing('palmscherm', 'A low shade over a patch of sand: four short wooden sticks pushed into the sand holding a flat roof of three big green palm leaves laid side by side. Seen from the front, a little from above.', { size: 300 }),
  // The village's street lamps by the turtle beach: lit and bright, and with a shield that sends the light straight down.
  thing(
    'straatlamp',
    'A tall old-fashioned street lamp: a slim dark green iron post on a small round foot, at the top one round glass lamp head glowing bright warm yellow, with short solid yellow lines around it for the light. No glow, no halo, no transparency. Very much taller than it is wide. Seen from the front.',
    { size: 360, trim: true },
  ),
  thing(
    'straatlamp-kap',
    'The same street lamp as in the reference image (identical post, foot, colours and art style), but now a wide dark green metal shade like a deep upside-down bowl covers the whole top of the lamp, ' +
      'so the light can only shine straight down from under it: only a soft warm yellow underside shows below the shade, no yellow lines around it. Very much taller than it is wide.',
    { size: 360, trim: true, ref: 'straatlamp' },
  ),
  // The shield on its own, for dragging onto a lamp (TurtleLamps).
  thing('lampkap', 'A wide dark green metal lamp shade like a deep upside-down bowl, with a small round collar on top and a rolled rim at the bottom. Seen from the front, a little from below.', { size: 220, trim: true }),
  // A newly hatched sea turtle, crawling up (to the top of the picture), as on the beach.
  creature('schildpadje', 'A cute tiny newly hatched baby sea turtle crawling on sand, seen from above: a small dark grey-brown shell, four little flippers spread out, its head pointing straight up to the top edge of the picture, big friendly eyes.', { size: 200 }),
  // The bundle of sticks to mark the tide line with.
  thing('getijstok', 'One thin straight bamboo stick standing upright in the sand, with a small bright orange ribbon tied near its top fluttering to the side. Very much taller than it is wide. Seen from the front.', { size: 220, trim: true }),
  // Behind the turtle screens: the turtle beach at night, from above.
  {
    id: 'schildpadstrand',
    kind: 'scene',
    aspect: '16:9',
    prompt:
      "Background illustration for a children's game, wide landscape format: a quiet tropical beach at night, seen from above at a steep angle, like a map. " +
      'The top fifth of the picture is the calm dark-blue sea, with a narrow path of silver moonlight glittering on the water in the middle. ' +
      'Below the sea, the rest of the picture is one wide smooth empty beach of pale moonlit sand, gently lit, with a few tiny shells. ' +
      'Along the very bottom edge, a thin strip of dark green beach grass. ' +
      'Everything is calm and soft, cool blue night colours on the sand, with large empty areas, so that things laid over the picture stand out. ' +
      'Modern flat cartoon style, bold rounded shapes with a thin clean dark-navy outline, soft cel shading. No moon in the picture, no animals, no turtles, no people, no buildings, no lamps, no text, no letters, no numbers.',
  },
];
