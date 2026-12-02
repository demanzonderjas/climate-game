// The games inside the houses on Kanjereiland (see src/world/House.tsx): the word search themes,
// the picture quiz and the true-or-not-true statements. There is a lot of it on purpose: a child can
// come back many times and keep getting words and questions it has not seen yet.
// Short sentences: a child of six should be able to read them.

import type { Topic } from '../world/rooms';

/**
 * `pic: false`: the picture alone does not tell which word it is (shoes for WALK). Fine next to the
 * written word (word search, crossword), but not in games where the picture is the only clue.
 */
type Word = { word: string; art: string; fact: string; pic?: false };

/**
 * Word search themes. Every visit picks one theme and a few of its words.
 * A word is letters only (no spaces), at most 9 letters (the biggest grid). `art` is its picture.
 */
export const themes: { name: string; topic: Topic; words: Word[] }[] = [
  {
    name: 'Nature',
    topic: 'nature',
    words: [
      { word: 'TREE', art: 'tree', fact: 'A tree takes CO₂ out of the air. That is why trees are so great.' },
      { word: 'FOREST', art: 'g-pine', fact: 'Lots and lots of animals live in a forest.', pic: false },
      { word: 'LEAF', art: 'leaf', fact: 'In autumn the leaves fall. They turn into new soil.' },
      { word: 'PLANT', art: 'g-sprout', fact: 'Plants make oxygen. We breathe it in.' },
      { word: 'FLOWER', art: 'g-tulip', fact: 'Flowers give food to bees and butterflies.' },
      { word: 'SEED', art: 'seeds', fact: 'A tiny seed can grow into a big plant.', pic: false },
      { word: 'ACORN', art: 'g-acorn', fact: 'An oak tree grows from an acorn. Squirrels love to eat them.' },
      { word: 'APPLE', art: 'g-apple', fact: 'An apple from nearby does not have to travel far.' },
      { word: 'PEAR', art: 'g-pear', fact: 'Pears grow on a pear tree.' },
      { word: 'CLOVER', art: 'g-clover', fact: 'Bees love clover.' },
    ],
  },
  {
    name: 'Animals',
    topic: 'animals',
    words: [
      { word: 'FROG', art: 'g-frog', fact: 'A frog likes to live in clean water.' },
      { word: 'BEE', art: 'bee', fact: 'Bees help flowers and fruit to grow.' },
      { word: 'DUCK', art: 'g-duck', fact: 'Ducks swim in ditches and ponds.' },
      { word: 'HEDGEHOG', art: 'g-hedgehog', fact: 'A hedgehog loves a messy corner in the garden.' },
      { word: 'RABBIT', art: 'g-rabbit', fact: 'Rabbits live in holes under the ground.' },
      { word: 'BUTTERFLY', art: 'g-butterfly', fact: 'A butterfly was a caterpillar first.' },
      { word: 'SPARROW', art: 'mus', fact: 'The sparrow is a bird that likes to live close to people.' },
      { word: 'OWL', art: 'sneeuwuil', fact: 'An owl hunts mostly in the dark.' },
      { word: 'FOX', art: 'poolvos', fact: 'The arctic fox gets a white coat in winter.' },
      { word: 'SQUIRREL', art: 'g-squirrel', fact: 'A squirrel hides nuts for the winter.' },
      { word: 'BIRD', art: 'g-bird', fact: 'Birds build nests in trees and bushes.' },
      { word: 'BEAR', art: 'polarbear', fact: 'The polar bear needs the ice to hunt.' },
    ],
  },
  {
    name: 'The weather',
    topic: 'weather',
    words: [
      { word: 'SUN', art: 'sun', fact: 'The sun gives light and warmth. Solar panels turn it into power.' },
      { word: 'WIND', art: 'wind', fact: 'Wind makes wind turbines spin. That makes clean power.' },
      { word: 'RAIN', art: 'wx-rain', fact: 'Because of climate change, it sometimes rains very hard.' },
      { word: 'SNOW', art: 'wx-snow', fact: 'Snow is frozen water that falls from the clouds.' },
      { word: 'FOG', art: 'wx-fog', fact: 'Fog is a cloud that hangs very low.' },
      { word: 'STORM', art: 'wx-storm', fact: 'In a storm the wind blows very hard. Stay cosy inside!' },
      { word: 'CLOUD', art: 'wx-cloudy', fact: 'A cloud is made of very tiny drops of water.' },
      { word: 'HEAT', art: 'wx-heat', fact: 'When the Earth warms up, there are more hot days.' },
      { word: 'ICE', art: 'ice', fact: 'At the poles the ice is melting because the Earth is getting warmer.' },
      { word: 'RAINBOW', art: 'g-rainbow', fact: 'You see a rainbow when the sun shines while it rains.' },
      { word: 'SMOG', art: 'wx-smog', fact: 'Smog is dirty air from cars and factories.' },
      { word: 'WARMTH', art: 'thermometer', fact: 'A thermometer tells you how warm it is.', pic: false },
    ],
  },
  {
    name: 'Energy',
    topic: 'energy',
    words: [
      { word: 'LAMP', art: 'lamp', fact: 'Turn off the lamp when you leave the room.' },
      { word: 'WINDMILL', art: 'wind', fact: 'A windmill makes power from wind, with no smoke.', pic: false },
      { word: 'PANEL', art: 'paneel', fact: 'A solar panel makes power from sunlight.' },
      { word: 'CHARGER', art: 'charger', fact: 'Unplug the charger when your phone is full.' },
      { word: 'HEATER', art: 'kachel', fact: 'Turning the heater down a little saves lots of energy.' },
      { word: 'RADIO', art: 'radio', fact: 'Switch off the radio when nobody is listening.' },
      { word: 'LAPTOP', art: 'laptop', fact: 'Close your laptop when you are done.' },
      { word: 'FRIDGE', art: 'koelkast', fact: 'Close the fridge quickly. Then the cold stays inside.' },
      { word: 'POWER', art: 'lamp', fact: 'Clean power comes from the sun, the wind and water.', pic: false },
      { word: 'DYNAMO', art: 'part-motor', fact: 'A dynamo makes power when it spins around.', pic: false },
      { word: 'SWEATER', art: 'sweater', fact: 'Cold? Put on a sweater first, before you turn up the heating.' },
    ],
  },
  {
    name: 'On the move',
    topic: 'travel',
    words: [
      { word: 'BIKE', art: 'bike', fact: 'On a bike you go places with no exhaust fumes.' },
      { word: 'TRAIN', art: 'train', fact: 'Lots of people travel together on a train. That saves fuel.' },
      { word: 'BUS', art: 'bus', fact: 'Lots of people fit in one bus. That means far fewer cars.' },
      { word: 'CAR', art: 'car', fact: 'A petrol car puts out CO₂.' },
      { word: 'BOAT', art: 'boat', fact: 'A sailing boat is pushed along by the wind.' },
      { word: 'SCOOTER', art: 'scooter', fact: 'A petrol scooter makes dirty air and lots of noise. A bike does not!' },
      { word: 'WALK', art: 'walk', fact: 'Walking is the cleanest way to travel.', pic: false },
      { word: 'PLANE', art: 'plane', fact: 'A plane uses a lot of fuel.' },
      { word: 'TRACTOR', art: 'tractor', fact: 'The farmer works in the fields with a tractor.' },
      { word: 'STOPLIGHT', art: 'stoplicht', fact: 'Red means stop, green means go.' },
      { word: 'HELMET', art: 'rider', fact: 'With a helmet on, you ride your bike safely.', pic: false },
    ],
  },
  {
    name: 'Rubbish and stuff',
    topic: 'waste',
    words: [
      { word: 'WASTE', art: 'bin-pmd', fact: 'Waste goes in the right bin. Then it can be used again.', pic: false },
      { word: 'BOTTLE', art: 'bottle', fact: 'Old plastic bottles can be made into new things.' },
      { word: 'CAN', art: 'can', fact: 'An empty can goes in the bin for plastic and cans.' },
      { word: 'NEWSPAPER', art: 'newspaper', fact: 'Old newspapers are made into new paper.' },
      { word: 'BOX', art: 'box', fact: 'A cardboard box goes in the paper bin.' },
      { word: 'BAG', art: 'bag', fact: 'Take your own bag to the shop.' },
      { word: 'STRAW', art: 'rietje', fact: 'A plastic straw can end up in the sea. Drink without one!' },
      { word: 'BALLOON', art: 'balloon', fact: 'A balloon that flies away becomes litter.' },
      { word: 'MUG', art: 'mug', fact: 'You can use a mug again and again.' },
      { word: 'SPONGE', art: 'sponge', fact: 'You clean things with a sponge.' },
      { word: 'SCISSORS', art: 'schaar', fact: 'Cut up old things to make something new.' },
      { word: 'HAMMER', art: 'hamer', fact: 'Fixing things is better than buying new ones.' },
    ],
  },
  {
    name: 'Sea and ice',
    topic: 'sea',
    words: [
      { word: 'SEA', art: 'wave', fact: 'When the ice melts, the sea gets higher.', pic: false },
      { word: 'WAVE', art: 'wave', fact: 'The wind makes waves on the sea.' },
      { word: 'CORAL', art: 'koraal', fact: 'Coral turns white when the sea gets too warm.' },
      { word: 'STARFISH', art: 'zeester', fact: 'A starfish usually has five arms.' },
      { word: 'CRAB', art: 'krab', fact: 'A crab walks sideways.' },
      { word: 'FISH', art: 'vis', fact: 'Fish need clean water.' },
      { word: 'ICEBERG', art: 'ijsberg', fact: 'Most of an iceberg is hidden under the water.' },
      { word: 'DOLPHIN', art: 'dolfijn', fact: 'A dolphin is not a fish. It has to come up to breathe.' },
      { word: 'SEAL', art: 'zeehond', fact: 'Seals love to rest on the beach.' },
      { word: 'WALRUS', art: 'walrus', fact: 'A walrus has long tusks.' },
      { word: 'TURTLE', art: 'schildpad', fact: 'A sea turtle sometimes thinks a plastic bag is a jellyfish.' },
      { word: 'PELICAN', art: 'pelikaan', fact: 'A pelican catches fish with its big beak.' },
    ],
  },
  {
    name: 'Food',
    topic: 'food',
    words: [
      { word: 'BREAD', art: 'brood', fact: 'Bread is made from grain.' },
      { word: 'CHEESE', art: 'kaas', fact: 'Cheese is made from milk.' },
      { word: 'MILK', art: 'melk', fact: 'Milk comes from the cow.' },
      { word: 'LETTUCE', art: 'sla', fact: 'Lettuce from your own garden is super fresh.' },
      { word: 'TOMATO', art: 'tomaat', fact: 'A tomato grows well in the sun.' },
      { word: 'CARROT', art: 'carrot', fact: 'A carrot grows under the ground.' },
      { word: 'HONEY', art: 'honing', fact: 'Bees make honey from flowers.' },
      { word: 'CORN', art: 'g-corn', fact: 'Corn grows tall in the farmer’s field.' },
      { word: 'PUMPKIN', art: 'g-pumpkin', fact: 'Pumpkin is yummy in soup.' },
      { word: 'BERRY', art: 'g-strawberry', fact: 'Strawberries from nearby taste best in summer.' },
      { word: 'VEGGIES', art: 'veg', fact: 'Eating veggies is good for you and for the Earth.' },
      { word: 'EGG', art: 'ei', fact: 'A hen lays an egg almost every day.' },
    ],
  },
  {
    name: 'The farm',
    topic: 'farm',
    words: [
      { word: 'COW', art: 'koe', fact: 'Cows burp out a gas that warms up the Earth.' },
      { word: 'CHICKEN', art: 'kip', fact: 'A chicken loves to scratch around outside.' },
      { word: 'SHEEP', art: 'schaap', fact: 'The wool of a sheep makes a warm sweater.' },
      { word: 'PIG', art: 'varken', fact: 'Pigs roll in the mud to cool down.' },
      { word: 'BARN', art: 'schuur', fact: 'The farmer keeps all sorts of things in the barn.' },
      { word: 'WHEAT', art: 'g-wheat', fact: 'Wheat is ground into flour, and flour makes bread.' },
      { word: 'FLOUR', art: 'meel', fact: 'Flour is grain that is ground very fine.' },
      { word: 'PUMP', art: 'pomp', fact: 'Pump up your bike tyres. Then riding is much easier.' },
      { word: 'WATERING', art: 'watering-can', fact: 'Water plants in the morning. Then less water dries up.' },
      { word: 'SHOVEL', art: 'shovel', fact: 'You dig a hole for a tree with a shovel.' },
      { word: 'CRATE', art: 'crate', fact: 'Vegetables go to the market in a crate.', pic: false },
      { word: 'WATER', art: 'water', fact: 'Turn off the tap while you brush your teeth. That saves water.' },
    ],
  },
];

/** The picture quiz: three answers, the first is the right one (they are shuffled on the screen). */
export const quiz: { q: string; topic: Topic; a: { art: string; label: string }[]; explain: string }[] = [
  // ---- energy ----
  { topic: 'energy', q: 'What makes clean power?', a: [{ art: 'wind', label: 'Wind turbine' }, { art: 'factory', label: 'Factory' }, { art: 'car', label: 'Car' }], explain: 'A wind turbine makes power from wind, with no smoke.' },
  { topic: 'energy', q: 'What makes power from sunlight?', a: [{ art: 'paneel', label: 'Solar panel' }, { art: 'radio', label: 'Radio' }, { art: 'lamp', label: 'Lamp' }], explain: 'A solar panel catches sunlight and turns it into power.' },
  { topic: 'energy', q: 'It is cold at home. What do you do first?', a: [{ art: 'sweater', label: 'Put on a sweater' }, { art: 'kachel', label: 'Turn up the heat' }, { art: 'tv', label: 'Turn on the TV' }], explain: 'Put on a warm sweater. Then the heating does not have to work so hard.' },
  { topic: 'energy', q: 'Your phone is full. What do you do with the charger?', a: [{ art: 'charger', label: 'Unplug it' }, { art: 'lamp', label: 'Leave it in' }, { art: 'tv', label: 'Turn on the TV' }], explain: 'A charger left in the socket still uses a little power.' },
  { topic: 'energy', q: 'You leave the room. What do you do?', a: [{ art: 'lamp', label: 'Light off' }, { art: 'radio', label: 'Radio on' }, { art: 'kachel', label: 'Heat up' }], explain: 'Light off when nobody is there. That saves power.' },
  { topic: 'energy', q: 'What uses power, even when you can’t see it?', a: [{ art: 'koelkast', label: 'Fridge' }, { art: 'sweater', label: 'Sweater' }, { art: 'notebook', label: 'Notebook' }], explain: 'A fridge is on day and night. So close the door quickly.' },
  { topic: 'energy', q: 'Done playing. What do you do with the game console?', a: [{ art: 'console', label: 'All the way off' }, { art: 'tv', label: 'On standby' }, { art: 'lamp', label: 'Leave it on' }], explain: 'Even on standby it uses power. All the way off is better.' },
  { topic: 'energy', q: 'Which one is the odd one out? They all make clean power, except…', a: [{ art: 'factory', label: 'Smoky factory' }, { art: 'wind', label: 'Wind turbine' }, { art: 'paneel', label: 'Solar panel' }], explain: 'A smoky factory makes the air dirty. Wind and sun are clean.' },
  { topic: 'energy', q: 'What spins around on a wind turbine?', a: [{ art: 'part-blades', label: 'Blades' }, { art: 'part-mast', label: 'Pole' }, { art: 'lamp', label: 'Lamp' }], explain: 'The wind pushes the blades. That makes them spin.' },
  // ---- travel ----
  { topic: 'travel', q: 'How do you get to school if it is close by?', a: [{ art: 'bike', label: 'Bike' }, { art: 'car', label: 'Car' }, { art: 'helicopter', label: 'Helicopter' }], explain: 'Biking or walking is good for you and for the air.' },
  { topic: 'travel', q: 'Which trip is best for the Earth?', a: [{ art: 'train', label: 'Train' }, { art: 'plane', label: 'Plane' }, { art: 'car', label: 'Car' }], explain: 'Lots of people travel together on a train. That uses much less fuel.' },
  { topic: 'travel', q: 'What uses the most fuel?', a: [{ art: 'plane', label: 'Plane' }, { art: 'bike', label: 'Bike' }, { art: 'scooter', label: 'Kick scooter' }], explain: 'A plane uses a lot of fuel. A bike uses none at all.' },
  { topic: 'travel', q: 'Your whole class is going on a trip. What is smart?', a: [{ art: 'bus', label: 'All in one bus' }, { art: 'car', label: 'A car each' }, { art: 'helicopter', label: 'Helicopter' }], explain: 'Lots of children fit in one bus. That means far fewer cars.' },
  { topic: 'travel', q: 'Which car has no exhaust fumes?', a: [{ art: 'ecar', label: 'Electric car' }, { art: 'suv', label: 'Big petrol car' }, { art: 'car', label: 'Petrol car' }], explain: 'An electric car runs on power and has no exhaust pipe.' },
  { topic: 'travel', q: 'How do you get to the bakery around the corner?', a: [{ art: 'walk', label: 'Walk' }, { art: 'car', label: 'Car' }, { art: 'bus', label: 'Bus' }], explain: 'Around the corner is easy to walk. Healthy and clean!' },
  { topic: 'travel', q: 'Which one is the odd one out? They all go without petrol, except…', a: [{ art: 'suv', label: 'Big car' }, { art: 'bike', label: 'Bike' }, { art: 'scooter', label: 'Kick scooter' }], explain: 'A big car runs on petrol. A bike and a kick scooter run on muscle power.' },
  // ---- waste ----
  { topic: 'waste', q: 'Where do you throw a banana peel?', a: [{ art: 'bin-gft', label: 'Food waste bin' }, { art: 'bin-pmd', label: 'Plastic bin' }, { art: 'bin-paper', label: 'Paper bin' }], explain: 'Fruit and vegetable scraps go in the food waste bin. They turn into new soil.' },
  { topic: 'waste', q: 'Where does a plastic bottle go?', a: [{ art: 'bin-pmd', label: 'Plastic bin' }, { art: 'bin-gft', label: 'Food waste bin' }, { art: 'bin-paper', label: 'Paper bin' }], explain: 'Old plastic bottles can be made into new things.' },
  { topic: 'waste', q: 'What goes in the paper bin?', a: [{ art: 'newspaper', label: 'Newspaper' }, { art: 'bottle', label: 'Bottle' }, { art: 'apple', label: 'Apple core' }], explain: 'Old paper is made into new paper.' },
  { topic: 'waste', q: 'What goes in the food waste bin?', a: [{ art: 'apple', label: 'Apple core' }, { art: 'can', label: 'Can' }, { art: 'box', label: 'Box' }], explain: 'An apple core turns into compost: new soil for plants.' },
  { topic: 'waste', q: 'Where does an empty can go?', a: [{ art: 'bin-pmd', label: 'Plastic bin' }, { art: 'bin-gft', label: 'Food waste bin' }, { art: 'bin-paper', label: 'Paper bin' }], explain: 'Cans, plastic and drink cartons go together in one bin.' },
  { topic: 'waste', q: 'Where does a cardboard box go?', a: [{ art: 'bin-paper', label: 'Paper bin' }, { art: 'bin-pmd', label: 'Plastic bin' }, { art: 'bin-gft', label: 'Food waste bin' }], explain: 'Cardboard is paper. Fold the box flat, then more fits in.' },
  { topic: 'waste', q: 'Where does a broken mug go?', a: [{ art: 'bin-rest', label: 'Other waste' }, { art: 'bin-paper', label: 'Paper bin' }, { art: 'bin-gft', label: 'Food waste bin' }], explain: 'A broken mug can’t be recycled. It goes in the bin for other waste.' },
  { topic: 'waste', q: 'Your bike is broken. What is best?', a: [{ art: 'wrench', label: 'Fix it' }, { art: 'bin-rest', label: 'Throw it away' }, { art: 'car', label: 'Take the car' }], explain: 'Fixing things is often better than buying new ones.' },
  { topic: 'waste', q: 'What do you take to the shop?', a: [{ art: 'bag', label: 'Your own bag' }, { art: 'balloon', label: 'Balloon' }, { art: 'tv', label: 'TV' }], explain: 'With your own bag, you don’t need a new plastic bag.' },
  { topic: 'waste', q: 'What can you use again the most times?', a: [{ art: 'mug', label: 'Mug' }, { art: 'rietje', label: 'Plastic straw' }, { art: 'balloon', label: 'Balloon' }], explain: 'A mug lasts for years. You use a plastic straw only once.' },
  { topic: 'waste', q: 'Your sweater doesn’t fit anymore. What do you do?', a: [{ art: 'gift', label: 'Give it away' }, { art: 'bin-rest', label: 'Throw it away' }, { art: 'kachel', label: 'Burn it' }], explain: 'Another child will be happy with it. That way the sweater lasts a long time.' },
  // ---- nature and animals ----
  { topic: 'nature', q: 'What takes CO₂ out of the air?', a: [{ art: 'tree', label: 'Tree' }, { art: 'car', label: 'Car' }, { art: 'tv', label: 'TV' }], explain: 'Trees use CO₂ to grow.' },
  { topic: 'sea', q: 'Which animal has trouble when the ice melts?', a: [{ art: 'polarbear', label: 'Polar bear' }, { art: 'g-rabbit', label: 'Rabbit' }, { art: 'g-duck', label: 'Duck' }], explain: 'The polar bear hunts from the ice. If the ice melts, life gets hard for it.' },
  { topic: 'nature', q: 'Where do bees like to live?', a: [{ art: 'bijenhotel', label: 'Bee hotel' }, { art: 'factory', label: 'Factory' }, { art: 'car', label: 'Car' }], explain: 'A bee hotel and lots of flowers: that makes bees happy.' },
  { topic: 'nature', q: 'Who makes honey?', a: [{ art: 'bee', label: 'Bee' }, { art: 'g-ladybug', label: 'Ladybird' }, { art: 'g-butterfly', label: 'Butterfly' }], explain: 'Bees make honey from the sweet juice in flowers.' },
  { topic: 'sea', q: 'What turns white when the sea gets too warm?', a: [{ art: 'koraal', label: 'Coral' }, { art: 'vis', label: 'Fish' }, { art: 'krab', label: 'Crab' }], explain: 'In water that is too warm, coral loses its colour. Then it turns white.' },
  { topic: 'sea', q: 'Which animal might think a plastic bag is food?', a: [{ art: 'schildpad', label: 'Turtle' }, { art: 'koe', label: 'Cow' }, { art: 'kip', label: 'Chicken' }], explain: 'In the sea, a plastic bag looks like a jellyfish. So: no rubbish in the sea!' },
  { topic: 'nature', q: 'What does a squirrel like to eat?', a: [{ art: 'g-acorn', label: 'Acorn' }, { art: 'kaas', label: 'Cheese' }, { art: 'brood', label: 'Bread' }], explain: 'Squirrels eat nuts and acorns. They hide them for the winter.' },
  { topic: 'nature', q: 'What do plants need to grow?', a: [{ art: 'water', label: 'Water' }, { art: 'tv', label: 'TV' }, { art: 'car', label: 'Car' }], explain: 'Plants need water, light and good soil.' },
  { topic: 'nature', q: 'Where does a frog like to live?', a: [{ art: 'water', label: 'Clean water' }, { art: 'factory', label: 'By the factory' }, { art: 'bus', label: 'On the bus' }], explain: 'Frogs need clean water to lay their eggs.' },
  { topic: 'sea', q: 'Which animal lives on the ice near the North Pole?', a: [{ art: 'walrus', label: 'Walrus' }, { art: 'koe', label: 'Cow' }, { art: 'g-frog', label: 'Frog' }], explain: 'Walruses rest on the ice. They really need the ice.' },
  // ---- food and water ----
  { topic: 'food', q: 'What is best for the Earth?', a: [{ art: 'veg', label: 'Veggies from nearby' }, { art: 'plane', label: 'Food by plane' }, { art: 'bin-rest', label: 'Throwing food away' }], explain: 'Veggies from nearby don’t have to travel far.' },
  { topic: 'food', q: 'You have bread left over. What do you do?', a: [{ art: 'boterham', label: 'Eat it tomorrow' }, { art: 'bin-rest', label: 'Throw it away' }, { art: 'bin-paper', label: 'Paper bin' }], explain: 'Keep food and eat it later. It’s a shame to throw it away!' },
  { topic: 'food', q: 'You are brushing your teeth. What do you do with the tap?', a: [{ art: 'tap', label: 'Turn it off' }, { art: 'water', label: 'Let it run' }, { art: 'sponge', label: 'Use a sponge' }], explain: 'Tap off while you brush. That saves lots of water.' },
  { topic: 'food', q: 'What do you make from milk?', a: [{ art: 'kaas', label: 'Cheese' }, { art: 'brood', label: 'Bread' }, { art: 'honing', label: 'Honey' }], explain: 'You make cheese from milk. Bread is made from grain.' },
  { topic: 'food', q: 'What is bread made from?', a: [{ art: 'g-wheat', label: 'Grain' }, { art: 'melk', label: 'Milk' }, { art: 'tomaat', label: 'Tomato' }], explain: 'Grain is made into flour, and flour is baked into bread.' },
  // ---- weather and climate ----
  { topic: 'weather', q: 'What is the dirty air over a city called?', a: [{ art: 'wx-smog', label: 'Smog' }, { art: 'wx-snow', label: 'Snow' }, { art: 'g-rainbow', label: 'Rainbow' }], explain: 'Smog comes from car fumes and factories.' },
  { topic: 'weather', q: 'What tells you how warm it is?', a: [{ art: 'thermometer', label: 'Thermometer' }, { art: 'radio', label: 'Radio' }, { art: 'lamp', label: 'Lamp' }], explain: 'A thermometer measures the temperature.' },
  { topic: 'weather', q: 'What happens to the ice when the Earth gets warmer?', a: [{ art: 'water', label: 'It melts' }, { art: 'ice', label: 'It grows' }, { art: 'wx-snow', label: 'It snows' }], explain: 'When it gets warmer, the ice melts. Then the sea rises.' },
  { topic: 'weather', q: 'When do you see a rainbow?', a: [{ art: 'g-rainbow', label: 'Sun and rain' }, { art: 'wx-fog', label: 'In fog' }, { art: 'wx-snow', label: 'In snow' }], explain: 'You see a rainbow when the sun shines while it rains.' },
  // ---- more travel and energy (for the city island) ----
  { topic: 'travel', q: 'What does a red traffic light mean?', a: [{ art: 'stoplicht', label: 'Stop' }, { art: 'bike', label: 'Keep riding' }, { art: 'car', label: 'Go faster' }], explain: 'Red means stop. That keeps the street safe.' },
  { topic: 'travel', q: 'What keeps you safe on your bike?', a: [{ art: 'rider', label: 'A helmet' }, { art: 'tv', label: 'A TV' }, { art: 'balloon', label: 'A balloon' }], explain: 'A helmet keeps your head safe if you fall.' },
  { topic: 'travel', q: 'How does the farmer get to the field?', a: [{ art: 'tractor', label: 'Tractor' }, { art: 'plane', label: 'Plane' }, { art: 'boat', label: 'Boat' }], explain: 'The farmer uses the tractor to plough and harvest the field.' },
  { topic: 'travel', q: 'Which boat is pushed by the wind?', a: [{ art: 'boat', label: 'Sailing boat' }, { art: 'car', label: 'Car' }, { art: 'bus', label: 'Bus' }], explain: 'A sailing boat needs no engine. The wind blows into the sail.' },
  { topic: 'travel', q: 'What is fastest without petrol?', a: [{ art: 'train', label: 'Electric train' }, { art: 'walk', label: 'Walking' }, { art: 'scooter', label: 'Kick scooter' }], explain: 'A train runs on power and goes very fast. Walking and scooting are clean too, but slower.' },
  { topic: 'energy', q: 'What keeps you warm at home?', a: [{ art: 'deken', label: 'A thick blanket' }, { art: 'koelkast', label: 'Fridge door open' }, { art: 'wx-wind', label: 'Window open' }], explain: 'Under a thick blanket you need less heating.' },
  { topic: 'energy', q: 'What uses no power?', a: [{ art: 'notebook', label: 'Reading a book' }, { art: 'tv', label: 'Watching TV' }, { art: 'console', label: 'Video games' }], explain: 'Reading a book or drawing uses no power at all.' },
  { topic: 'energy', q: 'Which machine makes power with dirty smoke?', a: [{ art: 'generator', label: 'Diesel generator' }, { art: 'paneel', label: 'Solar panel' }, { art: 'wind', label: 'Wind turbine' }], explain: 'A diesel generator burns fuel. Sun and wind make power with no smoke.' },
  // ---- sea, ice and the farm ----
  { topic: 'sea', q: 'What does not belong in the sea?', a: [{ art: 'bottle', label: 'Plastic bottle' }, { art: 'vis', label: 'Fish' }, { art: 'zeester', label: 'Starfish' }], explain: 'Plastic does not belong in the sea. Fish and starfish do!' },
  { topic: 'sea', q: 'Who lives in the coral?', a: [{ art: 'clownvis', label: 'Clownfish' }, { art: 'koe', label: 'Cow' }, { art: 'kip', label: 'Chicken' }], explain: 'The clownfish lives in the coral. It is safe there.' },
  { topic: 'sea', q: 'Where does the polar bear live?', a: [{ art: 'ijsberg', label: 'On the ice' }, { art: 'palm', label: 'Under a palm tree' }, { art: 'school', label: 'In the city' }], explain: 'The polar bear lives on the ice near the North Pole.' },
  { topic: 'sea', q: 'Which animal has to come up for air?', a: [{ art: 'dolfijn', label: 'Dolphin' }, { art: 'vis', label: 'Fish' }, { art: 'krab', label: 'Crab' }], explain: 'A dolphin is not a fish. It comes up to take a breath.' },
  { topic: 'sea', q: 'What helps keep the sea clean?', a: [{ art: 'net', label: 'Fishing out rubbish' }, { art: 'balloon', label: 'Letting balloons go' }, { art: 'rietje', label: 'Using straws' }], explain: 'Taking rubbish out of the sea helps the animals. Balloons and straws only make more rubbish.' },
  { topic: 'sea', q: 'What does a scientist measure on the ice?', a: [{ art: 'thermometer', label: 'How warm it is' }, { art: 'radio', label: 'Music' }, { art: 'tv', label: 'TV shows' }], explain: 'Scientists measure how warm it is. That shows how fast the ice is melting.' },
  { topic: 'farm', q: 'Which animal gives us wool?', a: [{ art: 'schaap', label: 'Sheep' }, { art: 'kip', label: 'Chicken' }, { art: 'varken', label: 'Pig' }], explain: 'The wool of a sheep makes warm sweaters.' },
  { topic: 'farm', q: 'Who lays eggs?', a: [{ art: 'kip', label: 'Chicken' }, { art: 'koe', label: 'Cow' }, { art: 'varken', label: 'Pig' }], explain: 'A hen lays an egg almost every day.' },
  { topic: 'farm', q: 'What does a little plant need to grow?', a: [{ art: 'watering-can', label: 'Water' }, { art: 'tv', label: 'TV' }, { art: 'car', label: 'Car' }], explain: 'Water, sun and good soil: then a little plant grows well.' },
  { topic: 'farm', q: 'What does the farmer make from grain?', a: [{ art: 'meel', label: 'Flour' }, { art: 'melk', label: 'Milk' }, { art: 'honing', label: 'Honey' }], explain: 'Grain is ground into flour. You bake bread with it.' },
  { topic: 'farm', q: 'What do you put out for the bees?', a: [{ art: 'bijenhotel', label: 'Bee hotel' }, { art: 'bin-rest', label: 'Rubbish bin' }, { art: 'tractor', label: 'Tractor' }], explain: 'Wild bees can live safely in a bee hotel.' },
];

/** True or not true: a statement, whether it is true, and why. Used next to the statements in `quiz.items`. */
export const tf: { text: string; topic: Topic; truth: boolean; explain: string }[] = [
  { topic: 'energy', text: 'A wind turbine spins even when there is no wind.', truth: false, explain: 'With no wind, the blades don’t turn. That is why we also have solar panels.' },
  { topic: 'energy', text: 'Solar panels only work in summer.', truth: false, explain: 'They make power in winter too. A bit less, because the days are shorter.' },
  { topic: 'travel', text: 'Biking is good for you and for the air.', truth: true, explain: 'You get to move, and there are no exhaust fumes.' },
  { topic: 'travel', text: 'A plane is the cleanest way to travel.', truth: false, explain: 'A plane uses a lot of fuel. The train is much cleaner.' },
  { topic: 'waste', text: 'You can recycle a plastic bottle.', truth: true, explain: 'Old bottles are made into new bottles, or even sweaters.' },
  { topic: 'waste', text: 'A banana peel goes with the plastic.', truth: false, explain: 'A banana peel goes in the food waste bin. It turns into compost.' },
  { topic: 'sea', text: 'Plastic in the sea is dangerous for animals.', truth: true, explain: 'Turtles and birds sometimes think plastic is food.' },
  { topic: 'sea', text: 'Coral loves very warm sea water.', truth: false, explain: 'When the sea gets too warm, coral turns white and gets sick.' },
  { topic: 'farm', text: 'Bees are important for our food.', truth: true, explain: 'Bees help flowers and fruit trees. No bees means fewer apples!' },
  { topic: 'energy', text: 'A TV on standby uses no power.', truth: false, explain: 'On standby it still uses a little. All the way off is better.' },
  { topic: 'energy', text: 'Shorter showers save water and energy.', truth: true, explain: 'The water has to be heated. So a shorter shower saves twice.' },
  { topic: 'sea', text: 'A polar bear is fine without ice.', truth: false, explain: 'The polar bear hunts seals from the ice. Without ice, it goes hungry.' },
  { topic: 'waste', text: 'You can pass old clothes on to someone else.', truth: true, explain: 'That way clothes last much longer. That is good for the Earth.' },
  { topic: 'nature', text: 'Planting a tree helps fight climate change.', truth: true, explain: 'A tree takes CO₂ out of the air while it grows.' },
  { topic: 'waste', text: 'The more stuff you buy, the better for the Earth.', truth: false, explain: 'Making new things uses energy and materials. Less is often better.' },
  { topic: 'sea', text: 'The sea is getting warmer because of climate change.', truth: true, explain: 'The sea soaks up lots of heat. Fish and coral can feel it.' },
  { topic: 'animals', text: 'A hedgehog likes a very tidy garden with no bushes.', truth: false, explain: 'A hedgehog loves leaves, bushes and messy corners.' },
  { topic: 'travel', text: 'An electric car has no exhaust pipe.', truth: true, explain: 'It runs on power. No exhaust fumes come out.' },
  { topic: 'food', text: 'Leftover bread should be thrown away right away.', truth: false, explain: 'You can still eat it tomorrow, or make French toast with it.' },
  { topic: 'energy', text: 'Turning off the light when you leave saves power.', truth: true, explain: 'A lamp that nobody uses wastes power.' },
  { topic: 'weather', text: 'A thermometer measures how hard the wind blows.', truth: false, explain: 'A thermometer measures how warm it is. You measure wind with a wind meter.' },
  { topic: 'weather', text: 'Smog is dirty air.', truth: true, explain: 'Smog comes from car fumes and factories. It is bad for your lungs.' },
  { topic: 'nature', text: 'The Earth can never run out of water.', truth: false, explain: 'Clean drinking water is precious. It is smart not to waste it.' },
  { topic: 'waste', text: 'An apple core in the food waste bin turns into new soil.', truth: true, explain: 'Fruit and vegetable scraps are made into compost for plants.' },
  { topic: 'farm', text: 'Cows give off a greenhouse gas.', truth: true, explain: 'Cows burp out a gas called methane. It warms up the Earth.' },
  { topic: 'waste', text: 'Sometimes you can fix a broken toy yourself.', truth: true, explain: 'With a bit of glue or tape, it often works again!' },
  { topic: 'energy', text: 'The sun will run out soon.', truth: false, explain: 'The sun will shine for billions of years. So solar power won’t run out.' },
  { topic: 'waste', text: 'Letting a balloon fly away is good for nature.', truth: false, explain: 'A balloon comes down somewhere as litter. Animals can choke on it.' },
  { topic: 'food', text: 'Veggies from your own garden don’t have to travel.', truth: true, explain: 'No truck or plane needed. Super clean!' },
  { topic: 'nature', text: 'A dripping tap wastes water.', truth: true, explain: 'Drip by drip, lots of water is lost.' },
  // ---- more about the sea, the ice, the farm and the weather ----
  { topic: 'sea', text: 'An iceberg is made of fresh water.', truth: true, explain: 'An iceberg breaks off a glacier on land. That ice is made from snow, not from sea water.' },
  { topic: 'sea', text: 'A dolphin is a fish.', truth: false, explain: 'A dolphin is a mammal. It has to come up to breathe.' },
  { topic: 'sea', text: 'Coral is an animal.', truth: true, explain: 'Coral is made of lots of tiny animals living together.' },
  { topic: 'sea', text: 'When the ice at the North Pole melts, walruses have less space to rest.', truth: true, explain: 'Walruses rest on the ice. Without ice, they have to go to the beach.' },
  { topic: 'sea', text: 'A starfish usually has five arms.', truth: true, explain: 'Most starfish have five arms. If one breaks off, it grows back!' },
  { topic: 'sea', text: 'Litter on the beach always stays on the beach.', truth: false, explain: 'The waves carry it into the sea. That is why we pick it up.' },
  { topic: 'sea', text: 'Penguins live at the South Pole.', truth: true, explain: 'Penguins live at the South Pole. Polar bears live near the North Pole.' },
  { topic: 'weather', text: 'Climate change brings more hot summers.', truth: true, explain: 'As the Earth warms up, hot days come more often and get hotter.' },
  { topic: 'weather', text: 'Clouds are made of cotton wool.', truth: false, explain: 'Clouds are made of tiny drops of water or tiny bits of ice.' },
  { topic: 'weather', text: 'Snow is frozen water.', truth: true, explain: 'When it is cold enough, the drops in a cloud freeze into snowflakes.' },
  { topic: 'farm', text: 'Bees help the farmer.', truth: true, explain: 'Bees carry pollen from flower to flower. That helps apples, pears and strawberries grow.' },
  { topic: 'farm', text: 'A chicken lays eggs.', truth: true, explain: 'A hen lays an egg almost every day.' },
  { topic: 'farm', text: 'Cheese grows on a tree.', truth: false, explain: 'Cheese is made from milk, and milk comes from the cow.' },
  { topic: 'farm', text: 'Plants don’t need water.', truth: false, explain: 'Without water, plants dry out. That is why the farmer waters them.' },
  { topic: 'food', text: 'Strawberries grow outside in winter.', truth: false, explain: 'Strawberries grow outside in summer. In winter they come from far away or from a heated greenhouse.' },
  { topic: 'travel', text: 'More people fit in a bus than in a car.', truth: true, explain: 'About fifty people fit in one bus. That means lots fewer cars.' },
  { topic: 'energy', text: 'A solar panel also makes power when it is cloudy.', truth: true, explain: 'Yes, just less. Some light still gets through the clouds.' },
];

/**
 * "What goes where?": sort the cards into two groups. Every visit picks one set (one not played
 * before) and some of its cards. `group` is 0 or 1; `why` is what Bo says after the choice.
 */
export const groups: {
  name: string;
  topic: Topic;
  /** The two groups: what they are called and their picture. */
  sides: [{ label: string; art: string }, { label: string; art: string }];
  cards: { text: string; art: string; group: 0 | 1; why: string }[];
}[] = [
  {
    name: 'Power at home',
    topic: 'energy',
    sides: [{ label: 'Uses power', art: 'lamp' }, { label: 'No power needed', art: 'sun' }],
    cards: [
      { text: 'Watching TV', art: 'tv', group: 0, why: 'A TV runs on power. Turn it off when nobody is watching.' },
      { text: 'Reading a book', art: 'notebook', group: 1, why: 'A book needs no power. Just a little light.' },
      { text: 'Playing on the game console', art: 'console', group: 0, why: 'A game console uses quite a lot of power.' },
      { text: 'Making a drawing', art: 'drawing', group: 1, why: 'Drawing uses no power at all!' },
      { text: 'The fridge keeps food cold', art: 'koelkast', group: 0, why: 'The fridge is always on. Close the door quickly.' },
      { text: 'Biking to school', art: 'bike', group: 1, why: 'You bike with your own legs. No power needed!' },
      { text: 'Charging your phone', art: 'charger', group: 0, why: 'Charging uses power. Unplug the charger when the phone is full.' },
      { text: 'Putting on a sweater', art: 'sweater', group: 1, why: 'A sweater keeps you warm without power or gas.' },
      { text: 'Music on the radio', art: 'radio', group: 0, why: 'A radio runs on power or on batteries.' },
      { text: 'Going for a walk', art: 'walk', group: 1, why: 'Walking uses no power, and it is healthy.' },
      { text: 'Working on the laptop', art: 'laptop', group: 0, why: 'A laptop runs on power from its battery.' },
      { text: 'Writing a letter with a pen', art: 'pen', group: 1, why: 'A pen needs no power.' },
    ],
  },
  {
    name: 'On the road',
    topic: 'travel',
    sides: [{ label: 'Clean air', art: 'g-rainbow' }, { label: 'Dirty air', art: 'smoke' }],
    cards: [
      { text: 'Biking', art: 'bike', group: 0, why: 'A bike has no exhaust pipe. Totally clean!' },
      { text: 'A big car', art: 'suv', group: 1, why: 'A big car uses lots of petrol and makes the air dirty.' },
      { text: 'Walking', art: 'walk', group: 0, why: 'Walking is the cleanest of all.' },
      { text: 'Flying', art: 'plane', group: 1, why: 'A plane puts out lots and lots of CO₂.' },
      { text: 'The train', art: 'train', group: 0, why: 'The train runs on power and takes lots of people at once.' },
      { text: 'A petrol car', art: 'car', group: 1, why: 'Gases come out of the exhaust that warm up the Earth.' },
      { text: 'An electric car with power from the sun', art: 'ecar', group: 0, why: 'With sun power it drives without dirty air.' },
      { text: 'A petrol scooter', art: 'scooter', group: 1, why: 'A petrol scooter makes dirty air and lots of noise.' },
      { text: 'Taking the bus to school', art: 'bus', group: 0, why: 'Lots of children fit in one bus. That means far fewer cars.' },
    ],
  },
  {
    name: 'Smart or not so smart?',
    topic: 'energy',
    sides: [{ label: 'Smart for the climate', art: 'leaf' }, { label: 'Could be better', art: 'thermometer' }],
    cards: [
      { text: 'Putting on a sweater instead of turning up the heating', art: 'sweater', group: 0, why: 'Then the heating doesn’t have to work so hard.' },
      { text: 'Letting the tap run while you brush your teeth', art: 'tap', group: 1, why: 'Then clean water just runs away for nothing.' },
      { text: 'Turning off the light when you leave', art: 'lamp', group: 0, why: 'A lamp in an empty room wastes power.' },
      { text: 'Taking the car to the bakery around the corner', art: 'car', group: 1, why: 'A short trip is easy to walk or bike.' },
      { text: 'Fixing a broken toy', art: 'hamer', group: 0, why: 'Fixing things is better than buying new ones.' },
      { text: 'A new plastic bag every time', art: 'bag', group: 1, why: 'Bring a bag from home. You can use it lots of times.' },
      { text: 'Eating veggies from nearby', art: 'veg', group: 0, why: 'They don’t have to come from far away.' },
      { text: 'Leaving the charger plugged in', art: 'charger', group: 1, why: 'Even with no phone, it uses a little power.' },
      { text: 'Taking shorter showers', art: 'water', group: 0, why: 'Hot water uses lots of energy. A short shower saves a lot.' },
      { text: 'Heating on with the window open', art: 'kachel', group: 1, why: 'Then the warmth flies straight outside.' },
    ],
  },
  {
    name: 'Rubbish',
    topic: 'waste',
    sides: [{ label: 'Can be used again', art: 'recycle' }, { label: 'Other waste', art: 'bin-rest' }],
    cards: [
      { text: 'An empty bottle', art: 'bottle', group: 0, why: 'Plastic bottles are made into new things.' },
      { text: 'An old newspaper', art: 'newspaper', group: 0, why: 'Old paper is made into new paper.' },
      { text: 'A broken mug', art: 'mug', group: 1, why: 'A broken mug goes in the bin for other waste.' },
      { text: 'An empty can', art: 'can', group: 0, why: 'A can can be melted down into something new.' },
      { text: 'A used toothbrush', art: 'toothbrush', group: 1, why: 'A toothbrush goes in the bin for other waste.' },
      { text: 'A cardboard box', art: 'box', group: 0, why: 'Cardboard goes with the paper.' },
      { text: 'A popped balloon', art: 'balloon', group: 1, why: 'A balloon goes in the bin for other waste.' },
      { text: 'A banana peel', art: 'banana', group: 0, why: 'In the food waste bin, a peel turns into new soil.' },
    ],
  },
];

/**
 * "In order": put the steps in the right order. Every visit picks a few sets; `steps` are
 * in the right order here (the game shuffles them). `done` is what Bo says when it is right.
 */
export const orders: { name: string; topic: Topic; steps: { art: string; text: string }[]; done: string }[] = [
  {
    name: 'Power from the sun',
    topic: 'energy',
    steps: [
      { art: 'sun', text: 'The sun shines' },
      { art: 'paneel', text: 'The solar panel catches the light' },
      { art: 'house', text: 'The power goes to the house' },
      { art: 'lamp', text: 'The lamp turns on' },
    ],
    done: 'That is how you make power from sunlight. It never runs out!',
  },
  {
    name: 'Power from the wind',
    topic: 'energy',
    steps: [
      { art: 'wind', text: 'The wind blows' },
      { art: 'part-blades', text: 'The blades start to spin' },
      { art: 'part-motor', text: 'The dynamo makes power' },
      { art: 'laptop', text: 'The laptop charges' },
    ],
    done: 'A wind turbine makes clean power from wind.',
  },
  {
    name: 'From bottle to bottle',
    topic: 'waste',
    steps: [
      { art: 'juice', text: 'You finish your drink' },
      { art: 'bin-pmd', text: 'The bottle goes in the plastic bin' },
      { art: 'recycle', text: 'At the factory it is melted' },
      { art: 'bottle', text: 'Out comes a new bottle' },
    ],
    done: 'That is how old plastic becomes something new.',
  },
  {
    name: 'From seed to apple pie',
    topic: 'food',
    steps: [
      { art: 'seeds', text: 'A seed goes into the ground' },
      { art: 'g-sprout', text: 'A little plant pops up' },
      { art: 'tree', text: 'It grows into an apple tree' },
      { art: 'g-apple', text: 'Apples grow on it' },
      { art: 'appeltaart', text: 'They become an apple pie' },
    ],
    done: 'An apple tree also takes CO₂ out of the air. Yummy and good!',
  },
  {
    name: 'From grain to sandwich',
    topic: 'food',
    steps: [
      { art: 'g-wheat', text: 'The grain grows in the field' },
      { art: 'meel', text: 'The mill grinds it into flour' },
      { art: 'brood', text: 'The baker bakes bread' },
      { art: 'boterham', text: 'You eat a sandwich' },
    ],
    done: 'Bread made from grain grown nearby doesn’t have to travel far.',
  },
  {
    name: 'A raindrop’s journey',
    topic: 'weather',
    steps: [
      { art: 'sun', text: 'The sun warms up the water' },
      { art: 'wx-cloudy', text: 'Clouds grow' },
      { art: 'wx-rain', text: 'It starts to rain' },
      { art: 'water', text: 'The water flows back to the sea' },
    ],
    done: 'Water goes round and round: from sea to cloud and back again.',
  },
  {
    name: 'From peel to soil',
    topic: 'waste',
    steps: [
      { art: 'banana', text: 'You eat a banana' },
      { art: 'bin-gft', text: 'The peel goes in the food waste bin' },
      { art: 'leaves', text: 'It turns into compost' },
      { art: 'g-tomato', text: 'New plants grow in it' },
    ],
    done: 'Fruit and vegetable scraps are made into new soil.',
  },
];
