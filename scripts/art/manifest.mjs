// Every illustration in the app, described once. `generate.mjs` turns these
// into public/art/<id>.webp. Edit a prompt and re-run with that id to redo one.

import { creature, OBJECT, plant, PLANTED, thing } from './kit.mjs';
import waterAssets from './water/index.mjs';
import reefAssets from './reef/index.mjs';

export const STYLE = [
  "Children's mobile game sticker illustration.",
  'Cute, friendly, modern flat cartoon style: bold rounded shapes, a clean thick dark-navy outline around everything,',
  'bright cheerful saturated colours, soft simple cel shading with a small glossy highlight.',
  'One single subject, centered, fully visible, filling about 80% of the image.',
  'No text, no letters, no numbers, no frame, no border, no ground shadow.',
  'The dark outline is the outermost edge of the subject: no white sticker border or halo around it.',
  'Do not use pink, magenta or purple anywhere on the subject.',
  'Background: one perfectly flat solid magenta colour (#FF00FF) covering the whole image edge to edge, no gradient, no texture.',
].join(' ');

const BO =
  'The mascot "Bo": planet Earth as a cute round character. Round blue ocean body with green continents, ' +
  'big friendly dark eyes with a white sparkle, rosy coral-orange cheeks, short stubby blue arms, little blue feet, ' +
  'and a tiny green sprout with two leaves growing on top of the head.';
const SAME_BO =
  'The same character as in the reference image: identical design, proportions, colours and art style. Only the pose and expression change:';
const SAME_BIN =
  'The same wheelie bin as in the reference image: identical shape, angle and art style. Only the colour and the white symbol on the front change:';

/** A vehicle that drives over the streets of Stadseiland, in three views that must look like the same vehicle. */
const vehicle = (id, subject, ref, backRef) => [
  thing(`${id}-r`, `${subject}, seen exactly from the side (a flat side view, no perspective), driving to the right: the front of the vehicle is on the right. Exactly the same flat side-on camera angle as the car in the reference image (only one side of the vehicle visible, no front or top visible), same art style and outline. No exhaust smoke, no road.`, { ref }),
  thing(`${id}-d`, `The same vehicle as in the reference image, now seen exactly from the front, coming straight towards the viewer: headlights, windscreen, grille and number-plate area (left blank), both front wheels visible at the bottom. Identical colours and art style. No exhaust smoke, no road.`, { ref: `${id}-r` }),
  backRef
    ? thing(`${id}-u`, `${subject}, seen exactly from the back like the car in the reference image, driving straight away from the viewer: only the rear is visible (rear window, red tail lights, spare wheel, bumper and both rear wheels at the bottom), no side of the vehicle visible. Same art style. No exhaust smoke, no road.`, { ref: backRef })
    : thing(`${id}-u`, `The same vehicle as in the reference image, now seen exactly from the back, driving straight away from the viewer: rear window, red tail lights, bumper and both rear wheels visible at the bottom. Identical colours and art style. No exhaust smoke, no road.`, { ref: `${id}-r` }),
];
/** Fabric the game recolours: one flat grey, no colour in it at all. */
const GREY = 'plain flat light grey (#C8C8C8, no colour tint at all, only grey shading)';
/** A piece of clothing for the shop, on its own: nobody wears it. */
const wear = (id, subject) => thing(id, `${subject} Only the piece of clothing itself: no person, no head, no mannequin, no hanger.`);
const SAME_LIGHT = 'The same traffic light as in the reference image: identical pole, housing, shape and art style. But now';
const SAME_WALK =
  'A pedestrian traffic light in the same art style as the reference image: a tall grey pole with a housing of only two square lamps, one above the other, ' +
  'and lower on the pole a small yellow box with a big round push button for pedestrians. Now';

export const assets = [
  // ---- mascot ----
  creature('bo-happy', `${BO} Happy and smiling, waving hello with one hand.`, { size: 520 }),
  creature('bo-wow', `${SAME_BO} cheering with both arms up in the air, big open-mouth laugh, sparkling eyes, a few yellow stars around.`, { ref: 'bo-happy', size: 520 }),
  creature('bo-sad', `${SAME_BO} a little worried and sad, small frown, eyebrows raised, arms hanging down.`, { ref: 'bo-happy', size: 520 }),
  // After a wrong answer in a learning game: Bo thinks along, he is not sad about it.
  creature('bo-think', `${SAME_BO} thinking along, curious and friendly: head tilted a little, one hand on the chin, eyes looking up to one side, one eyebrow raised, a small closed smile. Not sad, not worried.`, { ref: 'bo-happy', size: 520 }),
  creature('bo-hot', `${SAME_BO} far too hot: sweating with big sweat drops, tongue out, tired half-closed eyes, the blue body tinted warm orange-red, fanning itself with one hand.`, { ref: 'bo-happy', size: 520 }),
  creature('bo-cold', `${SAME_BO} freezing cold: shivering, wearing a knitted orange scarf and a woolly hat, body pale icy blue with a little frost, chattering teeth, a few white snowflakes around.`, { ref: 'bo-happy', size: 520 }),

  // ---- Oma Tine's shop: every piece of clothing on its own, as you buy it (World.tsx, clothesTile) ----
  // The fabric that takes the player's colour is painted plain light grey: the game tints it to the shirt,
  // trouser or hat colour (doll.ts, playerWear), so one picture serves every colour. Laid flat, seen from the front.
  wear('wear-cap', `A baseball cap with a curved peak, seen from the front and a little from the side. The whole cap is ${GREY}, with a small button on top.`),
  wear('wear-straw', 'A wide-brimmed straw sun hat, warm straw-yellow with a red band around it.'),
  wear('wear-crown', 'A golden crown with five pointed tips and one round red jewel in the middle of the front.'),
  wear('wear-helmet', "A child's orange bicycle helmet with air slots and a thin strap hanging down on both sides."),
  wear('wear-wreath', 'A round wreath of green leaves with small white, red and yellow flowers, to wear on the head, seen from the front.'),
  wear('wear-beanie', 'A knitted woolly hat: red with a thick white folded rim and a white pompom on top.'),
  wear('wear-goggles', 'A diving mask with a teal frame and light-blue glass, with a yellow snorkel tube attached on one side.'),
  wear('wear-tee', `A short-sleeved T-shirt, laid flat, seen from the front. The whole shirt is ${GREY}.`),
  wear('wear-trousers', `A pair of long trousers, laid flat, seen from the front. The whole trousers are ${GREY}.`),
  wear('wear-stripes', `A short-sleeved T-shirt with wide horizontal stripes, laid flat, seen from the front. The stripes alternate pure white and ${GREY}.`),
  wear('wear-hoodie', `A hooded sweater with a front pocket and two white drawstrings, laid flat, seen from the front. The whole hoodie is ${GREY}.`),
  wear('wear-raincoat', `A raincoat with a hood and round buttons down the front, laid flat, seen from the front. The whole coat and its hood are ${GREY}, the buttons dark navy.`),
  wear('wear-coat', `A thick puffy padded winter coat with a white fluffy collar, laid flat, seen from the front. The coat is ${GREY}.`),
  wear('wear-overalls', `A pair of dungarees (bib overalls) with a bib, two shoulder straps with round buttons, and long legs, laid flat, seen from the front. The dungarees are ${GREY}, the buttons yellow.`),
  wear('wear-wellies', 'A pair of red rubber rain boots (wellies), standing side by side, seen from the front.'),
  wear('wear-flippers', 'A pair of bright orange swimming flippers lying side by side, seen from above.'),

  // ---- sorting: waste items ----
  thing('banana', 'A banana peel.'),
  thing('apple', 'An eaten apple core.'),
  thing('leaves', 'A small pile of orange and brown autumn leaves.'),
  thing('eggshell', 'A cracked empty eggshell in two halves.'),
  thing('carrot', 'One fresh orange carrot with its green leafy top, just pulled out of the garden.'),
  thing('flowers', 'A wilted, drooping bouquet of old flowers with brown petals.'),
  thing('newspaper', 'A folded old newspaper with grey squiggly lines instead of text.'),
  thing('box', 'An empty brown cardboard box, flaps open.'),
  thing('envelope', 'A torn-open white paper envelope.'),
  thing('drawing', "A sheet of paper with a child's crayon drawing of a house and a sun."),
  thing('notebook', 'A used school exercise notebook with a blue cover and a dog-eared corner.'),
  thing('bottle', 'An empty blue plastic shampoo bottle with a flip cap.'),
  thing('can', 'An empty open tin can, silver, with the lid bent up.'),
  thing('juice', 'An empty small juice carton with a straw, orange and green.'),
  thing('bag', 'A crumpled thin white plastic shopping bag.'),
  thing('toothbrush', 'An old worn-out toothbrush with frayed bristles, green handle.'),
  thing('mug', 'A broken ceramic mug, cracked with one shard next to it, yellow.'),
  thing('pen', 'An empty blue ballpoint pen with its cap off.'),
  thing('sponge', 'An old worn kitchen sponge, yellow with a green scrubbing side.'),
  thing('balloon', 'One burst party balloon: a limp, torn, deflated red rubber balloon with its knot and a short white string, lying flat. Clearly a balloon, not food.'),

  // ---- sorting: bins ----
  thing('bin-gft', 'A plastic wheelie bin for household waste with a closed lid and two wheels, front three-quarter view. Colour: grass green. On the front a simple white apple symbol.'),
  thing('bin-paper', `${SAME_BIN} colour royal blue, symbol a simple white sheet of paper.`, { ref: 'bin-gft' }),
  thing('bin-pmd', `${SAME_BIN} colour bright orange, symbol a simple white bottle.`, { ref: 'bin-gft' }),
  thing('bin-rest', `${SAME_BIN} colour dark grey, symbol a simple white tied rubbish bag.`, { ref: 'bin-gft' }),

  // ---- energy: devices and people ----
  // On the button of an empty building place that keeps its secret: what will come here later?
  thing('loep', 'A round magnifying glass with a thick wooden brown handle and a shiny light-blue glass lens with a white glossy highlight, tilted a little.'),
  thing('lamp', 'A table lamp with a yellow lampshade, switched on. Show the light only as a few short solid yellow lines around the shade: no glow, no halo, no transparency.'),
  thing('tv', 'A flat-screen television switched on, showing a colourful cartoon landscape.'),
  thing('tap', 'A chrome kitchen tap with water running out of it.'),
  thing('charger', 'A white phone charger plugged into a wall socket with its cable dangling, no phone attached.'),
  thing('console', 'A game controller with glowing buttons, orange and grey.'),
  thing('laptop', 'An open laptop switched on with a bright blue screen.'),
  thing('radio', 'A retro radio playing, with a few yellow music notes floating out.'),
  creature('kid-1', 'A cheerful girl around 8 years old with brown skin and curly dark hair in two puffs, reading a book. Upper body only.'),
  creature('kid-2', 'A cheerful boy around 9 years old with light skin and orange-red hair, wearing a green hoodie and giving a thumbs-up. Upper body only.'),
  creature('kid-3', 'A friendly grandmother with a grey hair bun and round glasses, wearing a teal cardigan, smiling. Upper body only.'),

  // ---- memory / shared nature and energy pictures ----
  thing('sun', 'A bright yellow sun: a solid yellow disc with chunky orange-yellow triangular rays attached directly to the disc as one solid shape, no gaps between disc and rays, no glow.'),
  thing('wind', 'A white wind turbine with three blades on a small green hill.'),
  thing('bike', "A simple blue city bicycle, side view."),
  // The bike the player rides, seen from the front (coming towards you) and from the back (riding away).
  thing('bike-frame', 'Exactly the same blue city bicycle as in the reference image, same side view, same size and position in the picture, same frame, saddle, handlebar, mudguards and basket with a plant, but with both wheels completely removed (no tyres, no rims, no spokes) and no pedals and no crank arms: only the frame with the fork ends and the round chainring where the pedals would be. Same colours and art style.', { ref: 'bike' }),
  thing('bel', 'A shiny round silver bicycle bell with a small lever on the side, seen slightly from above, with two little curved lines next to it as if it rings.'),
  thing('bike-d', 'A blue city bicycle seen perfectly head-on from the front, as if it rides straight at the camera. Seen like this the bicycle is very narrow: the front wheel is a tall thin upright dark ellipse in the middle (you see its tyre edge-on, not its spokes), with the blue front fork above it, a small wicker basket with a green plant on the front, and the handlebar sticking out wide to the left and right at the top with brown grips. The saddle peeks out just above the handlebar. Nothing else, no rider. Use the art style and colours of the reference image, but NOT its side-on angle.', { ref: 'bike' }),
  thing('bike-u', 'A blue city bicycle seen perfectly from behind, as if it rides straight away from the camera. Seen like this the bicycle is very narrow: the rear wheel is a tall thin upright dark ellipse in the middle (you see its tyre edge-on, not its spokes), with a blue mudguard and a small red rear light on it, the brown saddle on top in the middle, and the handlebar sticking out wide to the left and right just above and behind the saddle. Nothing else, no rider. Use the art style and colours of the reference image, but NOT its side-on angle.', { ref: 'bike' }),

  // ---- weather icons (top right in the world) ----
  thing('wx-partly', 'A weather icon: a bright yellow sun with chunky rays peeking out from behind a soft puffy white cloud in front of it.'),
  thing('wx-cloudy', 'A weather icon: two overlapping soft puffy clouds, a white one in front of a light grey one.'),
  thing('wx-rain', 'A weather icon: a soft puffy light-grey cloud with five blue teardrop-shaped raindrops falling below it.'),
  thing('wx-drizzle', 'A weather icon: a soft puffy white-grey cloud with just two small blue raindrops falling below it, with a pale yellow sun peeking out at the top edge.'),
  thing('wx-storm', 'A weather icon: a dark slate-grey puffy cloud with one chunky yellow zigzag lightning bolt and a few blue raindrops below it.'),
  thing('wx-snow', 'A weather icon: a soft puffy white-blue cloud with four white six-pointed snowflakes falling below it.'),
  thing('wx-fog', 'A weather icon: a soft pale grey cloud with three wavy horizontal pale grey mist stripes below it.'),
  thing('wx-wind', 'A weather icon: three curly swirling light-blue wind lines blowing to the right, with two small green leaves tumbling along in the wind.'),
  thing('wx-heat', 'A weather icon: a big glaring orange-red sun with wavy heat lines rising, next to a small red thermometer filled to the top.'),
  thing('wx-smog', 'A weather icon: a dull brownish-grey cloud of smog with a hazy dim orange sun half hidden behind it.'),
  thing('tree', 'A round leafy green tree with a brown trunk.'),
  thing('train', 'A modern yellow and blue passenger train, side three-quarter view.'),
  thing('veg', 'A basket full of fresh vegetables: carrots, broccoli, tomato and lettuce.'),
  thing('recycle', 'A green recycling symbol made of three chunky arrows in a triangle.'),
  thing('water', 'A big clear blue water drop.'),
  creature('bee', 'A cute friendly bumblebee flying, yellow and dark-navy stripes.'),
  thing('sweater', 'A cosy knitted orange woollen sweater.'),

  // ---- travel ----
  thing('walk', 'A pair of colourful children\'s sneakers walking, one in front of the other.'),
  thing('car', 'A small red petrol car seen from the front three-quarter view with a little grey exhaust cloud behind it.'),
  thing('bus', 'A green city bus, front three-quarter view.'),
  thing('scooter', 'A light-blue moped scooter, side view.'),
  thing('helicopter', 'A red helicopter.'),
  thing('plane', 'A white and blue passenger aeroplane flying.'),
  thing('ecar', 'A small green electric car with a charging cable and plug attached, front three-quarter view.'),
  thing('suv', 'A very big dark-grey off-road SUV with huge tyres and a large dark exhaust cloud behind it.'),
  thing('smoke', 'A dark grey puffy smoke cloud.'),
  // A person pops into the world: a quick puff of magic cloud.
  thing('poof', 'A cartoon magic poof: a round burst of fluffy white puffy cloud balls in a ring, bulging outward as if something just appeared in the middle, with very light blue-grey shading and four small bright yellow four-pointed sparkle stars around it. Seen straight from the front.'),
  thing('leaf', 'One single simple green leaf with a classic pointed oval shape, a short stem and a lighter central vein.'),

  // ---- bike game ----
  creature('rider', 'A happy child wearing a helmet riding a bicycle, seen from behind (rear view, riding away from the viewer), full body with the whole bike visible. Floating on the flat background: no road, no ground line, no shadow.'),
  thing('factory', 'A small factory with two chimneys blowing dark grey smoke.'),
  // The coal power plant of Kanjereiland (job 'factory'): the village's power, switched off once the windmills turn.
  // Painted without smoke: the game blows its puffs out of the chimney top while it runs (engine.ts, puffs).
  thing('kolencentrale', 'A small coal-fired power station for a village, front three-quarter view. A sturdy grey concrete power hall with a few small square windows and a big rolling door; on its left one tall round brick-red and white striped chimney rising high above everything, with an open empty top; on the right a short wide light-grey cooling tower with curved sides; in front a big heap of black coal lumps and a small conveyor belt carrying coal up into the hall; a few thick electricity cables run from the roof to a small pylon. No smoke, no steam, no clouds anywhere: the chimney and the cooling tower are clean at the top.'),

  // ---- lab ----
  creature('polarbear', 'A cute white polar bear cub sitting, with a clear dark-navy outline.'),
  creature('polarbear-worried', 'The same polar bear cub as in the reference image: identical design, proportions, colours, outline and art style, sitting in the same way. Only the expression and arms change: it looks worried and a bit uneasy, eyebrows raised in the middle, a small wobbly frown, one paw nervously at its mouth, one small light-blue sweat drop on its forehead.', { ref: 'polarbear' }),
  creature('polarbear-sad', 'The same polar bear cub as in the reference image: identical design, proportions, colours, outline and art style, sitting in the same way. Only the expression and arms change: it is very hot and sad: droopy eyes with a big shiny tear, a sad open frown, two light-blue sweat drops, flushed pink-red cheeks, fanning itself with one paw.', { ref: 'polarbear' }),
  creature('polarbear-happy', 'The same polar bear cub as in the reference image: identical design, proportions, colours, outline and art style, sitting in the same way. Only the expression and arms change: it is overjoyed: big happy closed-eye smile with an open mouth, both paws raised high in a cheer, rosy cheeks.', { ref: 'polarbear' }),
  thing('house', 'A small cosy house with a red roof and a blue door.'),
  // Houses for the solar panels on Stadseiland: each with one big roof slope to the right, facing the viewer, room for panels.
  thing('huis-a', 'A tall narrow town house with light-blue walls, a dark-grey steep roof whose big right-hand slope faces the viewer, a white front door, two white-framed windows and a small round attic window. Seen from the front, slightly from above and a bit from the right, like a house in an isometric town.'),
  thing('huis-b', 'A wide low bungalow with mint-green walls, an orange-brown tiled roof whose big right-hand slope faces the viewer, a yellow front door, a big window with a flower box under it. Seen from the front, slightly from above and a bit from the right, like a house in an isometric town.'),
  thing('huis-c', 'A cosy brick town house with warm red-brown brick walls, a dark-blue roof whose big right-hand slope faces the viewer, a green front door with a little lamp, white window frames. Seen from the front, slightly from above and a bit from the right, like a house in an isometric town.'),
  thing('huis-a-zon', 'The same house as in the reference image: identical shape, angle, colours, door, windows and art style. Only change: the big right-hand slope of the roof is now covered with neat blue solar panels with a white grid of cells, lying flat on the roof and following the slope.', { ref: 'huis-a' }),
  thing('huis-b-zon', 'The same house as in the reference image: identical shape, angle, colours, door, windows and art style. Only change: the big right-hand slope of the roof is now covered with neat blue solar panels with a white grid of cells, lying flat on the roof and following the slope.', { ref: 'huis-b' }),
  thing('huis-c-zon', 'The same house as in the reference image: identical shape, angle, colours, door, windows and art style. Only change: the big right-hand slope of the roof is now covered with neat blue solar panels with a white grid of cells, lying flat on the roof and following the slope.', { ref: 'huis-c' }),
  creature('snowman', 'A snowman with a carrot nose, an orange scarf and a small hat.'),
  thing('cactus', 'A green cactus in dry cracked sand.'),
  thing('thermometer', 'A red liquid thermometer.'),
  thing('ice', 'A light-blue block of ice (iceberg chunk).'),
  thing('wave', 'A curling blue ocean wave with white foam.'),

  // ---- garden rewards (tree and bee are reused from above) ----
  thing('g-sprout', 'A tiny green seedling sprout growing from a small mound of soil.'),
  plant('g-daisy', 'A small daisy plant: a low tuft of green leaves with five little white daisy flowers with yellow centres on short thin stems.'),
  plant('g-sunflower', 'A tall sunflower with a green stem and leaves.'),
  creature('g-butterfly', 'A butterfly with orange and yellow wings.'),
  thing('g-pine', 'A dark green pine tree.'),
  creature('g-ladybug', 'A cute red ladybug with black spots.'),
  plant('g-tulip', 'A small clump of three red tulips with green stems and long leaves.'),
  creature('g-bird', 'A small cheerful blue bird.'),
  plant('g-mushroom', 'A red mushroom with white dots, with a smaller one next to it, both growing up out of the forest floor.'),
  creature('g-squirrel', 'A cute orange-brown squirrel holding an acorn.'),
  plant('g-blossom', 'A young blossoming fruit shrub: a short brown trunk splitting into a few branches full of white blossoms and fresh green leaves.'),
  creature('g-hedgehog', 'A cute brown hedgehog walking on all four short legs, seen from the side and a little from the front, with its pointy nose forward and its spines on its back, the way a real hedgehog walks. Only the hedgehog: no ground, no grass, no patch or oval under its feet.'),
  thing('g-apple', 'A shiny red apple with a green leaf.'),
  thing('peer', 'One ripe juicy yellow-green pear with a short brown stalk and one small green leaf.'),
  thing('kersen', 'Two shiny dark-red cherries hanging together on their joined green stalks, with one small green leaf.'),
  // Things that drop out of a tree when you shake it (g-apple above is one of them too).
  thing('g-acorn', 'A brown acorn with its little textured cap and a short stem.'),
  thing('g-pear', 'A ripe yellow-green pear with a brown stem and one green leaf.'),
  thing('g-pinecone', 'A brown pine cone with rounded open scales.'),
  thing('g-coconut', 'A round brown hairy coconut.'),
  creature('g-frog', 'A cute green frog sitting.'),
  plant('g-wheat', 'A small clump of ripe wheat growing in the field: about seven thin golden stalks standing up, each with a golden wheat ear on top, a few long leaves.'),
  creature('g-duck', 'A real mallard duck swimming on a pond, seen from the side facing left: a female mallard with mottled warm brown feathers, an orange-brown bill, a dark eye stripe and a small blue patch on the wing. Her body floats low and flat like a little boat, the tail tipped up at the back, the neck short and upright. Only the part above the water is drawn: the bottom of the body is a straight horizontal line at the waterline, so no legs and no feet are visible. Friendly but true to a real duck, not a baby duckling. No water, no ripples, no reflection.'),
  plant('g-strawberry', 'A low bushy strawberry plant: a clump of green three-part leaves, two small white flowers, and three ripe red strawberries hanging down on thin stems near the ground.'),
  creature('g-rabbit', 'A cute brown rabbit sitting.'),
  thing('g-rainbow', 'A rainbow arc with red, orange, yellow, green and blue bands, with a small white cloud at each end.'),

  // ---- the shop's surprise package, and the special plants that only come out of it ----
  thing('gift', 'A wrapped present: a cube-shaped gift box in bright yellow wrapping paper, tied with a wide red ribbon and a big red bow on top. The dark outline is the outermost edge: no white border or halo around it.'),
  plant('g-pumpkin', 'A low pumpkin plant seen from the side: a big round orange pumpkin resting heavily on the patch of earth at the very bottom, its short stem attached to a low green vine that creeps along the ground, with three big green leaves and one yellow flower close to the ground behind it. The pumpkin touches the ground; nothing hangs in the air.'),
  plant('g-clover', 'A low clump of clover: many small round three-part green leaves on short stems, one leaf in front with four leaves, and two round white clover flowers.'),
  plant('g-cornflower', 'A small cornflower plant: three bright blue cornflowers on thin green stems with narrow leaves.'),
  // Every later island has special plants of its own in the package (SURPRISE in map.ts).
  // Stadseiland: what grows between the paving stones and on a balcony.
  plant('g-hollyhock', 'A tall hollyhock plant: one tall straight green stem with big round soft green leaves low down, and many big round bright yellow and red open flowers all along the upper half of the stem, a few small green buds at the very top.'),
  plant('g-dandelion', 'A low dandelion plant: a flat rosette of long jagged green leaves, two bright yellow dandelion flowers on hollow stems, and one taller stem with a round white fluffy seed head (a dandelion clock), with two seeds with tiny parachutes flying off it.'),
  plant('g-nasturtium', 'A low bushy nasturtium plant: many round flat bright-green leaves like little umbrellas on thin stems, and five open orange and yellow nasturtium flowers between them.'),
  // Boereneiland: from the field and the kitchen garden.
  plant('g-carrot', 'A carrot plant growing in the vegetable garden: a big bushy bunch of feathery bright-green carrot leaves standing up straight out of the earth. Only a thin orange ring, the very top of the carrot, peeks out of the patch of earth where the leaves begin: the carrot itself is hidden under the ground and cannot be seen. No whole carrot visible.'),
  plant('g-cabbage', 'A green cabbage growing in the vegetable garden: a big round firm head of tightly folded pale-green leaves in the middle, surrounded by a few large open darker-green outer leaves with light veins, low on the ground.'),
  plant('g-lupine', 'A lupin plant: a clump of hand-shaped green leaves with five tall upright spikes of small yellow and blue pea-like flowers, cone-shaped and pointed at the top.'),
  // IJseiland: plants of the tundra, growing out of a little patch of snow and earth like the snowdrop.
  thing('g-cottongrass', 'A clump of cotton grass growing out of a little mound of white snow with some brown earth: about seven thin green grass stalks with long narrow leaves, each stalk topped with a round soft fluffy white tuft like cotton wool.'),
  thing('g-cloudberry', 'A low cloudberry plant growing out of a little mound of white snow with some brown earth: three round crinkled green leaves with wavy edges on short stems, one white five-petal flower and two plump round orange-amber berries made of little round bumps, like a raspberry.'),
  thing('g-crowberry', 'A low crowberry shrub growing out of a little mound of white snow with some brown earth: a creeping evergreen dwarf shrub with many small needle-like dark-green leaves on short woody red-brown twigs, and about eight small round shiny black berries between them.'),
  // Waterland: by the ditch.
  plant('g-cattail', 'A clump of cattail (bulrush) growing in wet earth: four tall straight green stems with long flat green leaves, three of them topped with a fat brown velvety sausage-shaped seed head and a thin spike above it.'),
  plant('g-meadowsweet', 'A meadowsweet plant: upright reddish-green stems with dark-green feathery leaves, topped with big frothy fluffy clusters of tiny creamy-white flowers.'),
  plant('g-buttercup', 'A low buttercup plant: a clump of deep-green hand-shaped jagged leaves and five shiny bright-yellow cup-shaped buttercup flowers on thin green stems.'),
  // Koraalzee: from a warm garden by the beach.
  plant('g-pineapple', 'A pineapple plant: a low rosette of long stiff spiky blue-green leaves, with one golden-yellow pineapple with a crown of spiky green leaves standing upright in the middle on a short stalk.'),
  plant('g-banana', 'A small banana plant: a smooth green trunk with a few huge long bright-green leaves, one a little torn at the edge, and a bunch of green-yellow bananas pointing upward hanging below the leaves, with a dark red flower bud dangling below the bunch.'),
  plant('g-aloe', 'An aloe vera plant: a rosette of thick fleshy pointed grey-green leaves with small soft teeth along the edges and a few pale spots, and one tall thin stalk with a cluster of small tube-shaped orange flowers.'),

  // ---- plants the shop only sells once you have reached a later island (two per island) ----
  plant('g-flowerbox', 'A bushy red geranium plant: round green leaves and several round clusters of bright red flowers on upright stems, with a few yellow marigolds growing next to it.'),
  plant('g-tomato', 'A tomato plant growing in the vegetable garden: a green leafy stem tied to a thin wooden stake standing in the ground, with three round red tomatoes and one green tomato hanging from it.'),
  plant('g-corn', 'A tall green corn (maize) plant with long leaves and one big yellow corn cob showing.'),
  plant('g-poppy', 'A small poppy plant: two bright red poppy flowers with black centres on thin green stems, one closed green bud and a few jagged leaves.'),
  thing('g-snowdrop', 'A snowdrop plant: three small white drooping bell-shaped flowers on green stems with narrow green leaves, growing out of a little mound of white snow.'),
  thing('g-snowpine', 'A small dark green pine tree with thick white snow lying on its branches.'),
  thing('g-palm', 'A small palm tree with a curved brown trunk, big green fronds and two brown coconuts.'),
  plant('g-hibiscus', 'A small hibiscus shrub: a bushy plant with glossy green leaves and three big orange-red hibiscus flowers with long yellow stamens.'),
  // ---- more plants that Oma's shop unlocks job by job (SEEDS in map.ts) ----
  plant('g-marigold', 'A small bushy marigold plant: a low clump of fresh green feathery leaves with five round, frilly, bright orange marigold flowers.'),
  plant('g-forgetmenot', 'A low clump of forget-me-nots: many tiny sky-blue five-petal flowers with little yellow centres, in small bunches on thin green stems with soft oval leaves.'),
  plant('g-pepper', 'A bell pepper plant growing in the vegetable garden: a bushy green plant with glossy leaves, two shiny red bell peppers and one green bell pepper hanging from its branches.'),
  plant('g-basil', 'A low bushy basil herb plant: many big glossy bright-green rounded leaves on short upright green stems, a few small white flower spikes on top.'),
  plant('g-potato', 'A potato plant in the field: a bushy green leafy plant with a few small white potato flowers with yellow centres on top, and two brown potatoes peeking out of the earth at its foot.'),
  plant('g-bean', 'A runner bean plant climbing up a thin wooden pole standing in the ground: green heart-shaped leaves, a few small red flowers and three long green bean pods hanging down.'),
  plant('g-arcticpoppy', 'A small arctic poppy plant: three bright yellow cup-shaped poppy flowers on thin hairy green stems above a low tuft of grey-green leaves, with a little white snow at its foot.'),
  plant('g-birdofparadise', 'A bird-of-paradise plant: big long paddle-shaped green leaves on long stalks, and two flowers that look like the head of a crested bird, with bright orange petals sticking up and a dark blue tongue.'),
  plant('g-mangrove', 'A young mangrove shrub on the beach: a small bushy tree with a round crown of glossy green leaves, standing on many thin curved brown stilt roots that arch out over the sand.'),
  // On things in the shop that are not for sale yet.
  thing('doeboek', 'A thick, chunky children\'s scrapbook sticker album, closed, seen slightly from the front at an angle: a leafy green hardcover with rounded corners, a big yellow star and a small green leaf on the cover, a red ribbon bookmark hanging out at the bottom, and a few colourful stickers (a tiny tree, a sun, a fish) peeking out from between the cream pages.'),
  thing('lock', 'A closed padlock seen from the front: a chunky golden-yellow body with a dark keyhole in the middle and a thick grey steel shackle on top.'),

  // ---- the island: things you carry and use ----
  thing('watering-can', 'A blue garden watering can with a long spout and a round handle, seen from the side.'),
  thing('shovel', 'A garden spade with a wooden handle and a shiny grey metal blade, standing upright.'),
  thing('seeds', 'A small paper seed packet, cream coloured paper with a yellow folded top edge and a simple red flower printed on the front.'),
  // The same packet without a picture: the game draws on it what is really inside.
  thing('packet', 'The same paper seed packet as in the reference image: identical shape, angle, colours and art style. Only the front changes: the red flower is gone, the front is plain empty cream coloured paper with nothing printed on it.', { ref: 'seeds' }),
  thing('part-mast', 'The tower of a wind turbine: one long white tapered steel pole lying flat on its side, perfectly horizontal.'),
  thing('part-motor', 'The nacelle of a wind turbine: a white rounded generator housing with a red nose cone at the front and a small yellow lightning bolt symbol on its side.'),
  thing('part-blades', 'The rotor of a wind turbine: three long slim white blades joined to a red hub in the middle, seen from the front.'),
  thing('stump', 'A short tree stump with light tree rings on top and brown bark.'),
  thing('crate', 'A low wide wooden planter crate filled with dark soil, with three small green tree seedlings growing in a row.'),
  thing('point', 'A round golden coin with one big green leaf in the middle.'),
  thing('wrench', 'A grey metal spanner wrench with a red rubber grip on the handle, standing upright.'),
  // The boat at the pier in the world. The game draws the player between the sails and the hull,
  // so the top edge of the hull must be one straight horizontal line (see drawBoat in draw.ts).
  thing('boat-world', 'A charming little wooden sailboat for a children\'s adventure, seen exactly from the side (flat side view, no perspective), sailing to the right: the pointed bow is on the right and curves gently upward, the rounded stern is on the left. ' +
    'The hull is a deep, sturdy shape: glossy coral-red planks with one white stripe, three small round brass portholes with light blue glass, and a darker navy-blue band along the bottom. ' +
    'Along the top of the hull runs a warm honey-coloured wooden rail that is one perfectly straight horizontal line from stern to bow. ' +
    'A tall wooden mast stands a little right of the middle, with a small green pennant flag at the very top. ' +
    'Behind the mast (to the left, over the back of the boat) a big curved cream-white mainsail with thin seam lines and a wooden boom along its bottom edge; ' +
    'in front of the mast (to the right) a smaller sunny-yellow front sail that reaches down to the bow. A thin rope from the mast top to the bow. ' +
    'A round red-and-white life ring hangs on the side of the hull near the stern. Nobody on board. No water, no waves.', { size: 640 }),
  thing('boat', 'A small toy-like sailboat seen from the side: a coral-red hull with one white stripe, a wooden mast, a big white sail on the right and a smaller yellow sail on the left. No water, no waves, no flag.'),
  // The wind turbine workshop on Kanjereiland: inside you solve the puzzle and get a turbine to build on the hill.
  thing('workshop', 'A small cosy wooden workshop where wind turbines are made, with a red roof and a wide open double door showing a dark inside. On the roof ridge stands a small white wind turbine with three blades. Two long white wind turbine blades lean against the side wall of the workshop, and in front of the door stands a small wooden cart with a white turbine hub with a pointed nose on it. Above the door a round wooden sign with a little white wind turbine painted on it. Seen from the front, slightly from above.'),
  thing('kit', 'A big wooden shipping crate with a white wind turbine symbol painted on the front, closed with rope.'),

  // ---- Stadseiland ----
  thing('flat', 'A tall friendly apartment building with five floors, many windows with coloured curtains, small balconies with plants and a flat roof. Seen from the front, slightly from above.'),
  thing('school', 'A cheerful red brick primary school building with a big clock above the double door, large windows and a small bell tower. Seen from the front, slightly from above.'),
  thing('busdepot', 'A bus garage: a wide low building with a rounded roof and one big open door, with the front of a friendly yellow bus looking out. Seen from the front, slightly from above.'),
  thing('klimaatlab', 'A cheerful small science lab building for children: a round white building with a big glass greenhouse dome on top with green plants growing inside it, a red weather vane on the dome, a big round red-and-white thermometer on the front wall, a small satellite dish, and an open light-blue door. Seen from the front, slightly from above.'),
  thing('ijsschots', 'A flat floating ice floe seen from slightly above: a wide, low, flat slab of white ice with light-blue sides and a few soft snow bumps on top. It is flat on top so something could sit on it.'),
  // The greenhouse lab (src/games/Lab.tsx): ice that lies on land, far away. It shrinks as the island warms, and that makes the sea rise.
  thing('landijs', 'A thick sheet of land ice, a small ice cap lying on the ground: one wide, low, rounded dome of white snow and light-blue ice, about three times as wide as it is tall, highest in the middle, with a few light-blue crevasse lines on top and a low rounded light-blue ice cliff along its front edge. Its bottom edge is wide, flat and straight, where the ice lies on the land. No water, no sea, no mountain, no rock, no animals.'),
  thing('zonnewinkel', 'A small workshop building with a sloping roof completely covered with blue solar panels, an open door and a yellow sun on a round sign above the door. Seen from the front, slightly from above.'),
  thing('pomp', 'A bicycle floor pump: an upright orange cylinder with a T-shaped handle on top, a small foot plate and a short black hose.'),
  thing('paneel', 'A blue solar panel with a white grid of cells, tilted on a small metal ground stand.'),
  thing('stoplicht', 'A traffic light on a tall pole with red, orange and green lamps.'),
  // Traffic that drives over the streets: every vehicle seen exactly from the side (driving to the
  // right; mirrored for left), from the front (coming towards you) and from the back (driving away).
  ...vehicle('drive-car', 'A small friendly red family hatchback car', 'car'),
  ...vehicle('drive-suv', 'A very big bulky dark-grey SUV with huge black tyres and a roof rack', 'drive-car-r', 'drive-car-u'),
  ...vehicle('drive-ecar', 'A small round friendly green electric car with a little white lightning-bolt symbol on the door, no cable, no plug', 'drive-car-r'),
  ...vehicle('drive-bus', 'A long friendly yellow school bus with many windows in a row and black bumpers', 'drive-car-r'),
  ...vehicle('drive-taxi', 'A small light-blue city car with a white roof', 'car'),
  thing('licht-rood', `${SAME_LIGHT} only the top red lamp is lit and glowing brightly; the orange and green lamps are dark grey and off.`, { ref: 'stoplicht' }),
  thing('licht-oranje', `${SAME_LIGHT} only the middle orange lamp is lit and glowing brightly; the red and green lamps are dark grey and off.`, { ref: 'stoplicht' }),
  thing('licht-groen', `${SAME_LIGHT} only the bottom green lamp is lit and glowing brightly; the red and orange lamps are dark grey and off.`, { ref: 'stoplicht' }),
  thing('voet-rood', `${SAME_WALK} the top lamp glows bright red with a white-outlined red standing person pictogram (standing still, arms down); the bottom lamp is dark grey and off.`, { ref: 'stoplicht' }),
  thing('voet-groen', `${SAME_WALK} the bottom lamp glows bright green with a green walking person pictogram (mid-stride); the top lamp is dark grey and off.`, { ref: 'stoplicht' }),
  thing('koelkast', 'A white kitchen refrigerator with a freezer door on top and a handle.'),
  thing('kachel', 'A white electric room heater with glowing orange bars.'),
  // More things that stay on when nobody is home (the switches puzzle on Stadseiland).
  thing('diepvries', 'A tall white upright kitchen freezer with three plain empty drawers seen through a frosty door (no labels, no writing, no display), a light-blue snowflake sticker and a handle, in the same art style as the refrigerator in the reference image.', { ref: 'koelkast' }),
  thing('aquarium', 'A small rectangular glass fish tank on its own: clear blue water, two little orange fish, green water plants and pebbles at the bottom, a small black air pump on the side with a stream of round bubbles rising in the water, and a little lamp on the lid.'),
  thing('rookmelder', 'A round white smoke alarm as it hangs on a ceiling, seen at a slight angle from below: a flat white disc with little vent slits around the edge, a round test button in the middle and a small glowing red light.'),
  creature('duif', 'A cute grey city pigeon standing.'),
  creature('kat', 'A cute orange tabby cat sitting.'),
  creature('mus', 'A cute little brown sparrow standing, with a clean thick dark-navy outline.'),

  // ---- Boereneiland ----
  thing('schuur', 'A big red wooden farm barn with a white-trimmed wide open double door and a hayloft window. Seen from the front, slightly from above.'),
  // De Waag: the weigh house where you weigh what plant food and meat cost the earth (game 'waag').
  thing('waag', 'A small, cosy old Dutch weigh house: a square building of warm orange-red bricks with a stepped gable on top, white window frames, a wide arched open wooden door in the middle with dark inside, and above the door a big golden balance scale hanging from a wooden beam, with two round golden pans. Seen from the front, slightly from above.', { size: 480 }),
  // The balance inside De Waag (Waag.tsx, Scale), in three parts that the game puts together and tips:
  // the stand, the beam that turns on it, and one pan that hangs from each end of the beam.
  thing('waag-stand', 'The stand of an old-fashioned golden balance scale, without its beam and without pans: one tall, slender, perfectly upright polished brass column with a few decorative rings, on a wide, low, rounded dark wooden base with a brass trim. At the very top of the column a small round brass knob where the beam will rest. Seen exactly from the front. Much taller than it is wide. Nothing else.', { size: 520, trim: true }),
  thing('waag-balk', 'The beam of an old-fashioned golden balance scale, shown on its own: one long, straight, perfectly horizontal polished brass bar, slightly thicker in the middle, with a round brass hub with a dark pin in the exact centre, and at each of the two ends a small brass ring hanging down. Seen exactly from the front. Very much wider than it is tall. Nothing else.', { size: 640, trim: true }),
  thing('waag-schaal', 'One hanging pan of an old-fashioned golden balance scale, shown on its own: a small brass ring at the very top, from which three thin brass chains run down and spread out to the rim of a wide, shallow, round polished brass dish. The dish is seen from the front and slightly from above, so its rim is a wide flat ellipse and its inside is visible. The dish is empty. Seen exactly from the front. Nothing else.', { size: 420, trim: true }),
  thing('voerbak', 'A small round wooden feeding bowl for farm animals, filled to the top with yellow grain kernels, little brown feed pellets and a few soybeans. Seen slightly from above.', { size: 240 }),
  thing('stuk-land', 'One square tile of farmland seen slightly from above: a thick slab of brown earth with fresh short green grass on top, like a little square piece cut out of a meadow. Nothing on it.', { size: 240 }),
  thing('waterput','A round stone water well with a small wooden roof, a rope and a wooden bucket.'),
  thing('zaadkraam', 'A small wooden market cart with shelves full of colourful paper seed packets and little flower pots.'),
  thing('kist', 'An empty open wooden market crate, seen slightly from above.'),
  thing('tomaat', 'A ripe red tomato with a green stalk.'),
  thing('sla', 'A fresh green head of lettuce.'),
  // ---- crops growing in the field on Boereneiland, before they are harvested ----
  plant('veld-wortel', 'A carrot growing in the vegetable garden: a bushy tuft of green feathery carrot leaves, with the round orange top of the carrot just peeking out of the earth.'),
  plant('veld-tomaat', 'A ripe tomato plant growing in the vegetable garden: a green leafy stem tied to a thin wooden stake standing in the ground, full of round red tomatoes.'),
  plant('veld-sla', 'A head of lettuce growing in the vegetable garden: a wide, round, fresh green lettuce head that sits directly on the earth, with its outer leaves spread flat over the ground. Lettuce has no stem: the leaves start right at the earth. It is wider than it is tall.'),
  thing('bijenhotel', 'A wooden insect hotel on a short post: a little house shape filled with bamboo tubes and drilled wood blocks.'),
  creature('koe', 'A cute black and white dairy cow standing.'),
  creature('kip', 'A cute white hen with a red comb.'),
  creature('schaap', 'A cute fluffy white sheep.'),
  creature('varken', 'A cute happy light-coloured pig.'),
  thing('tractor', 'A friendly green farm tractor with big black tyres, seen from the side.'),
  thing('bord', 'A white dinner plate with cooked orange carrot slices and green peas.'),
  thing('meel', 'A paper sack of white flour with a little heap of flour and a wooden scoop.'),
  thing('brood', 'A whole loaf of brown bread.'),
  thing('boterham', 'A slice of brown bread with yellow cheese on a small plate.'),
  thing('appeltaart', 'A round apple pie with a golden lattice crust, one slice cut.'),
  thing('kaas', 'A big round yellow Dutch cheese with one wedge cut out.'),
  thing('honing', 'A glass jar of golden honey with a wooden honey dipper.'),
  thing('melk', 'A plain glass bottle full of white milk with a blue cap, next to a full glass of milk. The bottle has no label at all.'),
  thing('ei', 'A white egg in a blue egg cup.'),
  thing('ei-los', 'One single fresh hen\'s egg standing upright, slightly tilted: a smooth oval egg, warm light-brown shell with a few tiny darker speckles and a small glossy highlight. Nothing else: no egg cup, no nest, no straw, no ground.', { size: 200 }),
  // ---- the bigger farm (Boereneiland 2): buildings, the tractor you drive, the mill, the market ----
  thing('boerderij', 'A cosy Dutch farmhouse: white walls, a big sloping thatched brown roof, a green front door, green shutters, a little chimney, a rain gutter with a downpipe at the corner. Seen from the front, slightly from above.', { size: 480 }),
  thing('stal', 'A long low wooden cow stable: dark red wooden walls, a grey corrugated roof, a big open stable door in the middle with dark inside, small square windows. Seen from the front, slightly from above.', { size: 480 }),
  thing('stal-vol', 'Exactly ONE building: the same single long low cow stable as in the reference image (one building only, the same size and position), but far too full: in the open stable door in the middle, three cute black and white cow heads are squeezed together looking out, and in each small window one cow head peeks out. Identical building, colours and art style; nothing behind it, no second building.', { ref: 'stal', size: 480 }),
  thing('kippenhok', 'A small wooden chicken coop on short legs: a little red wooden house with a sloping roof, a tiny round door with a wooden ramp going down to the ground, a nest box on the side.', { size: 400 }),
  thing('molen', 'A Dutch grain windmill WITHOUT its sails: a tall eight-sided body covered in brown thatch on a round red brick base with a small green door, a little balcony around the middle, a pointed cap on top, and only a small round wooden hub at the top front where the sails would be attached. No sails, no blades.', { size: 480 }),
  thing('molen-wieken', 'Only the four sails of a Dutch windmill, seen exactly from the front, flat, forming a perfect plus-sign cross: four long wooden lattice sails of equal length, each a narrow rectangle of crossed wooden slats with a white cloth, meeting at a round dark wooden hub exactly in the centre of the image. Nothing else.', { size: 480 }),
  thing('trekker', 'A small friendly open farm tractor without a cabin, seen exactly from the side (flat side view, no perspective), driving to the right: front of the tractor on the right. Bright red bonnet, a big black rear wheel on the left and a small black front wheel on the right, an empty black seat on top above the rear wheel, a steering wheel in front of the seat, a short silver exhaust pipe. Nobody sits on it.', { size: 420 }),
  // The tractor seen from the front and from behind, for driving up and down (like the bike).
  thing('trekker-d', 'The same small open farm tractor as in the reference image, now seen exactly from the front, driving straight towards the viewer: the bright red bonnet with two round headlights in the middle, the two small black front wheels left and right below it, the two big black rear wheels sticking out wider behind it on both sides, and above the bonnet the steering wheel and the empty black seat behind it. Identical colours and art style. Nobody sits on it.', { ref: 'trekker', size: 420 }),
  thing('trekker-u', 'The same small open farm tractor as in the reference image, now seen perfectly straight from behind (not at an angle, completely symmetrical, left and right exactly the same), driving straight away from the viewer: the two big black rear wheels seen edge-on as tall dark tyres on the far left and far right, with red mudguards over them, the empty black seat with its backrest exactly in the middle on top, the top of the steering wheel just visible above it, a small tow hitch in the middle at the bottom. No side of the tractor is visible. Identical colours and art style. Nobody sits on it.', { ref: 'trekker', size: 420 }),
  // One wheel, drawn turning in the side view (the wheels are cut out of `trekker` in code).
  thing('trekker-wheel', 'One single big black tractor tyre with deep chunky tread all around and a grey metal hub with round bolts in the middle, seen exactly from the side so it is a perfect circle, standing alone. Same art style and colours as the wheels in the reference image.', { ref: 'trekker', size: 320 }),
  // Oma Tine's shop on Kanjereiland. Oma herself is drawn behind the counter by the game, and the
  // name goes on the empty sign in code (so it can be translated).
  thing('winkel', 'A cosy small wooden shop stall seen straight from the front: two wooden posts holding a scalloped awning with broad red and cream stripes, and above the awning an empty plain light wooden sign board with nothing written on it. Below, a wide wooden counter at about a third of the height, with on top of it a neat stack of folded colourful T-shirts, a small basket of paper seed packets and a little woolly hat. Between the counter and the awning the stall is completely open and empty: nobody stands in it, and there is no back wall, so the plain background shows through.', { size: 480 }),
  // The same stall on IJseiland: it must keep the shape of `winkel` exactly, because the game measures
  // where Oma stands and where the sign is on that picture.
  thing('winkel-ijs', 'Exactly the same shop stall as in the reference image, with identical shape, size, proportions, position in the picture, camera angle and art style: the same two posts, the same scalloped awning at the same height, the same empty plain sign board above it with nothing written on it, the same wide counter at the same height. Only now it is an arctic version for a snowy polar island: the wood is a cooler, weathered grey-brown, the awning stripes are icy light blue and white, an even layer of soft white snow lies along the top of the awning and on top of the sign board (all snow rests on the stall itself, nothing floats), a row of small icicles hangs from the scalloped edge of the awning, and a little snow lies on the ends of the counter. On the counter: a neat stack of folded thick knitted woolly sweaters, a red woolly hat with a pompom, a pair of mittens, and a small basket of paper seed packets. Between the counter and the awning the stall is completely open and empty: nobody stands in it, and there is no back wall, so the plain background shows through.', { ref: 'winkel', size: 480 }),
  thing('marktkraam','A wooden market stall with a striped green and white awning, a wooden counter with empty wooden crates on it, seen from the front, slightly from above.', { size: 440 }),
  thing('marktkraam-kisten', 'The same wooden market stall as in the reference image (same wood, same green and white striped awning, same art style), seen straight from the front, but its counter is now a wide display: eight empty shallow open wooden crates in two neat rows of four, the back row standing a step higher than the front row, every crate completely empty and open on top so you can see inside. Nothing in the crates, nothing else on the counter.', { ref: 'marktkraam', size: 520 }),
  thing('vrachtwagen', 'A big white delivery lorry with a closed white box trailer, seen exactly from the side, driving to the left. A small globe sticker and an airplane sticker on the side of the box (no text). Grey exhaust pipe.', { size: 480 }),
  thing('regenton', 'A green plastic rain barrel standing on a low wooden stand, with a lid and a small brass tap near the bottom.'),
  thing('composthoop', 'An open wooden compost bin made of horizontal wooden slats, filled with a heap of dark compost, vegetable peels, leaves and an apple core, seen slightly from above.', { size: 400 }),
  thing('composthoop-leeg', 'The same open wooden compost bin as in the reference image (identical slats, lid, angle and art style), but EMPTY: only a thin layer of brown earth on the bottom inside, no peels, no fruit, no leaves.', { ref: 'composthoop', size: 400 }),
  thing('composthoop-half', 'The same open wooden compost bin as in the reference image (identical slats, lid, angle and art style), but only half full: a low layer of vegetable peels, a carrot top, eggshells and some brown cow manure with straw, well below the rim.', { ref: 'composthoop', size: 400 }),
  thing('composthoop-klaar', 'The same open wooden compost bin as in the reference image (identical slats, lid, angle and art style), now full of finished compost: a heap of dark black-brown crumbly rich earth up to the rim, with two small pink earthworms peeking out. No peels and no fruit any more.', { ref: 'composthoop', size: 400 }),
  thing('vogelverschrikker', 'A friendly scarecrow on a wooden pole: straw hat, checked blue shirt with straw sticking out of the sleeves, a smiling sack face with button eyes. It is a decoration, a sack with a painted smile.', { size: 400 }),
  thing('sleutel', 'A big old-fashioned tractor key with a red rubber head on a little ring.'),
  plant('veld-aardappel', 'A potato plant growing in the vegetable garden: a bushy clump of dark green leaves with a few small white and yellow flowers, and two round light-brown potatoes peeking out of the earth at its foot.'),
  plant('veld-bonen', 'A green bean plant growing in the vegetable garden: a leafy plant climbing up a thin wooden stick that stands in the ground, with many long green bean pods hanging from it.'),
  thing('aardappel', 'Two light-brown potatoes with a bit of earth on them.'),
  thing('bonen', 'A handful of long fresh green bean pods.'),
  thing('pompoen', 'A round orange pumpkin with a short green stalk.'),
  thing('aardbeien', 'A small wooden basket full of ripe red strawberries.'),
  thing('schoof', 'A golden sheaf of wheat: a bundle of wheat stalks with the ears on top, tied in the middle with a piece of straw.'),
  thing('schillen', 'A small metal bucket full of vegetable peels, carrot tops, apple cores and eggshells, for the compost.'),
  thing('mest', 'A small metal bucket full of brown cow manure with a bit of straw sticking out, and a few little flies. Cartoon style, funny not dirty.'),
  thing('compost', 'A small metal bucket full of crumbly rich black-brown compost earth with a tiny earthworm on top.'),
  thing('onkruidgif', 'A tall white plastic jerrycan-style bottle of weed killer with a green screw cap and a handle, an orange label with a black warning triangle and a small wilted brown leaf icon on it. Kid friendly, no skull.'),
  thing('gif-fles', 'A small dark brown plastic bottle of insect poison with a red child-proof cap and a yellow label with a black warning triangle and a small crossed-out bug icon on it. Kid friendly, no skull.'),
  thing('chemobox', 'A sturdy red plastic chemical-waste collection box with a closed hinged lid and a carry handle on top, and on its front a white label with a small black warning triangle (exclamation mark). Seen slightly from the front and above.'),
  thing('compost-leeg', 'The same small metal bucket as in the reference image (identical shape, handle, angle and art style), but completely EMPTY: you can see the metal inside and bottom, just a few dark crumbs of earth left, no worm.', { ref: 'compost' }),
  // Inside the compost heap (Compost.tsx): the heap seen close up, its worms, and what you may (not) put in.
  thing('hoop-binnen', 'A big wide low mound of compost seen from the side, much wider than tall, filling the whole width: crumbly rich dark-brown earth with lighter brown and black crumbs, little bits of half-rotten leaves, a few eggshell pieces, a bit of straw and a carrot peel mixed in. The top is a gentle rounded hill. Nothing else around it.', { aspect: '16:9', size: 1200 }),
  creature('worm', 'A cute friendly earthworm standing upright, as if it just popped its head out of a hole in the ground: a soft round warm reddish-brown body with light ring segments and a lighter band near the top, big friendly dark eyes with a white sparkle, a small happy smile, rosy orange cheeks. Only its upper body is shown; the bottom is cut off straight and flat, as if the rest is still under the ground. No arms, no legs.', { size: 320 }),
  // Inside the insect hotel (BeeHotel.tsx): the hotel opened up like a doll's house, and who lives there.
  thing('bijenhotel-binnen', 'The same wooden insect hotel as in the reference image (same wood, roof and art style), but seen straight from the front, big and opened up like a doll\'s house: under the pointed roof a tall wooden frame divided by thick wooden planks into exactly six equal square rooms, in three rows of two. Every room is completely empty: a cosy warm dark-brown back wall made of the round ends of hollow bamboo tubes, with soft warm shadow, and nothing inside. No insects, no animals, no post, no ground.', { ref: 'bijenhotel', aspect: '3:4', size: 900 }),
  creature('metselbij', 'A cute friendly fuzzy red mason bee (a wild solitary bee): round fluffy orange-brown body, black fuzzy head, small clear wings, big friendly dark eyes with a white sparkle, a happy smile, rosy cheeks, carrying a little yellow ball of pollen in its arms.', { size: 320 }),
  creature('metselbij-slaap', 'The same cute fuzzy red mason bee as in the reference image (identical design and art style), now fast asleep curled up: eyes closed, a happy sleepy smile, wearing a tiny striped blue nightcap, wings folded.', { ref: 'metselbij', size: 320 }),
  creature('oorworm', 'A cute friendly earwig insect: a long shiny chestnut-brown body, two little curved pincers at its tail, short legs, big friendly dark eyes with a white sparkle, a cheeky grin. Seen from the side.', { size: 320 }),
  creature('gaasvlieg', 'A cute friendly green lacewing insect: a slim light-green body, big clear see-through lace wings with fine green veins, long thin feelers, big shiny golden eyes with a white sparkle, a sweet smile.', { size: 320 }),
  creature('spinnetje', 'A cute small round friendly garden spider: a round light-brown body with a little cream cross pattern, eight thin legs, big friendly dark eyes with a white sparkle, waving one leg hello.', { size: 320 }),
  thing('theezakje', 'A used tea bag with its little string and paper label (no text), a bit wet and brown.'),
  thing('koffiedik', 'A round paper coffee filter full of dark brown used coffee grounds.'),
  thing('batterij', 'One single AA battery, standing upright, with a green and silver wrapper and a small plus sign at the top.'),
  thing('emmer-klaver', 'A wooden bucket full of fresh green clover and grass.'),
  creature('luis', 'One single cute aphid seen from the side, walking: a small round pear-shaped soft body in a bright lime-yellow colour with a clear thick dark-navy outline, big friendly dark eyes with a white sparkle, a cheeky little smile, six thin dark legs, two long thin feelers. Bright yellow-green so it stands out against green leaves. No leaf, no plant, no ground.', { size: 200 }),
  creature('luizen', 'A little crowd of seven tiny cute aphids, on their own with no leaf, no plant and no ground: small round pear-shaped soft bugs in a bright lime-yellow colour, each with a clear thick dark-navy outline, tiny black dot eyes, thin dark legs and two short feelers, some climbing over each other. Bright yellow-green so they stand out against green leaves.', { size: 240 }),
  thing('gifspuit', 'A garden pesticide spray bottle with a pump handle, a grey warning label with a black exclamation mark triangle.'),
  thing('lieveheersbeestjes', 'A small glass jar with a cork lid, with five cute red ladybugs with black spots inside.'),
  thing('pot-leeg', 'The same small glass jar as in the reference image (identical glass, cork lid and art style), but completely empty: no ladybugs and nothing else inside, the cork lid off and lying tilted against the jar.', { ref: 'lieveheersbeestjes' }),
  thing('soja', 'A big jute sack of soy beans, open at the top showing yellow soy beans, with a small picture of a cargo ship on the sack (no text).'),
  thing('burger', 'A beef hamburger in a bun with lettuce and tomato.'),
  thing('worst', 'A grilled sausage.'),
  // ---- the slaughterhouse and the butcher's on Boereneiland (job 'slager'): friendly, clean, nothing scary ----
  thing('slachthuis', 'A small, clean, friendly country farm building: white plastered walls, a dark green sloping roof, a short chimney, a wide closed green wooden double door in the middle with a low ramp of planks leading up to it, a round window on each side of the door, and above the door a small wooden sign with a simple painted silhouette of a pig and a hen (no text). Neat and tidy, nothing scary. Seen from the front, slightly from above.', { size: 480 }),
  thing('slachthuis-open', 'Exactly the same building as in the reference image (identical walls, roof, chimney, windows, ramp, sign and art style, same size and position), but now the green double door in the middle stands wide open, with plain dark shadow inside. Nothing visible inside, nothing else changes.', { ref: 'slachthuis', size: 480 }),
  thing('slagerij', 'A cosy little village butcher\'s shop: a narrow brick shop front with a red and white striped awning, a big shop window with a clean display of sausages, hams and chops on white trays, a glass shop door with a little bell, and a small hanging sign with a painted pig silhouette (no text). Friendly and clean. Seen from the front, slightly from above.', { size: 480 }),
  thing('toonbank', 'A wide, low, clean butcher\'s display counter with a sloping glass front, seen straight from the front: inside, three empty white trays side by side on a bed of fresh green leaves. The trays are completely empty. Light wood and stainless steel.', { size: 520, aspect: '16:9' }),
  thing('ham', 'A whole cooked ham with a golden brown rind, with a little paper frill on the bone end.'),
  thing('karbonade', 'Two raw pork chops on a small white tray, pink meat with a white fat edge, clean and fresh like in a shop.'),
  thing('spek', 'A few slices of raw streaky bacon on a small white tray, pink and white stripes, clean and fresh like in a shop.'),
  thing('kippenpoot', 'One roasted chicken drumstick, golden brown and crispy.'),
  thing('kipfilet', 'Two raw chicken breast fillets on a small white tray, pale pink, clean and fresh like in a shop.'),
  thing('biefstuk', 'A raw beef steak on a small white tray, red meat with a thin white fat edge, clean and fresh like in a shop.'),
  thing('gehakt', 'A neat round heap of raw minced beef on a small white tray, red and pink, clean and fresh like in a shop.'),
  thing('voerzak', 'A big paper sack of farm animal feed, open at the top showing yellow grain and brown feed pellets, with a small printed picture of a grain ear on the front (no text).'),
  thing('zaadkar', 'The same wooden seed cart as in the reference image (same wood, wheels, handle and green and yellow striped awning, same art style), seen straight from the front, but now its display is EMPTY: under the awning, two long straight wooden shelves one above the other, each a plain flat plank with a low front lip, completely empty, wide enough for four seed packets side by side. No packets, no flower pots, nothing on the shelves.', { ref: 'zaadkraam', size: 520 }),
  // ---- seed packets on the seed table of Boereneiland: one per crop, same packet, own picture ----
  thing('zaad-wortel', 'A paper seed packet standing upright, seen straight from the front: a tall rectangular packet of light kraft paper with a folded top edge, and on its front a big clear printed picture of three orange carrots with green tops. Only that one vegetable picture on it, nothing else printed, no flowers, no text.'),
  thing('zaad-sla', 'The same paper seed packet as in the reference image (identical shape, paper colour, fold and art style), but the printed picture on its front now shows a fresh green head of lettuce instead. Only that picture, no flowers, no text.', { ref: 'zaad-wortel' }),
  thing('zaad-tomaat', 'The same paper seed packet as in the reference image (identical shape, paper colour, fold and art style), but the printed picture on its front now shows two ripe red tomatoes on the vine instead. Only that picture, no flowers, no text.', { ref: 'zaad-wortel' }),
  thing('zaad-aardappel', 'The same paper seed packet as in the reference image (identical shape, paper colour, fold and art style), but the printed picture on its front now shows three light-brown potatoes instead. Only that picture, no flowers, no text.', { ref: 'zaad-wortel' }),
  thing('zaad-bonen', 'The same paper seed packet as in the reference image (identical shape, paper colour, fold and art style), but the printed picture on its front now shows a bunch of long green bean pods instead. Only that picture, no flowers, no text.', { ref: 'zaad-wortel' }),
  thing('zaad-tarwe', 'The same paper seed packet as in the reference image (identical shape, paper colour, fold and art style), but the printed picture on its front now shows golden ears of wheat instead. Only that picture, no flowers, no text.', { ref: 'zaad-wortel' }),
  thing('zaad-pompoen', 'The same paper seed packet as in the reference image (identical shape, paper colour, fold and art style), but the printed picture on its front now shows a round orange pumpkin instead. Only that picture, no flowers, no text.', { ref: 'zaad-wortel' }),
  thing('zaad-aardbei', 'The same paper seed packet as in the reference image (identical shape, paper colour, fold and art style), but the printed picture on its front now shows ripe red strawberries with green leaves instead. Only that picture, no flowers, no text.', { ref: 'zaad-wortel' }),
  thing('munt', 'A shiny round gold coin with a raised rim and a small leaf embossed in the middle. No numbers, no text.'),
  // The market coin: a number goes on it, so its middle is plain (a leaf there makes the number hard to read).
  thing('munt-leeg', 'A shiny round gold coin with a raised rim and a completely plain, smooth, flat middle. No picture, no leaf, no numbers, no text in the middle.', { ref: 'munt' }),
  // ---- the cheese dairy on Boereneiland (Kaas.tsx): milk from the cows becomes cheese ----
  thing('kaasmakerij', 'A cosy small Dutch farm cheese dairy: cream-white plastered walls, a red clay-tiled roof with a little chimney, a wide open wooden double door in the middle with dark inside, green window shutters, and beside the door a low wooden rack with three round yellow cheeses on it. Above the door a round wooden sign shaped like a yellow cheese wheel (no text). Seen from the front, slightly from above.', { size: 480 }),
  thing('melkemmer', 'A shiny metal milking bucket with a curved metal handle, full to the brim with fresh white milk with a little foam on top. Seen slightly from above.', { size: 240 }),
  // The milking screen (Melken.tsx): the cow seen from the side, so you can reach her udder; the teats are drawn in code.
  creature('koe-zij', 'A cute friendly black and white dairy cow standing still, seen exactly from the side (a flat side view), facing left, her head turned a little towards the viewer with big friendly eyes and a calm happy smile, chewing a blade of grass. All four legs standing straight on the ground, long tail with a black tuft hanging down at the back. Under her belly, just in front of the back legs, a big round smooth light-peach udder hangs down, with NO teats on it: the bottom of the udder is smoothly rounded.', { ref: 'koe', size: 640 }),
  thing('melkemmer-leeg', 'The same shiny metal milking bucket as in the reference image (identical shape, handle, angle and art style), but completely EMPTY: you can see the shiny metal inside and bottom, no milk.', { ref: 'melkemmer', size: 240 }),
  thing('doek', 'A soft folded light-blue cotton cloth, a little damp, with a few water drops. Seen slightly from above.', { size: 200 }),
  thing('kaasketel','A big round open cheese-making vat of shiny copper on short metal legs, seen from the front and slightly from above so you can look inside: it is filled to just below the rim with smooth fresh white milk.', { size: 520 }),
  thing('kaasketel-leeg', 'The same copper cheese-making vat as in the reference image (identical shape, legs, angle and art style), but completely EMPTY inside: only the shiny copper bottom is visible, no milk.', { ref: 'kaasketel', size: 520 }),
  thing('kaasketel-wrongel', 'The same copper cheese-making vat as in the reference image (identical shape, legs, angle and art style), but now the milk has turned into soft white cheese curd cut into many neat little cubes, floating in pale yellow-green whey.', { ref: 'kaasketel', size: 520 }),
  thing('stremsel', 'A small brown glass bottle with a rubber dropper cap, half full of clear liquid. A plain label with no text, only a small drawn cow head on it.', { size: 240 }),
  thing('kaasharp', 'A cheese harp: a tool for cutting cheese curd, a rectangular stainless steel frame strung with many thin tight parallel wires like a harp, with a long wooden handle on top. Seen from the front.', { size: 320 }),
  thing('kaasvorm', 'An empty round cheese mould standing on its own: a white plastic cylinder, a bit wider than it is tall, with many small round holes in its side, open at the top so you can look inside and see it is empty. NO lid anywhere, nothing next to it. Seen from the front, slightly from above, centred.', { size: 320 }),
  thing('kaasvorm-vol', 'The same round cheese mould as in the reference image (identical shape, holes, angle, size and art style), but now heaped full of soft lumpy white cheese curd that bulges up above the rim. Still NO lid and nothing next to it.', { ref: 'kaasvorm', size: 320 }),
  thing('kaasvorm-geperst', 'The same round cheese mould as in the reference image (identical shape, holes, angle, size and art style), but now with a firm smooth flat round pale-cream young cheese pressed tight inside it, its flat top just below the rim. A few drops of pale whey drip out of the holes. Still NO lid and nothing next to it.', { ref: 'kaasvorm', size: 320 }),
  thing('kaaspers', 'A wooden cheese press plunger: a thick round flat wooden disc (seen slightly from above, so it is an oval), with a sturdy straight wooden stick standing up from its middle and a round wooden knob handle on top of the stick. Simple, chunky, friendly. Nothing else.', { size: 300 }),
  thing('pekelbad', 'A long low rectangular tub made of light wooden planks, filled with clear light-blue salty water, with a few white salt crystals on the rim. Seen from the front, slightly from above. Empty: nothing floats in it.', { size: 420 }),
  thing('kaas-jong', 'A whole round young Dutch cheese wheel, pale creamy yellow, smooth and shiny, with a slightly rounded edge, whole and uncut. Seen slightly from the side.', { size: 280 }),

  // ---- the orchard on Boereneiland (job 'eenden', ducks.ts and Slakken.tsx): runner ducks eat the slugs ----
  // The ducks walk and peck; the swimming one on the pond is g-duck. Slug and snail crawl to the left.
  creature('loopeend', 'A real Indian Runner duck standing very upright like a bottle, walking, seen exactly from the side, facing left: a tall slim body held almost vertically, a long thin neck, a small head with a flat yellow-green bill, creamy white and warm fawn-brown feathers, bright orange legs and webbed feet, one foot lifted in mid-step. Friendly and a little funny, true to a real runner duck, a grown-up duck not a duckling. Only the duck: no ground, no grass, no water.', { ref: 'g-duck', size: 360 }),
  creature('loopeend-pik', 'The same Indian Runner duck as in the reference image (identical colours, feathers, bill and art style), seen exactly from the side facing left, but now bending its long neck right down so its bill touches the ground in front of its feet, pecking up something to eat. Both orange feet flat on the ground. Only the duck: no ground, no grass, no food drawn.', { ref: 'loopeend', size: 360 }),
  creature('naaktslak', 'A real garden slug (no shell) crawling on the ground, seen exactly from the side, facing left: a long soft wet body, warm orange-brown with a slightly darker back and a paler foot fringe, two long eye stalks with little dark tips on its head and two tiny feelers below them, a little shiny highlight of slime. Cute but true to a real slug. Only the slug: no ground, no leaf, no slime trail.', { size: 240 }),
  creature('slak', 'A real garden snail crawling, seen exactly from the side, facing left: a round spiral shell in warm brown with darker stripes on its back, its soft grey-brown body stretched out in front with two long eye stalks with dark tips. Cute but true to a real snail. Only the snail: no ground, no leaf, no slime trail.', { size: 240 }),
  thing('eendenhok', 'A small low wooden duck house for a few ducks: a little shed of warm brown wooden planks with a sloping green roof, a wide low round-topped doorway with a little wooden flap door standing open, and a short wooden ramp with cross slats sloping down from the doorway to the ground in front. A bit of straw in the doorway. Seen from the front and a little from the side, slightly from above.', { size: 360 }),
  thing('slakkenkorrels', 'A box of slug-killing pellets: a small cardboard shaker box with a blue lid with holes, a big black warning triangle with an exclamation mark on the front, and a little heap of small bright blue pellets spilled in front of it. No letters or words. Seen slightly from the front and above.', { size: 240 }),
  // The manure bucket by the duck house: you scoop up the droppings in the orchard and bring them to the compost heap.
  thing('mestemmer-leeg', 'An empty sturdy bright green plastic garden bucket with a black metal handle standing up, and a small wooden-handled hand scoop leaning inside it. Seen slightly from above so you can see it is empty inside.', { size: 240 }),
  thing('mestemmer', 'The same green plastic garden bucket with the small scoop as in the reference image (identical shape, colour, handle and art style), but now filled to the brim with lumpy green-brown duck droppings with little white tips, a few stray feathers on top. Funny, not dirty.', { ref: 'mestemmer-leeg', size: 240 }),
  thing('eendenmest', 'A small funny cartoon duck dropping: a little soft swirl of green-brown droppings with a white top, lying on the ground, with two tiny green sprouts growing beside it. Funny, not dirty.', { size: 160 }),
  {
    id: 'bg-boomgaard',
    kind: 'scene',
    aspect: '16:9',
    prompt:
      "Background illustration for a children's game, landscape format: the grassy floor of a small fruit orchard on a farm, seen from a high three-quarter view from the front, so you look down onto a wide flat lawn. " +
      'Along the back, in the top third of the picture, stand three young apple trees side by side, evenly spaced (one on the left, one in the middle, one on the right), each with a straight brown trunk standing on the grass and a round green crown with a few red apples. Their trunks stand at about one third from the top of the picture. Behind them a low wooden fence and a bit of light-blue sky at the very top. ' +
      'The rest of the picture, the lower two thirds, is a big open flat lawn of short fresh green grass with nothing on it, room to walk around. ' +
      'At the edges, the hiding places of slugs: in the bottom-left corner a heap of fallen brown autumn leaves; at the bottom in the middle an old grey wooden plank lying flat in the grass; in the bottom-right corner a flat grey stone with a clump of tall grass beside it; on the far left edge in the middle a bit of a small blue pond with reeds. ' +
      'Early morning: soft fresh light, little dew drops sparkling in the grass. Modern flat cartoon style, bold rounded shapes with a clean dark-navy outline, bright cheerful colours, soft cel shading. No animals, no people, no ducks, no slugs, no snails, no text, no letters, no numbers.',
  },
  {
    id: 'bg-boomgaard-regen',
    kind: 'scene',
    aspect: '16:9',
    ref: 'bg-boomgaard',
    prompt:
      'The same orchard picture as the reference image: exactly the same three apple trees in the same places, the same fence, the same lawn, the same leaf heap, plank, stone, tall grass and pond in the same places, the same viewpoint and exactly the same art style and outline. ' +
      'But now it is just after a rain shower: the sky at the top is soft grey with clouds, the grass is a little darker, wetter green and glistening, there are a few small shallow puddles on the lawn showing only grey sky (no trees or shadows mirrored anywhere on the grass), raindrops hang on the leaves, and the light is cool and grey-blue. No falling rain. ' +
      'No animals, no people, no ducks, no slugs, no snails, no text, no letters, no numbers.',
  },

  // ---- IJseiland ----
  thing('station', 'A polar research station: a bright red cabin on short stilts with round windows, an antenna and a small satellite dish, snow on the roof. No smoke and no chimney. Seen from the front, slightly from above.'),
  thing('labtent', 'A yellow dome-shaped expedition tent with a round window and a small flag on top, standing on snow.'),
  thing('ijsberg', 'A big white and light blue iceberg floating, with a pointed top.'),
  // The landscape around the edges: tall snowy pines and mountains. They stand in the snow, so their foot is a low patch of snow.
  thing('sneeuwden', 'The same kind of snowy pine tree as in the reference image, same art style and outline, but taller and slimmer: a full-grown dark green spruce with thick white snow lying on its layered branches, a short brown trunk at the bottom that disappears into the ground: a small, flat, low oval patch of white snow seen from slightly above, so the tree is clearly rooted there. Not in a pot, not cut.', { ref: 'g-snowpine' }),
  thing('berg', 'A big snowy mountain in the far north: one tall pointed peak of solid dark grey stone (rock, not ice: no blue, no translucent ice) with a thick white snow cap and white snow running down its gullies, a few dark rock ridges, wide at the bottom. Seen from the front, slightly from above. The mountain rises straight out of the ground: its foot is a wide, almost straight bottom edge where the rock and snow simply stop. No platform, no plinth, no disc, no oval or patch of ground or snow under or around it, nothing sticking out in front of the foot. A mountain, not a tree.', { size: 640 }),
  thing('berg-twee', 'The same kind of snowy mountain as in the reference image, same art style, colours and outline, but with two peaks side by side of dark grey stone with white snow (rock, not ice), the left one taller, a saddle of snow between them, wider than it is tall. It rises straight out of the ground: a wide, almost straight bottom edge where the rock and snow simply stop. No platform, no disc, no patch of ground or snow under or around it.', { ref: 'berg', size: 640 }),
  creature('zeehond', 'A cute grey seal lying on its belly, head up.'),
  creature('poolvos', 'A cute white arctic fox sitting.'),
  // The same animals on the move: how they look while they live on the island (walking about, running from you).
  creature('polarbear-loopt', 'The same polar bear as in the reference image: identical design, colours, outline and art style. Only the pose changes: it is walking on all four legs, seen from the side and a little from the front, head forward and facing to the right, one front paw lifted mid-step, the way a real polar bear walks. Friendly, curious face. Only the bear: no ground, no snow, no shadow or oval under its feet.', { ref: 'polarbear' }),
  creature('poolvos-loopt', 'The same arctic fox as in the reference image: identical design, colours, outline and art style. Only the pose changes: it is trotting on all four legs, seen from the side and a little from the front, head forward and facing to the right, one front paw lifted mid-step, bushy tail out behind it, the way a real fox trots. Only the fox: no ground, no snow, no shadow or oval under its feet.', { ref: 'poolvos' }),
  creature('zeehond-loopt', 'The same seal as in the reference image: identical design, colours, outline and art style. Only the pose changes: it is moving forward over the ground, seen from the side, facing to the right: its long body stretched out low and horizontal, belly on the ground, the front half lifted a little on its front flippers mid-shuffle, head forward and up, back flippers trailing behind on the ground. Lively and on its way, not sitting and not posing. Only the seal: no ground, no ice, no water, no shadow or oval under it.', { ref: 'zeehond' }),
  creature('sneeuwuil', 'A cute white snowy owl with yellow eyes.'),
  creature('walrus', 'A cute brown walrus with two white tusks.'),
  creature('papegaaiduiker', 'A cute puffin with a colourful orange beak, standing.'),
  creature('rendier', 'A cute reindeer with antlers, standing.'),
  thing('deken', 'A neatly folded thick white blanket.'),
  // The black blanket of the blanket test (Albedo.tsx): the white one, darkened.
  { id: 'deken-zwart', from: 'deken', black: 0.3 },
  thing('deken-plat', 'A white blanket spread flat over a low mound of ice, held down with four small wooden pegs, seen slightly from above.'),
  thing('smeltplek', 'A melting patch of ice: cracked light blue ice pieces around a puddle of blue water, seen slightly from above.'),
  thing('hamer', 'A hammer with a wooden handle and a grey metal head, standing upright.'),
  thing('meetpaal', 'A tall red and white striped measuring pole with a small weather vane and a thermometer on top.'),
  thing('generator', 'A noisy old diesel generator: a grey metal box machine with a pipe puffing dark smoke.'),
  thing('vis', 'A shiny silver-blue fish.'),
  thing('ijsblok', 'A clear light blue block of ice with a glossy highlight.'),

  // ---- Koraalzee ----
  thing('palm', 'A tropical palm tree with a curved trunk and green leaves.'),
  thing('duikschool', 'A small wooden beach hut with a thatched roof, an open door, and diving goggles and flippers hanging on the wall. Seen from the front, slightly from above.'),
  thing('strandhut', 'A cheerful blue and white striped wooden beach cabin with an open door and a starfish above it. Seen from the front, slightly from above.'),
  thing('netbak', 'A big blue open container bin filled with old green fishing nets.'),
  creature('schildpad', 'A cute green sea turtle.'),
  creature('krab', 'A cute red crab with raised claws.'),
  creature('zeester', 'A cute orange starfish with a smile.'),
  creature('dolfijn', 'A cute blue dolphin jumping.'),
  // The dolphin in the sea around the island: it leaps in an arc, so it is drawn level, side-on, without water.
  creature('dolfijn-zij', 'A cute bottlenose dolphin, grey-blue with a pale belly, seen exactly from the side, a flat side view, its body straight and level, swimming to the right: its beak points to the right edge of the picture. Dorsal fin on top, tail flukes at the left. Mouth closed with a soft smile. No water, no splash, no drops, no waves.', { size: 400 }),
  creature('clownvis', 'A cute orange and white striped clownfish.'),
  creature('zeepaardje', 'A cute yellow seahorse.'),
  creature('pelikaan', 'A cute white pelican with a big orange beak, standing.'),
  thing('koraal', 'A healthy colourful coral reef piece: orange branching coral, red fan coral and green sea plants together on a rock.'),
  thing('koraal-wit', 'A bleached dead coral piece: pale white and light grey branching coral on a grey rock.'),
  thing('koraalstekje', 'A small orange coral cutting growing on a little round cement disc.'),
  thing('net', 'A crumpled piece of old green fishing net.'),
  thing('rietje', 'A light blue plastic drinking straw with a short flexible bend near the top, lying at an angle. It is thin and straight for most of its length.'),
  thing('slipper', 'One blue rubber flip-flop sandal.'),
  thing('zak', 'A crumpled white plastic shopping bag.'),
  thing('schaar', 'A pair of scissors with orange handles, standing upright, closed.'),
  creature('duiker', 'A cute child scuba diver swimming, with a diving mask, snorkel and flippers.'),
  thing('afvoerpijp', 'A big grey concrete drain pipe sticking out of a low wall, with dirty brown water pouring out of it.'),

  // ---- Waterland ----
  thing('dijkhuis', 'A small cosy Dutch dike keeper cottage: white plastered walls, a steep red tiled roof, green window shutters, a green front door, a little brass bell by the door and a pair of yellow rubber boots on the doorstep. Seen from the front, slightly from above.'),
  thing('weerhut', 'A small weather station: a white wooden box with slatted louvre sides standing on four white wooden legs, with a little pointed roof, a spinning wind meter with three small cups and a red wind vane arrow on top, and a clear rain gauge tube on one leg. Seen from the front, slightly from above.'),
  thing('poldermolen', 'A small old Dutch polder drainage windmill: a slim eight-sided body of dark green wooden planks on a low red brick base, a small thatched cap, four wooden lattice sails with white cloth in an X shape, and a wooden water wheel scoop at its foot. Seen from the front, slightly from above. No water and no ground around it.'),
  plant('knotwilg', 'A pollard willow tree: a short, thick, knobbly grey-brown trunk with a fat round knot on top, from which a round bunch of many long thin upright green twigs with narrow light-green leaves grows.'),
  plant('riet', 'A tuft of tall reed: many slender upright light-green stalks with long narrow leaves and soft brown feathery plumes on top, a few brown cattail cigars among them.'),
  creature('ooievaar', 'A cute white stork standing, seen from the side: white body, black wing tips, long red legs and a long red beak.'),
  creature('otter', 'A cute brown otter standing up on its hind legs, with a cream belly, small round ears, long whiskers and a thick tail.'),
  creature('grutto', 'A cute black-tailed godwit, a meadow wading bird, standing, seen from the side: rusty orange head and chest, brown speckled back, white belly, long thin dark legs and a very long straight beak that is orange with a dark tip.'),
  creature('lepelaar', 'A cute white spoonbill bird standing, seen from the side: all white, with a shaggy white crest at the back of its head, long black legs and a long black beak that ends in a flat round spoon shape with a yellow tip.'),
  // More delta animals that come back as Waterland gets ready for the weather.
  creature('reiger', 'A cute grey heron standing, seen from the side: pale grey back and wings, white neck and face, a black stripe over the eye ending in a thin black plume at the back of its head, long yellowish legs and a long sharp yellow-orange beak. Its neck is folded in an S.'),
  creature('kievit', 'A cute northern lapwing standing, seen from the side: glossy dark green back with a purple shine, black chest band, white belly and white cheeks, round head with a long thin black crest curling up and back, short pink legs and a short black beak.'),
  creature('meerkoet', 'A cute black coot swimming, seen from the side: round sooty black body sitting on the water line (only the top half shown, flat bottom), a bright white beak with a white patch on its forehead, a red eye. No water drawn.'),
  creature('ijsvogel', 'A cute kingfisher bird perched, seen from the side: shining bright blue back and head with lighter blue speckles, bright orange chest and belly, a white patch on the throat and neck, small red feet and a long straight sharp black beak. Small and round.'),
  creature('bever', 'A cute brown beaver sitting on all fours, seen from the side: thick glossy brown fur, small round ears, two big orange front teeth, short whiskers, and a big flat dark grey scaly paddle tail lying behind it.'),
  creature('kluut', 'A cute pied avocet standing, seen from the side: white body with bold black patches on the head, back of the neck and wings, long thin pale blue-grey legs and a long thin black beak that curves UP at the end.'),
  // Job 1: the punt, the life jackets and the height pole. Job 2: the rain gauge and the weather diary.
  thing('punter', 'A Dutch punt: a long, low, flat-bottomed open wooden boat of dark brown tarred planks with a light wooden rim, both ends rising a little, completely empty. Seen exactly from the side, long and horizontal, its pointed bow to the right. Only the boat: no water, no people, no pole, no oars, no rope.'),
  // The punt on a waterway that runs north-south: lengthways in the picture, and we look down into it.
  thing('punter-op', 'The same Dutch punt as in the reference image: same dark brown tarred planks, same light wooden rim, same outline and art style. Now it stands upright in the picture: seen from high above and a little from behind, the boat is long and vertical, its pointed bow at the top of the picture and its blunt stern at the bottom. We look down into the open, empty boat and see its flat floor of wooden planks between the two rims. Tall and narrow, about three times as tall as it is wide, perfectly symmetrical left and right. Only the boat: no water, no people, no pole, no oars, no rope, no bench.', { ref: 'punter' }),
  // Something that drifts into the waterways after a storm: fished out from the punt.
  thing('drijftak', 'A broken-off tree branch floating flat on water, seen from above at an angle: a dark brown forked branch with a few green leaves still on it and a clump of green duckweed and reed stalks caught around it. Only the branch and the plants caught in it, no water around it, no ripples.'),
  thing('zwemvest', 'A child\'s bright orange life jacket with a black strap and buckle across the front, a small collar and two grey reflective stripes. Seen from the front, lying flat. Just the life jacket: nobody wearing it.', { size: 200 }),
  thing('vestenrek', 'A sturdy wooden rack: two upright wooden posts with a crossbar on top, three bright orange children\'s life jackets hanging side by side from hooks on the crossbar, and a small red-and-white lifebuoy ring hanging on one post. Seen from the front.'),
  thing('peilpaal', 'A tall slim water level pole standing upright in the ground: a square wooden post painted in ten alternating red and white bands of equal height from bottom to top, a small yellow cap on top, and one small plain blue rectangular sign fixed to its side about two thirds of the way up. Very much taller than it is wide. No text and no numbers anywhere.'),
  thing('regenmeter', 'A rain gauge standing on a short wooden post: a clear glass measuring cylinder with a wide funnel on top and thin measuring lines on its side (no numbers), a third full of light blue water. Seen from the front.', { size: 240 }),
  // The lever beside each drawbridge over the canal: the game mirrors it while the bridge is up.
  thing('hendel', 'A big bridge lever standing in the grass: a short sturdy wooden post with a grey metal slot on top, and out of it a long black metal handle that leans clearly to the left, ending in a big round shiny red ball knob. Seen from the front. Simple and chunky, like a toy.', { size: 220 }),
  // The big switch beside the factory (and the switches of the island jobs), in two parts: the game swings the
  // handle over the box when you pull. The box's slot is the turning point; the handle turns about its bottom end.
  thing('schakel-kast', 'The base of a big chunky factory switch, without any handle: a short wide sturdy metal box, painted bright sunny yellow with a few round grey bolts, standing on a low grey concrete block. On the flat top of the box a dark grey rounded metal plate with one narrow dark slot running from left to right in the middle of it. Nothing sticks out of the slot. Seen from the front and a little from above. Simple and chunky, like a toy.', { size: 260, trim: true }),
  thing('schakel-stok', 'The handle of a big lever, shown on its own: one straight thick dark grey metal rod standing perfectly upright and vertical, with a big round shiny red ball knob on its top end. The bottom end of the rod is plain and flat. Much taller than it is wide. Nothing else.', { size: 260, trim: true }),
  { id: 'schakel-stok-groen', from: 'schakel-stok', hue: 130 },
  thing('weerdagboek','A small round wooden garden table with a thick old diary lying open on it and a pencil beside it; on the open pages small simple drawings of yellow suns and grey rain clouds in neat rows. Seen from the front, slightly from above. No text.', { size: 300 }),
  // The height pole screen (src/world/HeightPole.tsx): a cut through the land, the sea behind the dike, and the
  // same place without the dike. You and the pole are laid over the picture in the screen, on the empty street.
  {
    id: 'dijk-droog',
    kind: 'scene',
    aspect: '4:3',
    prompt:
      "Illustration for a children's game, landscape format: a cut-through side view (a cross-section) of a Dutch sea dike with the low land behind it. " +
      'Strictly flat and two-dimensional, like a paper cut-out picture in a children\'s picture book: everything is seen exactly from the side, there is no perspective at all, nothing is seen from above and no top surfaces are visible. ' +
      'The ground: along the whole bottom of the picture, about one fifth of its height, lies a band of brown earth with a few pebbles, the cut-through ground. On the right two thirds of the picture its top edge is one straight, perfectly horizontal line: the street, a thin strip of grey paving stones seen exactly from the side, so only its thin edge is visible. ' +
      'Left quarter of the picture: the sea, seen from the side as a tall block of clear blue water. Its surface is a gently wavy, perfectly level line with small white foam caps, high in the picture, at about one quarter from the top. The water reaches down to a sandy sea bed that lies as low as the street. In the water swim two small orange fish and there is a little green seaweed on the sea bed. A small sailing boat with a red hull and a white sail floats on the surface at the far left. ' +
      'Next to the sea, left of the middle: a big tall dike standing on the ground. Seen exactly from the side it is a simple flat trapezoid shape: a broad green grassy hill with two straight sloping sides and a short flat top, its top a little higher than the surface of the sea. It holds all the water back. The lowest part of its slope on the sea side is covered with rounded grey stones. The rest is bright green grass with a few white daisies and two tiny fluffy white sheep on the slope on the land side. ' +
      'Directly to the right of the dike: a wide empty stretch of street, about a quarter of the picture wide, with nothing standing on it and only sky behind it. The land here is completely dry and lies far below the surface of the sea. ' +
      'On the far right: one single small, low, one-storey Dutch cottage seen exactly from the front (a flat front view, no side wall visible), standing on the street line. White plastered wall, one big green front door, one window with green shutters beside the door, and a steep red tiled roof with a small chimney. The cottage is drawn big: its front door is about a quarter of the picture high, and the tip of its roof is a little higher than the surface of the sea. It may be cut off a little by the right edge of the picture. ' +
      'The sky is light blue with two soft white clouds. ' +
      'Modern flat cartoon style, bold rounded shapes with a clean dark-navy outline, bright cheerful colours, soft cel shading. No people, no text, no letters, no numbers, no arrows, no labels, no measuring pole.',
  },
  {
    id: 'dijk-weg',
    kind: 'scene',
    aspect: '4:3',
    ref: 'dijk-droog',
    prompt:
      'The same cut-through picture as the reference image: the same flat side view, the same sea on the left with its wavy surface at exactly the same height, the same cottage in exactly the same place and the same size, the same street line at the same height, the same band of earth along the bottom, the same sky, exactly the same art style and outline. But now there is no dike. Change exactly these four things and keep everything else the same. ' +
      '1. The dike is completely gone: no hill, no grass, no stones, no sheep. Where it stood, the street line simply continues to the left. ' +
      '2. The sea now fills the whole picture from the left edge to the right edge: one continuous, perfectly level wavy water surface with small white foam caps, at exactly the same height as the sea surface in the reference image. ' +
      '3. The street and the cottage stand under water. The water is clear, see-through blue: the street, the wall, the door and the window of the cottage are still visible through the water, tinted blue. Only the top of the red roof and the chimney stick out above the water. ' +
      '4. The small sailing boat now floats on the water in the middle of the picture, high above the street. The two orange fish swim above the street. ' +
      'Modern flat cartoon style, bold rounded shapes with a clean dark-navy outline, soft cel shading. No people, no text, no letters, no numbers, no arrows, no labels, no measuring pole.',
  },
  // The instruments screen (src/world/Meter.tsx): Sami's weather meadow behind the rain gauge and the thermometer,
  // which are drawn in the screen itself on a white board, as their scale has to be exact.
  {
    id: 'weerweide',
    kind: 'scene',
    aspect: '16:9',
    prompt:
      "Background illustration for a children's game, wide landscape format: a small weather station in a flat green Dutch polder meadow on a bright day. " +
      'On the far left stands a white wooden weather hut on four legs with slatted sides and a little roof, with a wind meter with three small cups spinning on top. On the far right stands a tall pole with a red-and-white striped wind sock blowing, and beside it a low wooden fence with a few reeds. ' +
      'The whole middle of the picture is empty: only soft green grass below and open light-blue sky above, with nothing standing there. ' +
      'Far away on the horizon: a long low green dike, one tiny windmill and a row of tiny pollard willows. Three soft white clouds in the sky, and one darker grey rain cloud far away on the right with a few streaks of rain under it. ' +
      'Modern flat cartoon style, bold rounded shapes with a clean dark-navy outline, bright cheerful colours, soft cel shading, low detail. No people, no animals, no text, no numbers.',
  },
  // The weather diary screen (src/world/WeatherBook.tsx): opa Koos's diary open on his garden table, seen from
  // straight above. Its two pages are empty: the days and their drawings are laid over them in the screen.
  {
    id: 'dagboek-open',
    kind: 'scene',
    aspect: '16:9',
    prompt:
      "Illustration for a children's game, wide landscape format, seen from straight above (a flat top-down view): a big, thick old diary lying open on a wooden garden table. " +
      'The open diary is very large: it fills almost the whole picture, nearly from the left edge to the right edge and from the top to the bottom, with only a narrow rim of the table visible around it. ' +
      'It has a dark green hard cover showing as a thin border around the pages, a spine fold down the exact middle, and a red ribbon bookmark hanging out at the bottom. ' +
      'Its two pages are completely empty: plain smooth cream-coloured paper with nothing on them at all, no lines, no writing, no drawings, no stains. Both pages are the same size and perfectly flat. ' +
      'The table is made of warm brown wooden planks. In the narrow rim around the diary: a yellow pencil in the top right corner and two small green leaves in the bottom left corner. ' +
      'Modern flat cartoon style, bold rounded shapes with a clean dark-navy outline, warm cheerful colours, soft cel shading. No people, no hands, no text, no letters, no numbers.',
  },
  creature('libel', 'A cute blue-green dragonfly seen from above and slightly from the side: a long slim shiny body, big round eyes and four long see-through wings spread out.'),
];

// ---- the sea map: every island as a little world, healthy and sick ----
// The sick one is drawn from the healthy one, so the map can fade from one to the other.
const MAP_ISLE =
  'A tiny cute island floating alone, seen from above at a three-quarter angle like a game world map: ' +
  'a round chunky island with a sandy beach rim and a thin ring of light turquoise shallow water hugging the beach, ' +
  'packed with small charming details. Little bit of side visible (sandy cliff edge) so it feels like a thick 3D diorama. ';
const SICK =
  'The same island as in the reference image: identical outline, layout, buildings and camera angle, same art style. ' +
  'Only now it is sick and polluted: ';
const mapIsle = (id, subject) => thing(id, `${MAP_ISLE}${subject}`, { size: 640 });
const sickIsle = (id, ref, subject) => thing(id, `${SICK}${subject}`, { ref, size: 640 });

export const mapAssets = [
  mapIsle('map-kanjer', 'On it: a small green forest of round trees, a pond with a duck, three white wind turbines on a little hill, a few cosy small houses with red roofs, sandy paths, a wooden pier with a small sailboat, flowers.'),
  mapIsle('map-stad', 'On it: a tiny friendly city: a few colourful apartment blocks and houses, a little train station with a yellow train, a red bus, a bike path with bicycles, a small park with trees, solar panels on roofs, a harbour pier.'),
  mapIsle('map-boer', 'On it: a farm: a red barn with a silo, patchwork fields of wheat, vegetables and green grass, a few cows and sheep in a meadow, a little old windmill for water, a pond, a tractor, hedges and fruit trees.'),
  mapIsle('map-ijs', 'On it: a snowy icy island: white snow and blue ice, a few snowy pine trees, a small red polar research station with an antenna, an ice floe edge with a polar bear and a seal, icebergs floating next to it.'),
  mapIsle('map-water', 'On it: a low flat green Dutch delta island: a blue river winding across it with a small wooden bridge, a long green grassy dike along the river, straight little ditches between green meadows, a small old windmill, a few cosy brick houses with red roofs around a little square, pollard willows, reeds, a stork, and pale sand dunes along one shore.'),
  mapIsle('map-koraal', 'On it: a tropical island: palm trees, a white beach, a striped beach hut and a thatched dive hut, a little lagoon, and a bright colourful coral reef visible through the clear turquoise shallow water around it, a sea turtle swimming.'),
  sickIsle('map-kanjer-sick', 'map-kanjer', 'the grass is dull brown-grey, trees are bare stumps, litter and rubbish bags lie around, a grey smoking factory chimney stands where the turbines were, the pond is murky brown. No smoke covering the whole image.'),
  sickIsle('map-stad-sick', 'map-stad', 'traffic jams of grey cars, grey streets, no bikes, dull grey-brown parks, litter, a bit of brown exhaust haze near the roads. No smoke covering the whole image.'),
  sickIsle('map-boer-sick', 'map-boer', 'dry cracked brown fields, wilted crops, no animals, a muddy dried-up pond, litter, a grey dull barn. No smoke covering the whole image.'),
  sickIsle('map-ijs-sick', 'map-ijs', 'the ice is melting into slushy puddles and broken floes, patches of bare brown rock show, the pine trees are brownish, no polar bear, a noisy generator puffing dark smoke. No smoke covering the whole image.'),
  sickIsle('map-water-sick', 'map-water', 'it is flooded and worn out: big brown muddy puddles lie over the meadows and the square, the river is wide, brown and over its banks, the dike has a broken gap, the dunes are washed away, part of the grass is dry yellow-brown and cracked, the trees are bare, a few small grey rain clouds hang low over one side. The island has the same dark outline as in the reference image: no white border, no white glow and no sticker edge around it. No smoke covering the whole image.'),
  sickIsle('map-koraal-sick', 'map-koraal', 'the coral reef is bleached white and grey, plastic bottles, bags and fishing nets float in the water and lie on the beach, the palm trees droop, the water is a dull greenish grey. No smoke covering the whole image.'),
];
assets.push(...mapAssets);
assets.push(...waterAssets);
assets.push(...reefAssets);
assets.push(thing('map', 'A cheerful open folded paper sea map, seen slightly from above: light blue sea with three small green islands, a dotted route line between them and a tiny red sailboat. Cream paper with a few folds.'));

// Every bird also flies: two frames (wings up, wings down) drawn from its standing picture, all facing right.
export const FLYING_BIRDS = ['g-bird', 'mus', 'duif', 'sneeuwuil', 'papegaaiduiker', 'kievit', 'ijsvogel'];
for (const id of FLYING_BIRDS) {
  assets.push(creature(`${id}-fly1`,
    'The very same bird as in the reference image (identical colours, markings, face, eyes, beak and thick dark-navy outline), ' +
    'now flying, seen from the side, its body horizontal and its head and beak pointing to the RIGHT. ' +
    'Both wings spread wide and raised high above the body (upstroke), feathers fanned out, feet tucked in under the belly. ' +
    'Same cute art style. No ground, no shadow, no motion lines.', { ref: id }));
  // The image model would not draw the pigeon with its wings down (it kept it standing): it flaps with one frame.
  if (id !== 'duif') assets.push(creature(`${id}-fly2`,
    'The very same bird as in the reference image (identical colours, markings, face, eyes, beak and thick dark-navy outline), ' +
    'now flying, seen from the side, its body horizontal and its head and beak pointing to the RIGHT. ' +
    'DOWNSTROKE: both wings are swept far DOWN, below the belly, wing tips pointing to the ground and curving back; nothing of the wings sticks up above the back. ' +
    'Feet tucked in. Same cute art style. No ground, no shadow, no motion lines.', { ref: id }));
}

// The lorry on Boereneiland, opened up: where the food in it comes from, on a map of the world.
assets.push(
  {
    id: 'wereldkaart',
    kind: 'scene',
    aspect: '16:9',
    prompt:
      "A simple cheerful world map for a children's game, the whole world flat in the usual layout (Americas on the left, Europe and Africa in the middle, " +
      'Asia on the right, Australia and New Zealand bottom right), with the real shapes and sizes of the continents, drawn as soft rounded flat-cartoon land. ' +
      'Land in warm green with a thin darker green coastline and a few tiny round trees; the north (Canada, Greenland, Scandinavia, Russia) and Antarctica a bit paler. ' +
      'Light friendly blue sea, a few tiny white wave marks. No country borders, no grid, no compass, no animals, no people, no vehicles, no labels, no text, no letters, no frame. ' +
      'Modern flat cartoon style, bold simple shapes, bright colours, low detail. The map fills the whole image edge to edge.',
  },
  thing('vrachtschip', 'A big red and dark-blue container ship loaded with colourful stacked shipping containers, seen exactly from the side, sailing to the right: the bow on the right. A white bridge tower at the back, a short funnel. No water, no smoke.', { size: 360 }),
  thing('bananen', 'A bunch of five ripe yellow bananas still joined at the stem.'),
  thing('cacao', 'A ripe orange-yellow cacao pod, cut open lengthwise so you see the pale cacao beans inside, with a small piece of a brown chocolate bar lying next to it.'),
);

// The harbour on Boereneiland (south-east): ships bring containers of food from far away, a crane lifts
// them onto the quay and lorries drive them to the shop.
assets.push(
  thing('havenkraan', 'A big harbour container crane seen exactly from the side (flat side view, no perspective). On the LEFT it stands on two tall orange-red steel legs braced with cross beams. From the top a long straight horizontal steel boom sticks far out to the RIGHT, as long as the crane is tall, ending in thin air. A small white operator cabin hangs under the boom near the legs. No container, no hanging cable, no hook, no ship, no water, no ground.', { size: 560 }),
  thing('container-rood', 'One closed red steel shipping container seen exactly from the long side (flat side view), with vertical ribbed walls and small grey corner blocks. No text, no logo.', { size: 240 }),
  thing('container-blauw', 'One closed blue steel shipping container seen exactly from the long side (flat side view), with vertical ribbed walls and small grey corner blocks. No text, no logo.', { size: 240 }),
  thing('container-groen', 'One closed green steel shipping container seen exactly from the long side (flat side view), with vertical ribbed walls and small grey corner blocks. No text, no logo.', { size: 240 }),
);

// IJseiland's research camp (src/world/ice.ts): the dog sled and its dogs, and the parts for the camp's clean power.
assets.push(
  creature('sledehond', 'A cute friendly husky sled dog standing on all four legs, seen exactly from the side (flat side view), facing right: thick grey-and-white fur, a white face mask, bright light-blue eyes, pointy ears up, a fluffy tail curled up over its back, a happy open-mouth smile. No harness, no collar.', { size: 420 }),
  creature('sledehond-tuig', 'The same husky sled dog as in the reference image: identical design, fur colours, proportions and art style, seen exactly from the side facing right. Now it is running happily: front legs stretched forward, back legs pushing off, ears back a little, tongue out. It wears a bright red padded dog harness over its chest and back, with a small metal ring on top of its back.', { ref: 'sledehond', size: 420 }),
  creature('sledehond-zit', 'The same husky sled dog as in the reference image, in exactly the same sitting pose: identical design, fur colours, proportions, pose and art style, seen from the side facing right, sitting on its hind legs. The only change: it wears NO harness at all, so its grey-and-white fur shows on its chest and back where the red harness was. No collar.', { ref: 'sledehond-tuig-zit', size: 420 }),
  creature('sledehond-tuig-staan', 'The same husky sled dog as in the reference image: identical design, fur colours, proportions, red harness and art style, seen exactly from the side facing right. Now it stands still on all four legs, eager and alert: ears up, tail curled up high, mouth open in an excited smile, tongue a little out. It still wears the bright red padded harness with the metal ring on its back.', { ref: 'sledehond-tuig', size: 420 }),
  creature('sledehond-tuig-zit', 'The same husky sled dog as in the reference image: identical design, fur colours, proportions, red harness and art style, seen exactly from the side facing right. Now it sits on its hind legs, front legs straight, head up, calm and happy, tail curled beside it. It still wears the bright red padded harness with the metal ring on its back.', { ref: 'sledehond-tuig', size: 420 }),
  thing('hondenslee', 'A wooden dog sled seen exactly from the side (flat side view, no perspective), going to the right: the front on the right. Two long thin wooden runners along the bottom that curve up at the front, a low flat slatted wooden bed on top with a tied-down dark-blue canvas bundle on it, and at the back (left) a tall curved wooden handlebar for a driver who stands on the back ends of the runners. No dogs, no ropes in front, nobody on it.', { size: 420 }),
  thing('tuig', 'A bright red padded dog harness for a sled dog, lying loosely folded, with a small metal ring and a short red strap. Nothing else.'),
  thing('kennel', 'A row of three small wooden dog houses side by side, painted red, blue and yellow, each with a round door opening and thick white snow on its sloping roof, standing on a bit of snowy ground. No dogs.', { size: 480 }),
  thing('turbine-kist', 'An open wooden crate with the parts of a small white wind turbine packed in it: three long white turbine blades sticking out of the top and a small white round hub. Nothing else.'),
  // The power meter's explainer (src/world/Power.tsx): a turbine whose blades spin on their own, and the polar night.
  thing('windturbine-mast', 'A modern white wind turbine WITHOUT blades: a tall slim white tapered tower standing on a small patch of snow, with a white streamlined nacelle box on top and a small round white hub at its front, seen exactly from the front. No blades at all, no rotor.', { size: 420 }),
  thing('windturbine-wieken', 'Only the rotor of a modern white wind turbine, seen exactly from the front: three long slim white blades evenly spaced (120 degrees apart) around a small round white hub in the exact centre, one blade pointing straight up. No tower, nothing else.', { size: 420 }),
  thing('wx-nacht', 'A dark night-sky round badge: a yellow crescent moon with three small twinkling yellow stars on a deep navy-blue circle.'),
  // Gear crates by the research station: not plain market crates, but things an expedition brings along.
  thing('poolkist', 'A sturdy closed expedition crate for a polar research camp: dark-green painted wooden planks with black metal corners and rope handles on the side, a bright orange stencilled snowflake symbol and a white paper shipping label with a red stripe on the front, a thick cap of fresh white snow on the lid with a few icicles hanging from its edge. Seen from the front, slightly from above. Nothing else.', { size: 360 }),
  thing('poolkist-open', 'An open wooden expedition crate for a polar research camp, its lid leaning against the back, packed full of colourful gear spilling over the top: a coil of bright orange rope, two little red-and-white marker flags on thin sticks, a red thermos flask, a yellow measuring tape and a pair of ski goggles. A little white snow on the crate edges. Seen from the front, slightly from above. Nothing else.', { size: 360 }),
);

// IJseiland's science (src/world/ice.ts): measuring the glacier, drilling ice cores, the board in the camp.
assets.push(
  thing('smeltpaal', 'A thin straight wooden measuring stake painted in red and white bands, standing straight up out of glacier ice. At the very bottom the stake disappears into a small low flat patch of white-blue ice seen slightly from above. No foot, no stand, no flag, no sign, nothing on top.', { size: 360 }),
  thing('ijsboor', 'A hand-operated ice core drill for scientists standing on the ice: a light metal tripod with a long silver drill tube hanging straight down in the middle into a small round hole in the ice, and a big crank handle with a red grip at the top. Seen from the side, slightly from above.', { size: 420 }),
  thing('ijskern', 'One ice core: a long round cylinder of clear blue-white ice lying sideways, seen from the side, with a few tiny round air bubbles inside it and faint pale layers across it like rings. Nothing else.', { size: 420 }),
  thing('vriezer', 'A white chest freezer standing outdoors in the snow, lid closed, with a big light-blue snowflake sticker on the front and a black power cable coming out of the back. A bit of frost on the lid. No text.', { size: 360 }),
  thing('meetbord', 'A big wooden notice board standing outside on two sturdy wooden legs, with a small slanted wooden roof with snow on it, and one large blank white sheet of paper pinned on the board with four colourful pins. The paper is completely empty: no text, no drawing, no lines.', { size: 480 }),
);

// IJseiland's light and dark, the glass test and the new places (step 4): the harbour, the experiment hut, the ice cave.
assets.push(
  thing('roet', 'A flat patch of dirty grey-black soot lying on white snow, seen from above at an angle: an irregular smudge, darker in the middle and speckled at the edges, with a few black specks around it. Flat on the ground, no height. Nothing else.', { size: 360 }),
  thing('bezem', 'A sturdy outdoor broom with a long wooden handle and a wide head of stiff yellow bristles, lying at a slant. Nothing else.', { size: 300 }),
  thing('walstroom', 'A green metal shore power cabinet standing on a harbour quay: a sturdy upright box on a small concrete foot, with a lightning bolt sticker on the front and a big round socket for a thick ship cable. A bit of snow on top. No text.', { size: 360 }),
  thing('stekker', 'A thick black power cable rolled up in a loose coil, with a big yellow-and-grey industrial plug at the end, for plugging a ship into the shore. Nothing else.', { size: 300 }),
  thing('proefhut', 'A small polar science lab hut: a cosy wooden cabin painted light blue with a white door, one big square window with a microscope and glass bottles visible on a shelf inside, a small weather vane on the roof and thick snow on the roof. No smoke and no chimney. Seen from the front, slightly from above.', { size: 480 }),
  thing('ijsgrot', 'The entrance of an ice cave in the front of a glacier: a big arched opening in a wall of thick glossy blue-white glacier ice, glowing deep turquoise blue inside, with a few icicles hanging from the top of the arch and snow on top of the ice wall. Seen from the front, slightly from above.', { size: 480 }),
  thing('doek-zwart', 'A square piece of black cloth lying flat and smooth, seen from above at an angle, with a soft fold at one corner. Nothing else.', { size: 260 }),
  thing('doek-wit', 'A square piece of bright white cloth lying flat and smooth, seen from above at an angle, with a soft fold at one corner and light grey shading. Nothing else.', { size: 260 }),
  // The little map of the ice-cube test, round 1 (Glass.tsx): the two answers are labels laid over it.
  {
    id: 'kaart-ijs',
    kind: 'scene',
    aspect: '3:2',
    prompt:
      "Illustration for a children's game, landscape format: a polar coast seen from high above at a three-quarter angle, like a friendly picture map. " +
      'The left half and the top-left is snowy land: a row of three grey rocky mountains with snowy tops along the top left, and from between them one big glacier, a wide river of glossy light-blue ice with cracks and stripes, flows down a valley towards the bottom middle, where it ends at the coast in a tall white-blue ice cliff standing in the sea. ' +
      'The right half and the bottom are calm deep-blue sea with a few small white wave lines. In the sea in the lower right, well away from the coast, floats one single round flat white ice floe with a little snow on top and a light-blue edge, about as big as a hand in the picture, nothing on it. ' +
      'Keep a clear empty strip of snow above the middle of the glacier and a clear empty strip of sea just above the ice floe. ' +
      'Modern flat cartoon style: bold rounded shapes, a clean thick dark-navy outline around everything, soft simple shading, bright cheerful colours, low detail. No animals, no people, no boats, no buildings, no text, no letters, no labels, no frame.',
  },
  thing('warmtelamp', 'A lab heat lamp on a tall thin metal stand with a round foot, its big round lamp head tilted down, with a glowing orange-yellow bulb. Show the light only as a few short solid yellow lines under the lamp head: no glow, no halo, no transparency.', { size: 360 }),
  {
    id: 'grot-binnen',
    kind: 'scene',
    aspect: '4:3',
    size: 1200,
    prompt:
      "Illustration for a children's game, landscape format: the inside of a glacier ice cave, seen from the front. " +
      'The back wall is thick glacier ice with clear sections: on the LEFT third, many thin horizontal stripes of old snow layers, ' +
      'light and darker grey-blue bands stacked like a layer cake; in the MIDDLE, a big patch of deep glowing clear blue ice; ' +
      'one big round grey stone frozen into the ice on the RIGHT side of the wall, halfway up; a cluster of small round white air ' +
      'bubbles frozen in the ice just left of the middle. Along the top edge a row of icicles with water drops falling from them. ' +
      'Across the bottom of the picture a small stream of meltwater runs over the cave floor from left to right, light blue with ' +
      'white ripples. Modern flat cartoon style, bold rounded shapes, cool blues and whites, soft light. No people, no animals, no text.',
  },
  thing('fotobord', 'A wooden notice board on two short legs standing in the snow, with two big printed landscape photos pinned next to each other on it: both show the same icy bay with a glacier. A little snow on top of the frame. No text.', { size: 380 }),
  thing('steen', 'One rounded grey stone with a few darker speckles and a glossy highlight. Nothing else.', { size: 220 }),
);

// IJseiland's skating race on the frozen lake (src/world/Race.tsx): the three animals on the ice, the things to pick up, flags and the cup.
assets.push(
  creature('poolvos-schaats', 'The same arctic fox as in the reference image: identical design, colours, outline and art style. Now it is ice skating, seen from the side, facing to the right: standing on its hind legs, leaning forward low like a speed skater, one front paw swinging behind its back, one hind leg pushing out behind it. A small red knitted scarf flutters behind its neck. On each hind paw a small shiny silver ice skate blade. Lively and fast. Only the fox: no ice, no ground, no shadow.', { ref: 'poolvos-loopt' }),
  creature('zeehond-glijdt', 'The same seal as in the reference image: identical design, colours, outline and art style. Now it slides fast over the ice on its belly, seen from the side, facing to the right: its long body stretched out flat and low, both front flippers pressed tight against its sides, head forward and up with a happy grin, back flippers lifted up a little behind it. A small yellow knitted scarf flutters behind its neck. Speedy and joyful. Only the seal: no ice, no water, no ground, no shadow, no speed lines.', { ref: 'zeehond-loopt' }),
  creature('ijsbeer-schaats', 'The same polar bear as in the reference image: identical design, colours, outline and art style. Now it is ice skating, seen from the side, facing to the right: standing upright on its hind legs, big and strong, leaning forward, both front paws swinging, one hind leg pushing out behind it. A small blue knitted scarf flutters behind its neck. On each hind paw a shiny silver ice skate blade. Determined and friendly. Only the bear: no ice, no ground, no shadow.', { ref: 'polarbear-loopt' }),
  thing('sneeuwvlok', 'One big sparkling snowflake: six arms with little branches, bright icy white and light blue, with a soft glow and a glossy highlight. Nothing else.', { size: 220 }),
  thing('sneeuwbal', 'One round, packed snowball: white with soft light-blue shading and a few little clumps of snow on its surface. Nothing else.', { size: 220 }),
  creature('koude-wind', 'A small cute cloud of cold wind: a round light-blue puffy cloud with a friendly face with puffed cheeks, blowing a strong gust to the right; the gust is drawn as three swirly white-blue wind curls with a few small snowflakes in them.', { size: 260 }),
  thing('ijspakket', 'A magical pick-up for a race on the ice: a glittering, glowing cube of clear light-blue ice with rounded corners, floating, with a small snowflake shape frozen inside it and a few white sparkles around it. Nothing else.', { size: 220 }),
  thing('logboek', 'A thick closed notebook lying flat at a slight angle, with a dark blue cloth cover, a red elastic band around it, a ribbon bookmark sticking out at the bottom and a small white snowflake shape on the cover. Slightly worn corners. No text.', { size: 300 }),
  thing('radiopost', 'A small outdoor polar radio post standing in the snow: a sturdy little wooden table with a chunky old-fashioned green-grey radio transmitter on it, with round dials, a big round tuning knob and a microphone on a short stand, and right beside the table a tall thin metal antenna mast with a little red light on top. Some snow on the table and on the radio. Seen from the front, slightly from above. No text.', { size: 480 }),
  thing('racevlag', 'A thin wooden pole standing straight up with a small triangular orange-red flag waving on top. At the very bottom the pole goes into a small low heap of snow. Nothing else.', { size: 260 }),
  // The lake ice screen (src/world/LakeIce.tsx): a cut through the frozen lake. The ice itself is drawn in the screen, as its thickness changes.
  {
    id: 'meer-lucht',
    kind: 'scene',
    aspect: '21:9',
    prompt:
      "Illustration for a children's game, very wide panorama format: a calm winter landscape seen from the middle of a frozen lake. " +
      'Pale blue sky with two soft white clouds. In the distance, across the whole width, a low far shore with rounded snowy hills and a row of small snow-covered pine trees, and one tiny red wooden cabin with a snowy roof. ' +
      'The bottom quarter of the picture, edge to edge, is perfectly flat, smooth, clean white snow lying on the lake, with nothing on it: it must end in pure white along the whole bottom edge. ' +
      'Modern flat cartoon style, bold rounded shapes with a clean dark-navy outline, cool blues and whites, soft cel shading. No people, no animals, no text.',
  },
  {
    id: 'meer-onder',
    kind: 'scene',
    aspect: '4:3',
    prompt:
      "Illustration for a children's game, landscape format: under water in a cold lake in winter, seen from the side, like looking into an aquarium. " +
      'The whole picture is water: clear blue at the top, getting deeper and darker blue towards the bottom, with a few soft pale rays of light slanting down from the top edge. ' +
      'The top third is only open water with a few tiny air bubbles: nothing else there. ' +
      'In the lower half: two cute round orange-and-yellow fish swimming on the right side, one small silver fish on the left, and along the bottom edge a lake bed of rounded grey pebbles and sand with three clumps of green water plants. ' +
      'Modern flat cartoon style, bold rounded shapes with a clean dark-navy outline, soft cel shading. No ice, no surface, no people, no text.',
  },
  thing('handboor', 'A hand ice auger for drilling a hole in lake ice, standing perfectly upright and straight, seen from the side: at the very top a horizontal bright red handle bar with two round grips, below it a long straight silver metal shaft, and at the bottom a wide light-blue steel spiral screw blade with three turns that ends in a sharp point at the very bottom. Tall and narrow. Nothing else.', { size: 420 }),
  // The photo wall (src/world/ThenNow.tsx): the same bay long ago and today. The polar bear is laid over the photos in the screen.
  {
    id: 'baai-toen',
    kind: 'scene',
    aspect: '3:2',
    prompt:
      "Illustration for a children's game, landscape format: a cold arctic bay about a hundred years ago, seen from a low hill on the shore. Pale blue sky. " +
      'In the background on the left stands a tall grey rocky mountain with snow on its top. In the background on the right stands a tall grey mountain covered by a big thick white snow cap that reaches halfway down its sides. ' +
      'Between the two mountains a huge white and light-blue glacier flows down the valley from the upper left and reaches far out into the sea in the middle of the picture, where it ends in a tall cliff of ice standing in the water. The surface of the glacier is clean white with a few light-blue crevasse lines and no water on it. ' +
      'The sea is deep blue and fills the middle and the right of the lower half. On the sea float five big flat white ice floes, spread over the right half of the picture. ' +
      'In the lower left corner is the foreground shore: a rounded hill completely covered in smooth white snow. ' +
      'Modern flat cartoon style, bold rounded shapes with a clean dark-navy outline, cool blues and whites, soft cel shading. No animals, no people, no boats, no buildings, no text.',
  },
  {
    id: 'baai-nu',
    kind: 'scene',
    aspect: '3:2',
    ref: 'baai-toen',
    prompt:
      'The same arctic bay as in the reference image: the same viewpoint, the same two mountains in the same places, the same composition and exactly the same art style and outline, but today, after the climate has warmed. Change exactly these five things and keep everything else the same. ' +
      '1. The glacier has shrunk: it is much shorter and thinner and ends high up in the valley on the left, far away from the sea. Where the glacier used to lie there is now bare grey-brown rock and gravel all the way down to the water. ' +
      '2. On the small glacier that is left there are three bright blue pools of meltwater. ' +
      '3. The mountain on the right has lost its snow cap: it is bare grey rock with only one tiny patch of snow at the very top. ' +
      '4. The sea is almost empty: only one small ice floe is left, on the right. ' +
      '5. The foreground hill in the lower left corner has no snow any more: it is brown earth with patches of green grass and a few tiny flowers. ' +
      'No animals, no people, no boats, no buildings, no text.',
  },
  // The ice core screens (src/world/IceCore.tsx): the top of the glacier for drilling (the ice itself is drawn in the screen), the cold room for looking.
  // The sled run (src/world/SledRun.tsx): the backdrop, drawn mirrored copy after copy as it scrolls by.
  // Its top part (sky and mountains) scrolls slowly, its snowfield fast.
  {
    id: 'sleetocht',
    kind: 'scene',
    aspect: '21:9',
    prompt:
      "Illustration for a children's game, very wide panorama format, seen from the side: a wide open snowy plain on a polar island on a bright cold day. " +
      'The top 40% is a pale blue sky with two soft white clouds and, low on the horizon across the whole width, a row of rounded white-and-light-blue snowy mountains. ' +
      'The bottom 60%, edge to edge, is a gently rolling white snowfield seen slightly from above, with soft light-blue shadows of little snow drifts and wind ripples, getting a little brighter towards the bottom edge. ' +
      'Left and right edges look alike (the same height of mountains and snow), so copies can be put side by side. ' +
      'Nothing standing on the snow: no trees, no rocks, no buildings, no tents, no sleds, no flags. ' +
      'Modern flat cartoon style, bold rounded shapes with a clean dark-navy outline, cool blues and whites, soft cel shading. No people, no animals, no text.',
  },
  {
    id: 'gletsjer-lucht',
    kind: 'scene',
    aspect: '21:9',
    prompt:
      "Illustration for a children's game, very wide panorama format: on top of a big glacier on a clear cold day. " +
      'Pale blue sky with one soft white cloud. In the distance, across the whole width, a row of pointed icy mountain peaks in white and light blue. On the far left stands one small orange dome tent with a little red flag on a pole beside it; on the far right a wooden sledge with two boxes. The middle of the picture is empty. ' +
      'The bottom quarter of the picture, edge to edge, is perfectly flat, smooth, clean white snow with nothing on it: it must end in pure white along the whole bottom edge. ' +
      'Modern flat cartoon style, bold rounded shapes with a clean dark-navy outline, cool blues and whites, soft cel shading. No people, no animals, no text.',
  },
  {
    id: 'vriezer-binnen',
    kind: 'scene',
    aspect: '16:9',
    prompt:
      "Illustration for a children's game, wide landscape format: inside the walk-in cold room of a polar research station, seen straight on. " +
      'Frosty light-blue metal walls with a little white frost and a few small icicles along the top edge. On the far left and on the far right stand tall metal racks whose shelves hold long clear tubes with cylinders of ice in them. A cold white lamp hangs at the top in the middle. ' +
      'The whole middle of the picture is an empty plain wall. Across the whole bottom third runs the top of a clean brushed-steel work table, seen slightly from above, completely empty. ' +
      'Modern flat cartoon style, bold rounded shapes with a clean dark-navy outline, cool blues, whites and steel greys, soft cel shading. No people, no animals, no text, no letters, no numbers.',
  },
  // The freezer's air meter (IceCore.tsx): a bubble goes in the glass bell, its CO₂ shows as bars on the wide screen.
  thing('luchtmeter', 'A friendly science-lab machine that measures air, seen exactly straight from the front: a wide, low, chunky rounded box in light steel grey with a teal-green trim, much wider than tall. On top at the left sits a clear round glass bell jar (empty) joined to the box by a short silver pipe. Almost the whole front of the box is one big wide flat screen, completely blank and plain very dark navy blue: nothing on it at all. Below the screen a thin strip with three small round buttons (red, yellow, green). Short stubby feet. Nothing else.', { aspect: '4:3', size: 640 }),
  // The ice-age core (IceCore.tsx): the game fills the tube itself, to how warm it was.
  thing('thermometer-leeg', 'The same thermometer as in the reference image (identical shape, outline, scale marks and art style), but the glass tube above the round red bulb is completely EMPTY: plain white-cream inside the whole tube, no red in the tube at all. Only the round bulb at the bottom is red.', { ref: 'thermometer' }),
  thing('handwiel', 'A round hand wheel for turning a machine, seen exactly straight from the front so that it is a perfect circle: a thick bright red round rim, four straight grey steel spokes that meet in a round dark-grey hub in the exact centre, and one round red ball handle fixed on the rim at the very top. Nothing else.', { size: 420 }),
  // The radio post (src/world/Radio.tsx): the hut the radio set stands in.
  {
    id: 'radiohut',
    kind: 'scene',
    aspect: '16:9',
    prompt:
      "Illustration for a children's game, wide landscape format: inside a small cosy wooden radio hut at a polar research station, seen straight on. " +
      'A wall of warm brown horizontal wooden planks. In the upper left a square window with a wooden frame: through it a snowy landscape at dusk with a tall radio mast and green northern lights in a dark blue sky. In the upper right a small wooden shelf with a red thermos flask, a pair of headphones and a rolled-up map. A warm yellow lamp hangs at the top in the middle. ' +
      'The whole middle of the wall is empty plain planks. Across the whole bottom quarter runs the top of a sturdy wooden desk, seen slightly from above, completely empty. ' +
      'Modern flat cartoon style, bold rounded shapes with a clean dark-navy outline, warm browns with cool blue accents, soft cel shading. No radio, no people, no animals, no text, no letters, no numbers.',
  },
  thing('schaatsbeker', 'A shiny golden trophy cup with two big handles on a small light-blue base, and on top of the cup a small silver ice skate. Nothing else.', { size: 360 }),

  // ---- IJseiland: build your own snowman (src/world/BuildSnowman.tsx) ----
  // Building blocks that fit together, so only six drawings are new. Each is cut tight around its subject
  // (`trim`), so the game knows exactly how big it is. The rest is made from pictures that were there already
  // (`from`): the snowball, a lump of coal out of the grey stone, an upside-down bucket for a hat, and the
  // knitwear in three more colours.
  thing('pop-neus', "A carrot nose for a snowman, shown on its own: one single short, chunky orange carrot without any leaves and without any green, lying exactly horizontally, with its thick round end on the right and its pointed tip on the left. Seen exactly from the side. Nothing else.", { size: 200, trim: true }),
  thing('pop-tak', "A bare brown tree branch that serves as a snowman's arm, shown on its own: one fairly straight, sturdy stick running diagonally from the bottom right corner of the image up to the top left corner, and at the top left end it splits into three short twigs spread like the fingers of a little hand. No leaves, no snow, nothing else.", { size: 360, trim: true }),
  thing('pop-hoed', "A black top hat for a snowman, shown on its own, seen straight from the front and very slightly from above: a tall dark charcoal-black cylinder crown with a bright red band around its base, and a flat round brim at the bottom drawn as a wide, narrow ellipse. Empty, not worn by anyone, nothing under it.", { size: 320, trim: true }),
  thing('pop-muts', "A knitted woolly winter hat (a beanie) for a snowman, shown on its own, seen straight from the front: bright pure red ribbed wool, a wide folded white brim along the bottom and a fluffy white pompom on top. Its bottom edge is one straight horizontal line. Empty, not worn by anyone: no head and nothing under it. Only red and white wool.", { size: 320, trim: true }),
  thing('pop-sjaal', "A knitted winter scarf exactly as it sits around a snowman's neck, but shown completely on its own with nothing inside it: bright pure red wool with a few thin white stripes. It is one wide band running from the left side of the image to the right side, curving gently downwards in the middle like a shallow smile. At the right end there is a knot, and from the knot one short end of the scarf hangs straight down, ending in white fringe. No neck, no body, no head, no figure, no snowman: only the scarf.", { size: 420, trim: true }),
  thing('pop-want', "One single knitted mitten, shown on its own: bright pure red wool with a white ribbed cuff. It is held up diagonally as if waving: the cuff at the bottom right, the rounded end for the fingers at the top left, and the thumb sticking out towards the top. Empty, no hand, no arm. Only red and white wool.", { size: 200, trim: true }),
  { id: 'pop-bal', from: 'sneeuwbal', size: 420, trim: true },
  { id: 'pop-kool', from: 'steen', size: 140, trim: true, dark: 0.3 },
  { id: 'pop-emmer', from: 'melkemmer-leeg', size: 300, trim: true, turn: 180 },
  { id: 'pop-bezem', from: 'bezem', size: 360, trim: true },
  { id: 'pop-dennenappel', from: 'g-pinecone', size: 160, trim: true },
  ...['pop-muts', 'pop-sjaal', 'pop-want'].flatMap((id) => [
    { id: `${id}-blauw`, from: id, hue: 212 },
    { id: `${id}-groen`, from: id, hue: 138 },
    { id: `${id}-geel`, from: id, hue: 46 },
  ]),
);
