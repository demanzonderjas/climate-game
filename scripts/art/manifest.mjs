// Every illustration in the app, described once. `generate.mjs` turns these
// into public/art/<id>.webp. Edit a prompt and re-run with that id to redo one.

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

const OBJECT = 'It is an object, so it has no face and no eyes.';

const thing = (id, subject, extra = {}) => ({ id, prompt: `${subject} ${OBJECT}`, ...extra });
/**
 * A plant the player puts in the ground somewhere on an island. It always stands outside, so it is
 * drawn as a whole living plant growing out of the ground, like the sunflower (its style reference):
 * never in a pot, planter or vase, never a cut branch, a picked flower or a loose fruit. Its stems end in a
 * small flat patch of earth, so it looks rooted in the ground instead of standing on top of it.
 */
const PLANTED =
  'Draw it as a whole living plant standing upright, growing straight out of the ground outdoors, the way the plant in the reference image stands. ' +
  'At the very bottom the stems disappear into the ground: a small, flat, low oval patch of brown earth, seen from slightly above, so the plant clearly grows out of the ground and is rooted there. ' +
  'No pot, no planter, no box, no vase, no raised mound, not cut, not picked, not lying down. ' +
  'Same art style, outline thickness and colouring as the reference image.';
const plant = (id, subject, extra = {}) => thing(id, `${subject} ${PLANTED}`, { ref: 'g-sunflower', ...extra });
const creature = (id, subject, extra = {}) => ({ id, prompt: subject, ...extra });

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
const SAME_LIGHT = 'The same traffic light as in the reference image: identical pole, housing, shape and art style. But now';
const SAME_WALK =
  'A pedestrian traffic light in the same art style as the reference image: a tall grey pole with a housing of only two square lamps, one above the other, ' +
  'and lower on the pole a small yellow box with a big round push button for pedestrians. Now';

export const assets = [
  // ---- mascot ----
  creature('bo-happy', `${BO} Happy and smiling, waving hello with one hand.`, { size: 520 }),
  creature('bo-wow', `${SAME_BO} cheering with both arms up in the air, big open-mouth laugh, sparkling eyes, a few yellow stars around.`, { ref: 'bo-happy', size: 520 }),
  creature('bo-sad', `${SAME_BO} a little worried and sad, small frown, eyebrows raised, arms hanging down.`, { ref: 'bo-happy', size: 520 }),
  creature('bo-hot', `${SAME_BO} far too hot: sweating with big sweat drops, tongue out, tired half-closed eyes, the blue body tinted warm orange-red, fanning itself with one hand.`, { ref: 'bo-happy', size: 520 }),
  creature('bo-cold', `${SAME_BO} freezing cold: shivering, wearing a knitted orange scarf and a woolly hat, body pale icy blue with a little frost, chattering teeth, a few white snowflakes around.`, { ref: 'bo-happy', size: 520 }),

  // ---- background ----
  {
    id: 'bg-home',
    kind: 'scene',
    aspect: '9:16',
    prompt:
      "Background illustration for a children's mobile game, portrait format. Soft rolling green hills in the lower third " +
      'with a few round trees, two white wind turbines and small flowers. A large calm light-blue sky fills the rest, with a few ' +
      'soft white clouds and a gentle yellow sun in the top right corner. Modern flat cartoon style, bold rounded shapes, ' +
      'bright cheerful colours, low detail, lots of empty sky. No characters, no animals, no buildings, no text.',
  },

  // ---- game icons ----
  thing('icon-lab', 'A small glass greenhouse with green plants inside and a red thermometer standing next to it.'),
  thing('icon-sorting', 'A green recycling bin with its lid open and a white recycling-arrows symbol on the front, a banana peel and a plastic bottle dropping into it.'),
  thing('icon-energy', 'A glowing yellow light bulb with a small green leaf inside the glass.'),
  thing('icon-memory', 'Two playing cards overlapping: one face down with an orange leaf pattern on its back, one face up showing a green tree.'),
  thing('icon-quiz', 'A white speech bubble with one big bold blue question-mark symbol inside.'),
  thing('icon-travel', 'A cute friendly yellow and blue train, front three-quarter view.'),
  thing('icon-bike', "A child's red bicycle with a wicker basket on the handlebars, side view."),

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
  thing('plaster', 'A used beige adhesive plaster (band-aid).'),
  thing('sponge', 'An old worn kitchen sponge, yellow with a green scrubbing side.'),
  thing('balloon', 'One burst party balloon: a limp, torn, deflated red rubber balloon with its knot and a short white string, lying flat. Clearly a balloon, not food.'),

  // ---- sorting: bins ----
  thing('bin-gft', 'A plastic wheelie bin for household waste with a closed lid and two wheels, front three-quarter view. Colour: grass green. On the front a simple white apple symbol.'),
  thing('bin-paper', `${SAME_BIN} colour royal blue, symbol a simple white sheet of paper.`, { ref: 'bin-gft' }),
  thing('bin-pmd', `${SAME_BIN} colour bright orange, symbol a simple white bottle.`, { ref: 'bin-gft' }),
  thing('bin-rest', `${SAME_BIN} colour dark grey, symbol a simple white tied rubbish bag.`, { ref: 'bin-gft' }),

  // ---- energy: devices and people ----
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
  thing('trip-school', 'A friendly small school building with a red roof, a clock and a bell tower.'),
  creature('trip-friend', 'Two happy children playing together with a ball, full body.'),
  thing('trip-paris', 'The Eiffel Tower.'),
  thing('trip-team', 'A classic black and white football (soccer ball) with a small yellow trophy behind it.'),
  thing('trip-newcar', 'An old broken-down car with its bonnet open and a little grey smoke coming out, and a wrench next to it.'),
  thing('walk', 'A pair of colourful children\'s sneakers walking, one in front of the other.'),
  thing('car', 'A small red petrol car seen from the front three-quarter view with a little grey exhaust cloud behind it.'),
  thing('bus', 'A green city bus, front three-quarter view.'),
  thing('scooter', 'A light-blue moped scooter, side view.'),
  thing('helicopter', 'A red helicopter.'),
  thing('plane', 'A white and blue passenger aeroplane flying.'),
  thing('ecar', 'A small green electric car with a charging cable and plug attached, front three-quarter view.'),
  thing('suv', 'A very big dark-grey off-road SUV with huge tyres and a large dark exhaust cloud behind it.'),
  thing('smoke', 'A dark grey puffy smoke cloud.'),
  thing('leaf', 'One single simple green leaf with a classic pointed oval shape, a short stem and a lighter central vein.'),

  // ---- bike game ----
  creature('rider', 'A happy child wearing a helmet riding a bicycle, seen from behind (rear view, riding away from the viewer), full body with the whole bike visible. Floating on the flat background: no road, no ground line, no shadow.'),
  thing('factory', 'A small factory with two chimneys blowing dark grey smoke.'),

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

  // ---- ranks ----
  creature('rank-0', 'A cute yellow chick hatching out of a cracked egg.'),
  thing('rank-1', 'A magnifying glass with a brown handle, and a green leaf seen through the lens.'),
  creature('rank-2', 'A wise little brown owl wearing round glasses and a dark-blue graduation cap.'),
  thing('rank-3', 'A shiny gold medal on a green ribbon with a star embossed in the middle.'),
  thing('rank-4', 'A shiny golden trophy cup with a small planet Earth sitting on top.'),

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
  // Things that drop out of a tree when you shake it (g-apple above is one of them too).
  thing('g-acorn', 'A brown acorn with its little textured cap and a short stem.'),
  thing('g-pear', 'A ripe yellow-green pear with a brown stem and one green leaf.'),
  thing('g-pinecone', 'A brown pine cone with rounded open scales.'),
  thing('g-coconut', 'A round brown hairy coconut.'),
  creature('g-frog', 'A cute green frog sitting.'),
  plant('g-wheat', 'A small clump of ripe wheat growing in the field: about seven thin golden stalks standing up, each with a golden wheat ear on top, a few long leaves.'),
  creature('g-duck', 'A cute yellow duck.'),
  plant('g-strawberry', 'A low bushy strawberry plant: a clump of green three-part leaves, two small white flowers, and three ripe red strawberries hanging down on thin stems near the ground.'),
  creature('g-rabbit', 'A cute brown rabbit sitting.'),
  thing('g-rainbow', 'A rainbow arc with red, orange, yellow, green and blue bands, with a small white cloud at each end.'),

  // ---- the shop's surprise package, and the special plants that only come out of it ----
  thing('gift', 'A wrapped present: a cube-shaped gift box in bright yellow wrapping paper, tied with a wide red ribbon and a big red bow on top. The dark outline is the outermost edge: no white border or halo around it.'),
  plant('g-pumpkin', 'A low pumpkin plant seen from the side: a big round orange pumpkin resting heavily on the patch of earth at the very bottom, its short stem attached to a low green vine that creeps along the ground, with three big green leaves and one yellow flower close to the ground behind it. The pumpkin touches the ground; nothing hangs in the air.'),
  plant('g-clover', 'A low clump of clover: many small round three-part green leaves on short stems, one leaf in front with four leaves, and two round white clover flowers.'),
  plant('g-cornflower', 'A small cornflower plant: three bright blue cornflowers on thin green stems with narrow leaves.'),

  // ---- plants the shop only sells once you have reached a later island (two per island) ----
  plant('g-flowerbox', 'A bushy red geranium plant: round green leaves and several round clusters of bright red flowers on upright stems, with a few yellow marigolds growing next to it.'),
  plant('g-tomato', 'A tomato plant growing in the vegetable garden: a green leafy stem tied to a thin wooden stake standing in the ground, with three round red tomatoes and one green tomato hanging from it.'),
  plant('g-corn', 'A tall green corn (maize) plant with long leaves and one big yellow corn cob showing.'),
  plant('g-poppy', 'A small poppy plant: two bright red poppy flowers with black centres on thin green stems, one closed green bud and a few jagged leaves.'),
  thing('g-snowdrop', 'A snowdrop plant: three small white drooping bell-shaped flowers on green stems with narrow green leaves, growing out of a little mound of white snow.'),
  thing('g-snowpine', 'A small dark green pine tree with thick white snow lying on its branches.'),
  thing('g-palm', 'A small palm tree with a curved brown trunk, big green fronds and two brown coconuts.'),
  plant('g-hibiscus', 'A small hibiscus shrub: a bushy plant with glossy green leaves and three big orange-red hibiscus flowers with long yellow stamens.'),
  // On things in the shop that are not for sale yet.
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
  thing('workshop', 'A small cosy wooden workshop shed with a red roof, a wide open double door showing a dark inside, and a round wooden sign with a grey gear wheel above the door. Seen from the front, slightly from above.'),
  thing('kit', 'A big wooden shipping crate with a white wind turbine symbol painted on the front, closed with rope.'),

  // ---- Stadseiland ----
  thing('flat', 'A tall friendly apartment building with five floors, many windows with coloured curtains, small balconies with plants and a flat roof. Seen from the front, slightly from above.'),
  thing('school', 'A cheerful red brick primary school building with a big clock above the double door, large windows and a small bell tower. Seen from the front, slightly from above.'),
  thing('busdepot', 'A bus garage: a wide low building with a rounded roof and one big open door, with the front of a friendly yellow bus looking out. Seen from the front, slightly from above.'),
  thing('klimaatlab', 'A cheerful small science lab building for children: a round white building with a big glass greenhouse dome on top with green plants growing inside it, a red weather vane on the dome, a big round red-and-white thermometer on the front wall, a small satellite dish, and an open light-blue door. Seen from the front, slightly from above.'),
  thing('ijsschots', 'A flat floating ice floe seen from slightly above: a wide, low, flat slab of white ice with light-blue sides and a few soft snow bumps on top. It is flat on top so something could sit on it.'),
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
  creature('duif', 'A cute grey city pigeon standing.'),
  creature('kat', 'A cute orange tabby cat sitting.'),
  creature('mus', 'A cute little brown sparrow standing, with a clean thick dark-navy outline.'),

  // ---- Boereneiland ----
  thing('schuur', 'A big red wooden farm barn with a white-trimmed wide open double door and a hayloft window. Seen from the front, slightly from above.'),
  thing('waterput', 'A round stone water well with a small wooden roof, a rope and a wooden bucket.'),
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
  // ---- the bigger farm (Boereneiland 2): buildings, the tractor you drive, the mill, the market ----
  thing('boerderij', 'A cosy Dutch farmhouse: white walls, a big sloping thatched brown roof, a green front door, green shutters, a little chimney, a rain gutter with a downpipe at the corner. Seen from the front, slightly from above.', { size: 480 }),
  thing('stal', 'A long low wooden cow stable: dark red wooden walls, a grey corrugated roof, a big open stable door in the middle with dark inside, small square windows. Seen from the front, slightly from above.', { size: 480 }),
  thing('stal-vol', 'Exactly ONE building: the same single long low cow stable as in the reference image (one building only, the same size and position), but far too full: in the open stable door in the middle, three cute black and white cow heads are squeezed together looking out, and in each small window one cow head peeks out. Identical building, colours and art style; nothing behind it, no second building.', { ref: 'stal', size: 480 }),
  thing('kippenhok', 'A small wooden chicken coop on short legs: a little red wooden house with a sloping roof, a tiny round door with a wooden ramp going down to the ground, a nest box on the side.', { size: 400 }),
  thing('molen', 'A Dutch grain windmill WITHOUT its sails: a tall eight-sided body covered in brown thatch on a round red brick base with a small green door, a little balcony around the middle, a pointed cap on top, and only a small round wooden hub at the top front where the sails would be attached. No sails, no blades.', { size: 480 }),
  thing('molen-wieken', 'Only the four sails of a Dutch windmill, seen exactly from the front, flat, forming a perfect plus-sign cross: four long wooden lattice sails of equal length, each a narrow rectangle of crossed wooden slats with a white cloth, meeting at a round dark wooden hub exactly in the centre of the image. Nothing else.', { size: 480 }),
  thing('trekker', 'A small friendly open farm tractor without a cabin, seen exactly from the side (flat side view, no perspective), driving to the right: front of the tractor on the right. Bright red bonnet, a big black rear wheel on the left and a small black front wheel on the right, an empty black seat on top above the rear wheel, a steering wheel in front of the seat, a short silver exhaust pipe. Nobody sits on it.', { size: 420 }),
  // Oma Tine's shop on Kanjereiland. Oma herself is drawn behind the counter by the game, and the
  // name goes on the empty sign in code (so it can be translated).
  thing('winkel', 'A cosy small wooden shop stall seen straight from the front: two wooden posts holding a scalloped awning with broad red and cream stripes, and above the awning an empty plain light wooden sign board with nothing written on it. Below, a wide wooden counter at about a third of the height, with on top of it a neat stack of folded colourful T-shirts, a small basket of paper seed packets and a little woolly hat. Between the counter and the awning the stall is completely open and empty: nobody stands in it, and there is no back wall, so the plain background shows through.', { size: 480 }),
  thing('marktkraam', 'A wooden market stall with a striped green and white awning, a wooden counter with empty wooden crates on it, seen from the front, slightly from above.', { size: 440 }),
  thing('vrachtwagen', 'A big white delivery lorry with a closed white box trailer, seen exactly from the side, driving to the left. A small globe sticker and an airplane sticker on the side of the box (no text). Grey exhaust pipe.', { size: 480 }),
  thing('regenton', 'A green plastic rain barrel standing on a low wooden stand, with a lid and a small brass tap near the bottom.'),
  thing('composthoop', 'An open wooden compost bin made of horizontal wooden slats, filled with a heap of dark compost, vegetable peels, leaves and an apple core, seen slightly from above.', { size: 400 }),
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
  thing('emmer-klaver', 'A wooden bucket full of fresh green clover and grass.'),
  thing('luizen', 'A small cluster of tiny green aphids crawling on a green leaf.'),
  thing('gifspuit', 'A garden pesticide spray bottle with a pump handle, a grey warning label with a black exclamation mark triangle.'),
  thing('lieveheersbeestjes', 'A small glass jar with a cork lid, with five cute red ladybugs with black spots inside.'),
  thing('soja', 'A big jute sack of soy beans, open at the top showing yellow soy beans, with a small picture of a cargo ship on the sack (no text).'),
  thing('burger', 'A beef hamburger in a bun with lettuce and tomato.'),
  thing('worst', 'A grilled sausage.'),
  thing('munt', 'A shiny round gold coin with a raised rim and a small leaf embossed in the middle. No numbers, no text.'),

  // ---- IJseiland ----
  thing('station', 'A polar research station: a bright red cabin on short stilts with round windows, an antenna and a small satellite dish, snow on the roof. No smoke and no chimney. Seen from the front, slightly from above.'),
  thing('labtent', 'A yellow dome-shaped expedition tent with a round window and a small flag on top, standing on snow.'),
  thing('ijsberg', 'A big white and light blue iceberg floating, with a pointed top.'),
  creature('zeehond', 'A cute grey seal lying on its belly, head up.'),
  creature('poolvos', 'A cute white arctic fox sitting.'),
  creature('sneeuwuil', 'A cute white snowy owl with yellow eyes.'),
  creature('walrus', 'A cute brown walrus with two white tusks.'),
  creature('papegaaiduiker', 'A cute puffin with a colourful orange beak, standing.'),
  creature('rendier', 'A cute reindeer with antlers, standing.'),
  thing('deken', 'A neatly folded thick white blanket.'),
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
  mapIsle('map-koraal', 'On it: a tropical island: palm trees, a white beach, a striped beach hut and a thatched dive hut, a little lagoon, and a bright colourful coral reef visible through the clear turquoise shallow water around it, a sea turtle swimming.'),
  sickIsle('map-kanjer-sick', 'map-kanjer', 'the grass is dull brown-grey, trees are bare stumps, litter and rubbish bags lie around, a grey smoking factory chimney stands where the turbines were, the pond is murky brown. No smoke covering the whole image.'),
  sickIsle('map-stad-sick', 'map-stad', 'traffic jams of grey cars, grey streets, no bikes, dull grey-brown parks, litter, a bit of brown exhaust haze near the roads. No smoke covering the whole image.'),
  sickIsle('map-boer-sick', 'map-boer', 'dry cracked brown fields, wilted crops, no animals, a muddy dried-up pond, litter, a grey dull barn. No smoke covering the whole image.'),
  sickIsle('map-ijs-sick', 'map-ijs', 'the ice is melting into slushy puddles and broken floes, patches of bare brown rock show, the pine trees are brownish, no polar bear, a noisy generator puffing dark smoke. No smoke covering the whole image.'),
  sickIsle('map-koraal-sick', 'map-koraal', 'the coral reef is bleached white and grey, plastic bottles, bags and fishing nets float in the water and lie on the beach, the palm trees droop, the water is a dull greenish grey. No smoke covering the whole image.'),
];
assets.push(...mapAssets);
assets.push(thing('map', 'A cheerful open folded paper sea map, seen slightly from above: light blue sea with three small green islands, a dotted route line between them and a tiny red sailboat. Cream paper with a few folds.'));

// Every bird also flies: two frames (wings up, wings down) drawn from its standing picture, all facing right.
export const FLYING_BIRDS = ['g-bird', 'mus', 'duif', 'sneeuwuil', 'papegaaiduiker'];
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
