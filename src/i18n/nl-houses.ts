// The games inside the houses on Kanjereiland (see src/world/House.tsx): the word search themes,
// the picture quiz and the true-or-not-true statements. There is a lot of it on purpose: a child can
// come back many times and keep getting words and questions it has not seen yet.
// Short sentences: a child of six should be able to read them.

import type { Topic } from '../world/rooms';

/**
 * `pic: false`: the picture alone does not tell which word it is (shoes for LOPEN). Fine next to the
 * written word (word search, Kriskras), but not in games where the picture is the only clue.
 */
type Word = { word: string; art: string; fact: string; pic?: false };

/**
 * Word search themes. Every visit picks one theme and a few of its words.
 * A word is letters only (no spaces), at most 9 letters (the biggest grid). `art` is its picture.
 */
export const themes: { name: string; topic: Topic; words: Word[] }[] = [
  {
    name: 'Natuur',
    topic: 'nature',
    words: [
      { word: 'BOOM', art: 'tree', fact: 'Een boom haalt CO₂ uit de lucht. Daarom zijn bomen zo fijn.' },
      { word: 'BOS', art: 'g-pine', fact: 'In een bos wonen heel veel dieren.', pic: false },
      { word: 'BLAD', art: 'leaf', fact: 'In de herfst vallen de blaadjes. Ze worden weer nieuwe aarde.' },
      { word: 'PLANT', art: 'g-sprout', fact: 'Planten maken zuurstof. Die ademen wij in.' },
      { word: 'BLOEM', art: 'g-tulip', fact: 'Bloemen geven eten aan bijen en vlinders.' },
      { word: 'ZAAD', art: 'seeds', fact: 'Uit een klein zaadje kan een grote plant groeien.', pic: false },
      { word: 'EIKEL', art: 'g-acorn', fact: 'Uit een eikel groeit een eikenboom. Eekhoorns eten ze graag.' },
      { word: 'APPEL', art: 'g-apple', fact: 'Een appel uit de buurt hoeft niet ver te reizen.' },
      { word: 'PEER', art: 'g-pear', fact: 'Peren groeien aan een perenboom.' },
      { word: 'KLAVER', art: 'g-clover', fact: 'Bijen vinden klaver heerlijk.' },
    ],
  },
  {
    name: 'Dieren',
    topic: 'animals',
    words: [
      { word: 'KIKKER', art: 'g-frog', fact: 'Een kikker woont graag in schoon water.' },
      { word: 'BIJ', art: 'bee', fact: 'Bijen helpen bloemen en fruit te groeien.' },
      { word: 'EEND', art: 'g-duck', fact: 'Eenden zwemmen in sloten en vijvers.' },
      { word: 'EGEL', art: 'g-hedgehog', fact: 'Een egel houdt van een rommelig hoekje in de tuin.' },
      { word: 'KONIJN', art: 'g-rabbit', fact: 'Konijnen wonen in holen onder de grond.' },
      { word: 'VLINDER', art: 'g-butterfly', fact: 'Een vlinder was eerst een rups.' },
      { word: 'MUS', art: 'mus', fact: 'De mus is een vogel die graag dicht bij mensen woont.' },
      { word: 'UIL', art: 'sneeuwuil', fact: 'Een uil jaagt vooral in het donker.' },
      { word: 'VOS', art: 'poolvos', fact: 'De poolvos krijgt in de winter een witte vacht.' },
      { word: 'EEKHOORN', art: 'g-squirrel', fact: 'Een eekhoorn verstopt nootjes voor de winter.' },
      { word: 'VOGEL', art: 'g-bird', fact: 'Vogels maken een nest in bomen en struiken.' },
      { word: 'IJSBEER', art: 'polarbear', fact: 'De ijsbeer heeft het ijs nodig om op te jagen.' },
    ],
  },
  {
    name: 'Het weer',
    topic: 'weather',
    words: [
      { word: 'ZON', art: 'sun', fact: 'De zon geeft licht en warmte. Zonnepanelen maken er stroom van.' },
      { word: 'WIND', art: 'wind', fact: 'Wind laat windmolens draaien. Zo maak je schone stroom.' },
      { word: 'REGEN', art: 'wx-rain', fact: 'Door klimaatverandering regent het soms heel hard.' },
      { word: 'SNEEUW', art: 'wx-snow', fact: 'Sneeuw is bevroren water dat uit de wolken valt.' },
      { word: 'MIST', art: 'wx-fog', fact: 'Mist is een wolk die heel laag hangt.' },
      { word: 'STORM', art: 'wx-storm', fact: 'Bij storm waait het heel hard. Blijf dan lekker binnen.' },
      { word: 'WOLK', art: 'wx-cloudy', fact: 'Een wolk is gemaakt van heel kleine waterdruppeltjes.' },
      { word: 'HITTE', art: 'wx-heat', fact: 'Als de aarde opwarmt, komen er meer hete dagen.' },
      { word: 'IJS', art: 'ice', fact: 'Op de polen smelt het ijs doordat de aarde warmer wordt.' },
      { word: 'REGENBOOG', art: 'g-rainbow', fact: 'Een regenboog zie je als de zon schijnt terwijl het regent.' },
      { word: 'SMOG', art: 'wx-smog', fact: 'Smog is vieze lucht van uitlaatgassen en fabrieken.' },
      { word: 'WARMTE', art: 'thermometer', fact: 'Met een thermometer meet je hoe warm het is.', pic: false },
    ],
  },
  {
    name: 'Energie',
    topic: 'energy',
    words: [
      { word: 'LAMP', art: 'lamp', fact: 'Doe de lamp uit als je de kamer uit gaat.' },
      { word: 'WINDMOLEN', art: 'wind', fact: 'Een windmolen maakt stroom van wind, zonder rook.', pic: false },
      { word: 'PANEEL', art: 'paneel', fact: 'Een zonnepaneel maakt stroom van zonlicht.' },
      { word: 'LADER', art: 'charger', fact: 'Haal de lader uit het stopcontact als je telefoon vol is.' },
      { word: 'KACHEL', art: 'kachel', fact: 'Een graadje lager op de kachel scheelt veel energie.' },
      { word: 'RADIO', art: 'radio', fact: 'Zet de radio uit als niemand luistert.' },
      { word: 'LAPTOP', art: 'laptop', fact: 'Klap je laptop dicht als je klaar bent.' },
      { word: 'KOELKAST', art: 'koelkast', fact: 'Doe de koelkast snel weer dicht. Dan blijft de kou erin.' },
      { word: 'STROOM', art: 'lamp', fact: 'Schone stroom komt van de zon, de wind en het water.', pic: false },
      { word: 'DYNAMO', art: 'part-motor', fact: 'Een dynamo maakt stroom als hij ronddraait.', pic: false },
      { word: 'TRUI', art: 'sweater', fact: 'Koud? Eerst een trui aan, dan pas de verwarming hoger.' },
    ],
  },
  {
    name: 'Op reis',
    topic: 'travel',
    words: [
      { word: 'FIETS', art: 'bike', fact: 'Op de fiets ga je ergens heen zonder uitlaatgassen.' },
      { word: 'TREIN', art: 'train', fact: 'In de trein reizen veel mensen samen. Dat is zuinig.' },
      { word: 'BUS', art: 'bus', fact: 'In één bus passen heel veel mensen. Dat scheelt veel auto’s.' },
      { word: 'AUTO', art: 'car', fact: 'Een auto op benzine stoot CO₂ uit.' },
      { word: 'BOOT', art: 'boat', fact: 'Een zeilboot vaart op de wind.' },
      { word: 'SCOOTER', art: 'scooter', fact: 'Een scooter op benzine maakt vieze lucht en herrie. Een fiets niet!' },
      { word: 'LOPEN', art: 'walk', fact: 'Lopen is de schoonste manier van reizen.', pic: false },
      { word: 'VLIEGTUIG', art: 'plane', fact: 'Een vliegtuig gebruikt heel veel brandstof.' },
      { word: 'TRACTOR', art: 'tractor', fact: 'Met een tractor werkt de boer op het land.' },
      { word: 'STOPLICHT', art: 'stoplicht', fact: 'Rood is stoppen, groen is lopen.' },
      { word: 'HELM', art: 'rider', fact: 'Met een helm op fiets je veilig.', pic: false },
    ],
  },
  {
    name: 'Afval en spullen',
    topic: 'waste',
    words: [
      { word: 'AFVAL', art: 'bin-pmd', fact: 'Afval hoort in de goede bak. Dan kan het opnieuw gebruikt worden.', pic: false },
      { word: 'FLES', art: 'bottle', fact: 'Van oude plastic flessen maak je nieuwe dingen.' },
      { word: 'BLIK', art: 'can', fact: 'Een leeg blikje hoort bij het plastic en de pakjes.' },
      { word: 'KRANT', art: 'newspaper', fact: 'Van oude kranten wordt nieuw papier gemaakt.' },
      { word: 'DOOS', art: 'box', fact: 'Een kartonnen doos gaat bij het oud papier.' },
      { word: 'TAS', art: 'bag', fact: 'Neem je eigen tas mee naar de winkel.' },
      { word: 'RIETJE', art: 'rietje', fact: 'Een plastic rietje kan in zee terechtkomen. Drink liever zonder.' },
      { word: 'BALLON', art: 'balloon', fact: 'Een ballon die wegvliegt, wordt zwerfafval.' },
      { word: 'BEKER', art: 'mug', fact: 'Een beker kun je steeds opnieuw gebruiken.' },
      { word: 'SPONS', art: 'sponge', fact: 'Met een spons maak je dingen schoon.' },
      { word: 'SCHAAR', art: 'schaar', fact: 'Van oude spullen knip je iets nieuws.' },
      { word: 'HAMER', art: 'hamer', fact: 'Repareren is beter dan iets nieuws kopen.' },
    ],
  },
  {
    name: 'Zee en ijs',
    topic: 'sea',
    words: [
      { word: 'ZEE', art: 'wave', fact: 'Als het ijs smelt, komt de zee hoger te staan.', pic: false },
      { word: 'GOLF', art: 'wave', fact: 'De wind maakt golven op de zee.' },
      { word: 'KORAAL', art: 'koraal', fact: 'Koraal wordt wit als het zeewater te warm wordt.' },
      { word: 'ZEESTER', art: 'zeester', fact: 'Een zeester heeft meestal vijf armen.' },
      { word: 'KRAB', art: 'krab', fact: 'Een krab loopt opzij.' },
      { word: 'VIS', art: 'vis', fact: 'Vissen hebben schoon water nodig.' },
      { word: 'IJSBERG', art: 'ijsberg', fact: 'Het grootste deel van een ijsberg zit onder water.' },
      { word: 'DOLFIJN', art: 'dolfijn', fact: 'Een dolfijn is geen vis. Hij moet boven water ademen.' },
      { word: 'ZEEHOND', art: 'zeehond', fact: 'Zeehonden liggen graag op het strand te rusten.' },
      { word: 'WALRUS', art: 'walrus', fact: 'Een walrus heeft lange slagtanden.' },
      { word: 'SCHILDPAD', art: 'schildpad', fact: 'Een zeeschildpad denkt soms dat een plastic zak een kwal is.' },
      { word: 'PELIKAAN', art: 'pelikaan', fact: 'Een pelikaan vangt vis met zijn grote snavel.' },
    ],
  },
  {
    name: 'Eten',
    topic: 'food',
    words: [
      { word: 'BROOD', art: 'brood', fact: 'Brood wordt gemaakt van graan.' },
      { word: 'KAAS', art: 'kaas', fact: 'Kaas wordt gemaakt van melk.' },
      { word: 'MELK', art: 'melk', fact: 'Melk komt van de koe.' },
      { word: 'SLA', art: 'sla', fact: 'Sla uit je eigen tuin is supervers.' },
      { word: 'TOMAAT', art: 'tomaat', fact: 'Een tomaat groeit goed in de zon.' },
      { word: 'WORTEL', art: 'carrot', fact: 'Een wortel groeit onder de grond.' },
      { word: 'HONING', art: 'honing', fact: 'Bijen maken honing van bloemen.' },
      { word: 'MAIS', art: 'g-corn', fact: 'Mais groeit hoog op het land van de boer.' },
      { word: 'POMPOEN', art: 'g-pumpkin', fact: 'Een pompoen is lekker in soep.' },
      { word: 'AARDBEI', art: 'g-strawberry', fact: 'Aardbeien uit de buurt zijn het lekkerst in de zomer.' },
      { word: 'GROENTE', art: 'veg', fact: 'Groente eten is goed voor jou én voor de aarde.' },
      { word: 'EI', art: 'ei', fact: 'Een kip legt bijna elke dag een ei.' },
    ],
  },
  {
    name: 'De boerderij',
    topic: 'farm',
    words: [
      { word: 'KOE', art: 'koe', fact: 'Koeien laten boeren die het klimaat opwarmen.' },
      { word: 'KIP', art: 'kip', fact: 'Een kip scharrelt graag buiten rond.' },
      { word: 'SCHAAP', art: 'schaap', fact: 'Van de wol van een schaap maak je een warme trui.' },
      { word: 'VARKEN', art: 'varken', fact: 'Varkens rollen in de modder om af te koelen.' },
      { word: 'SCHUUR', art: 'schuur', fact: 'In de schuur staan de spullen van de boer.' },
      { word: 'GRAAN', art: 'g-wheat', fact: 'Van graan maak je meel, en van meel maak je brood.' },
      { word: 'MEEL', art: 'meel', fact: 'Meel is fijngemalen graan.' },
      { word: 'POMP', art: 'pomp', fact: 'Pomp je fietsband goed op. Dan fiets je veel makkelijker.' },
      { word: 'GIETER', art: 'watering-can', fact: 'Geef planten water in de ochtend, dan verdampt er minder.' },
      { word: 'SCHEP', art: 'shovel', fact: 'Met een schep graaf je een gat voor een boom.' },
      { word: 'KRAT', art: 'crate', fact: 'In een krat gaan de groenten naar de markt.', pic: false },
      { word: 'WATER', art: 'water', fact: 'Doe de kraan dicht als je je tanden poetst. Zo spaar je water.' },
    ],
  },
];

/** The picture quiz: three answers, the first is the right one (they are shuffled on the screen). */
export const quiz: { q: string; topic: Topic; a: { art: string; label: string }[]; explain: string }[] = [
  // ---- energy ----
  { topic: 'energy', q: 'Wat maakt schone stroom?', a: [{ art: 'wind', label: 'Windmolen' }, { art: 'factory', label: 'Fabriek' }, { art: 'car', label: 'Auto' }], explain: 'Een windmolen maakt stroom van wind, zonder rook.' },
  { topic: 'energy', q: 'Wat maakt stroom van zonlicht?', a: [{ art: 'paneel', label: 'Zonnepaneel' }, { art: 'radio', label: 'Radio' }, { art: 'lamp', label: 'Lamp' }], explain: 'Een zonnepaneel vangt zonlicht en maakt er stroom van.' },
  { topic: 'energy', q: 'Het is koud in huis. Wat doe je eerst?', a: [{ art: 'sweater', label: 'Trui aan' }, { art: 'kachel', label: 'Kachel hoger' }, { art: 'tv', label: 'Tv aan' }], explain: 'Een warme trui aan: dan hoeft de verwarming minder hard te werken.' },
  { topic: 'energy', q: 'Je telefoon is vol. Wat doe je met de lader?', a: [{ art: 'charger', label: 'Eruit halen' }, { art: 'lamp', label: 'Laten zitten' }, { art: 'tv', label: 'Tv aanzetten' }], explain: 'Een lader in het stopcontact gebruikt nog steeds een beetje stroom.' },
  { topic: 'energy', q: 'Je gaat de kamer uit. Wat doe je?', a: [{ art: 'lamp', label: 'Licht uit' }, { art: 'radio', label: 'Radio aan' }, { art: 'kachel', label: 'Kachel hoger' }], explain: 'Licht uit als er niemand is: dat spaart stroom.' },
  { topic: 'energy', q: 'Wat gebruikt stroom, ook als je hem niet ziet?', a: [{ art: 'koelkast', label: 'Koelkast' }, { art: 'sweater', label: 'Trui' }, { art: 'notebook', label: 'Schrift' }], explain: 'Een koelkast staat dag en nacht aan. Doe de deur dus snel weer dicht.' },
  { topic: 'energy', q: 'Klaar met spelen. Wat doe je met de spelcomputer?', a: [{ art: 'console', label: 'Helemaal uit' }, { art: 'tv', label: 'Op stand-by' }, { art: 'lamp', label: 'Laten aanstaan' }], explain: 'Ook op stand-by gebruikt hij stroom. Helemaal uit is beter.' },
  { topic: 'energy', q: 'Welke hoort er niet bij? Ze maken allemaal schone stroom, behalve…', a: [{ art: 'factory', label: 'Rokende fabriek' }, { art: 'wind', label: 'Windmolen' }, { art: 'paneel', label: 'Zonnepaneel' }], explain: 'Een fabriek met rook maakt de lucht vies. Wind en zon zijn schoon.' },
  { topic: 'energy', q: 'Wat draait er in een windmolen rond?', a: [{ art: 'part-blades', label: 'Wieken' }, { art: 'part-mast', label: 'Paal' }, { art: 'lamp', label: 'Lamp' }], explain: 'De wind duwt tegen de wieken. Zo gaan ze draaien.' },
  // ---- travel ----
  { topic: 'travel', q: 'Hoe ga je naar school als het dichtbij is?', a: [{ art: 'bike', label: 'Fiets' }, { art: 'car', label: 'Auto' }, { art: 'helicopter', label: 'Helikopter' }], explain: 'Fietsen of lopen is goed voor jou en voor de lucht.' },
  { topic: 'travel', q: 'Welke reis is het beste voor de aarde?', a: [{ art: 'train', label: 'Trein' }, { art: 'plane', label: 'Vliegtuig' }, { art: 'car', label: 'Auto' }], explain: 'In de trein reizen veel mensen samen. Dat kost veel minder brandstof.' },
  { topic: 'travel', q: 'Wat gebruikt de meeste brandstof?', a: [{ art: 'plane', label: 'Vliegtuig' }, { art: 'bike', label: 'Fiets' }, { art: 'scooter', label: 'Step' }], explain: 'Een vliegtuig gebruikt heel veel brandstof. Een fiets helemaal niks.' },
  { topic: 'travel', q: 'Je gaat met de hele klas op reis. Wat is slim?', a: [{ art: 'bus', label: 'Samen in de bus' }, { art: 'car', label: 'Allemaal een auto' }, { art: 'helicopter', label: 'Helikopter' }], explain: 'In één bus passen heel veel kinderen. Dat scheelt veel auto’s.' },
  { topic: 'travel', q: 'Welke auto stoot geen uitlaatgassen uit?', a: [{ art: 'ecar', label: 'Elektrische auto' }, { art: 'suv', label: 'Grote benzineauto' }, { art: 'car', label: 'Benzineauto' }], explain: 'Een elektrische auto rijdt op stroom en heeft geen uitlaat.' },
  { topic: 'travel', q: 'Hoe kom je naar de bakker om de hoek?', a: [{ art: 'walk', label: 'Lopen' }, { art: 'car', label: 'Auto' }, { art: 'bus', label: 'Bus' }], explain: 'Om de hoek kun je makkelijk lopen. Gezond en schoon!' },
  { topic: 'travel', q: 'Welke hoort er niet bij? Ze rijden allemaal zonder benzine, behalve…', a: [{ art: 'suv', label: 'Grote auto' }, { art: 'bike', label: 'Fiets' }, { art: 'scooter', label: 'Step' }], explain: 'Een grote auto rijdt op benzine. Fiets en step gaan op spierkracht.' },
  // ---- waste ----
  { topic: 'waste', q: 'Waar gooi je een bananenschil in?', a: [{ art: 'bin-gft', label: 'Groene bak' }, { art: 'bin-pmd', label: 'Plasticbak' }, { art: 'bin-paper', label: 'Papierbak' }], explain: 'Groente- en fruitafval gaat in de groene bak. Daar wordt nieuwe aarde van gemaakt.' },
  { topic: 'waste', q: 'Waar hoort een plastic fles in?', a: [{ art: 'bin-pmd', label: 'Plasticbak' }, { art: 'bin-gft', label: 'Groene bak' }, { art: 'bin-paper', label: 'Papierbak' }], explain: 'Van oude plastic flessen kun je weer nieuwe dingen maken.' },
  { topic: 'waste', q: 'Wat hoort in de papierbak?', a: [{ art: 'newspaper', label: 'Krant' }, { art: 'bottle', label: 'Fles' }, { art: 'apple', label: 'Klokhuis' }], explain: 'Van oud papier wordt nieuw papier gemaakt.' },
  { topic: 'waste', q: 'Wat hoort in de groene bak?', a: [{ art: 'apple', label: 'Klokhuis' }, { art: 'can', label: 'Blikje' }, { art: 'box', label: 'Doos' }], explain: 'Een klokhuis wordt compost: nieuwe aarde voor planten.' },
  { topic: 'waste', q: 'Waar hoort een leeg blikje in?', a: [{ art: 'bin-pmd', label: 'Plasticbak' }, { art: 'bin-gft', label: 'Groene bak' }, { art: 'bin-paper', label: 'Papierbak' }], explain: 'Blikjes, plastic en drinkpakjes gaan samen in één bak.' },
  { topic: 'waste', q: 'Waar hoort een kartonnen doos in?', a: [{ art: 'bin-paper', label: 'Papierbak' }, { art: 'bin-pmd', label: 'Plasticbak' }, { art: 'bin-gft', label: 'Groene bak' }], explain: 'Karton is papier. Maak de doos plat, dan past er meer in.' },
  { topic: 'waste', q: 'Waar hoort een kapotte mok in?', a: [{ art: 'bin-rest', label: 'Restafval' }, { art: 'bin-paper', label: 'Papierbak' }, { art: 'bin-gft', label: 'Groene bak' }], explain: 'Een kapotte mok kun je niet recyclen. Die gaat bij het restafval.' },
  { topic: 'waste', q: 'Je fiets is kapot. Wat is het beste?', a: [{ art: 'wrench', label: 'Repareren' }, { art: 'bin-rest', label: 'Weggooien' }, { art: 'car', label: 'Auto pakken' }], explain: 'Repareren is vaak beter dan iets nieuws kopen.' },
  { topic: 'waste', q: 'Wat neem je mee naar de winkel?', a: [{ art: 'bag', label: 'Eigen tas' }, { art: 'balloon', label: 'Ballon' }, { art: 'tv', label: 'Tv' }], explain: 'Met je eigen tas heb je geen nieuwe plastic zak nodig.' },
  { topic: 'waste', q: 'Wat kun je het vaakst opnieuw gebruiken?', a: [{ art: 'mug', label: 'Beker' }, { art: 'rietje', label: 'Plastic rietje' }, { art: 'balloon', label: 'Ballon' }], explain: 'Een beker gaat jaren mee. Een plastic rietje gebruik je maar één keer.' },
  { topic: 'waste', q: 'Je trui past niet meer. Wat doe je?', a: [{ art: 'gift', label: 'Weggeven' }, { art: 'bin-rest', label: 'Weggooien' }, { art: 'kachel', label: 'In de kachel' }], explain: 'Een ander kind is er blij mee. Zo gaat de trui nog lang mee.' },
  // ---- nature and animals ----
  { topic: 'nature', q: 'Wat haalt CO₂ uit de lucht?', a: [{ art: 'tree', label: 'Boom' }, { art: 'car', label: 'Auto' }, { art: 'tv', label: 'Tv' }], explain: 'Bomen gebruiken CO₂ om te groeien.' },
  { topic: 'sea', q: 'Welk dier heeft last van smeltend ijs?', a: [{ art: 'polarbear', label: 'IJsbeer' }, { art: 'g-rabbit', label: 'Konijn' }, { art: 'g-duck', label: 'Eend' }], explain: 'De ijsbeer jaagt vanaf het ijs. Smelt het ijs, dan heeft hij het moeilijk.' },
  { topic: 'nature', q: 'Waar wonen bijen graag?', a: [{ art: 'bijenhotel', label: 'Bijenhotel' }, { art: 'factory', label: 'Fabriek' }, { art: 'car', label: 'Auto' }], explain: 'Een bijenhotel en veel bloemen: daar zijn bijen blij mee.' },
  { topic: 'nature', q: 'Wie maakt er honing?', a: [{ art: 'bee', label: 'Bij' }, { art: 'g-ladybug', label: 'Lieveheersbeestje' }, { art: 'g-butterfly', label: 'Vlinder' }], explain: 'Bijen maken honing van het sap uit bloemen.' },
  { topic: 'sea', q: 'Wat wordt wit als de zee te warm wordt?', a: [{ art: 'koraal', label: 'Koraal' }, { art: 'vis', label: 'Vis' }, { art: 'krab', label: 'Krab' }], explain: 'In te warm water verliest koraal zijn kleur. Dan wordt het wit.' },
  { topic: 'sea', q: 'Welk dier kan een plastic zak voor eten aanzien?', a: [{ art: 'schildpad', label: 'Schildpad' }, { art: 'koe', label: 'Koe' }, { art: 'kip', label: 'Kip' }], explain: 'In zee lijkt een plastic zak op een kwal. Daarom: geen afval in zee!' },
  { topic: 'nature', q: 'Wat eet een eekhoorn graag?', a: [{ art: 'g-acorn', label: 'Eikel' }, { art: 'kaas', label: 'Kaas' }, { art: 'brood', label: 'Brood' }], explain: 'Eekhoorns eten nootjes en eikels. Ze verstoppen ze voor de winter.' },
  { topic: 'nature', q: 'Wat hebben planten nodig om te groeien?', a: [{ art: 'water', label: 'Water' }, { art: 'tv', label: 'Tv' }, { art: 'car', label: 'Auto' }], explain: 'Planten hebben water, licht en goede aarde nodig.' },
  { topic: 'nature', q: 'Waar woont een kikker graag?', a: [{ art: 'water', label: 'Schoon water' }, { art: 'factory', label: 'Bij de fabriek' }, { art: 'bus', label: 'In de bus' }], explain: 'Kikkers hebben schoon water nodig om eitjes te leggen.' },
  { topic: 'sea', q: 'Welk dier woont op het ijs bij de Noordpool?', a: [{ art: 'walrus', label: 'Walrus' }, { art: 'koe', label: 'Koe' }, { art: 'g-frog', label: 'Kikker' }], explain: 'Walrussen rusten op het ijs. Ze hebben het ijs hard nodig.' },
  // ---- food and water ----
  { topic: 'food', q: 'Wat is het beste voor de aarde?', a: [{ art: 'veg', label: 'Groente uit de buurt' }, { art: 'plane', label: 'Eten met het vliegtuig' }, { art: 'bin-rest', label: 'Eten weggooien' }], explain: 'Groente uit de buurt hoeft niet ver te reizen.' },
  { topic: 'food', q: 'Je hebt brood over. Wat doe je?', a: [{ art: 'boterham', label: 'Morgen opeten' }, { art: 'bin-rest', label: 'Weggooien' }, { art: 'bin-paper', label: 'Papierbak' }], explain: 'Eten bewaren en later opeten: zonde om weg te gooien!' },
  { topic: 'food', q: 'Je poetst je tanden. Wat doe je met de kraan?', a: [{ art: 'tap', label: 'Dicht' }, { art: 'water', label: 'Laten lopen' }, { art: 'sponge', label: 'Met een spons' }], explain: 'Kraan dicht tijdens het poetsen. Zo spaar je veel water.' },
  { topic: 'food', q: 'Wat maak je van melk?', a: [{ art: 'kaas', label: 'Kaas' }, { art: 'brood', label: 'Brood' }, { art: 'honing', label: 'Honing' }], explain: 'Van melk maak je kaas. Brood maak je van graan.' },
  { topic: 'food', q: 'Waar wordt brood van gemaakt?', a: [{ art: 'g-wheat', label: 'Graan' }, { art: 'melk', label: 'Melk' }, { art: 'tomaat', label: 'Tomaat' }], explain: 'Van graan maak je meel, en van meel bak je brood.' },
  // ---- weather and climate ----
  { topic: 'weather', q: 'Wat is vieze lucht boven de stad?', a: [{ art: 'wx-smog', label: 'Smog' }, { art: 'wx-snow', label: 'Sneeuw' }, { art: 'g-rainbow', label: 'Regenboog' }], explain: 'Smog komt van uitlaatgassen en fabrieken.' },
  { topic: 'weather', q: 'Wat meet hoe warm het is?', a: [{ art: 'thermometer', label: 'Thermometer' }, { art: 'radio', label: 'Radio' }, { art: 'lamp', label: 'Lamp' }], explain: 'Met een thermometer meet je de temperatuur.' },
  { topic: 'weather', q: 'Wat gebeurt er met het ijs als de aarde warmer wordt?', a: [{ art: 'water', label: 'Het smelt' }, { art: 'ice', label: 'Het groeit' }, { art: 'wx-snow', label: 'Het sneeuwt' }], explain: 'Als het warmer wordt, smelt het ijs. Dan stijgt de zee.' },
  { topic: 'weather', q: 'Wanneer zie je een regenboog?', a: [{ art: 'g-rainbow', label: 'Zon en regen' }, { art: 'wx-fog', label: 'Bij mist' }, { art: 'wx-snow', label: 'Bij sneeuw' }], explain: 'Een regenboog zie je als de zon schijnt terwijl het regent.' },
  // ---- more travel and energy (for Stadseiland) ----
  { topic: 'travel', q: 'Wat betekent een rood stoplicht?', a: [{ art: 'stoplicht', label: 'Stoppen' }, { art: 'bike', label: 'Doorfietsen' }, { art: 'car', label: 'Gas geven' }], explain: 'Rood is stoppen. Zo blijft het veilig op straat.' },
  { topic: 'travel', q: 'Waarmee ga je veilig fietsen?', a: [{ art: 'rider', label: 'Met een helm' }, { art: 'tv', label: 'Met een tv' }, { art: 'balloon', label: 'Met een ballon' }], explain: 'Een helm beschermt je hoofd als je valt.' },
  { topic: 'travel', q: 'Hoe gaat de boer naar het land?', a: [{ art: 'tractor', label: 'Tractor' }, { art: 'plane', label: 'Vliegtuig' }, { art: 'boat', label: 'Boot' }], explain: 'Met de tractor ploegt en oogst de boer op het land.' },
  { topic: 'travel', q: 'Welke boot vaart op de wind?', a: [{ art: 'boat', label: 'Zeilboot' }, { art: 'car', label: 'Auto' }, { art: 'bus', label: 'Bus' }], explain: 'Een zeilboot heeft geen motor nodig. De wind blaast in het zeil.' },
  { topic: 'travel', q: 'Wat gaat het snelst zonder benzine?', a: [{ art: 'train', label: 'Elektrische trein' }, { art: 'walk', label: 'Lopen' }, { art: 'scooter', label: 'Step' }], explain: 'Een trein rijdt op stroom en gaat heel snel. Lopen en steppen zijn ook schoon, maar langzamer.' },
  { topic: 'energy', q: 'Wat houdt het warm in huis?', a: [{ art: 'deken', label: 'Een dikke deken' }, { art: 'koelkast', label: 'De koelkast open' }, { art: 'wx-wind', label: 'Het raam open' }], explain: 'Onder een dikke deken heb je de verwarming minder nodig.' },
  { topic: 'energy', q: 'Wat gebruikt geen stroom?', a: [{ art: 'notebook', label: 'Een boek lezen' }, { art: 'tv', label: 'Tv kijken' }, { art: 'console', label: 'Gamen' }], explain: 'Een boek lezen of tekenen kost helemaal geen stroom.' },
  { topic: 'energy', q: 'Welke machine maakt stroom met vieze rook?', a: [{ art: 'generator', label: 'Dieselgenerator' }, { art: 'paneel', label: 'Zonnepaneel' }, { art: 'wind', label: 'Windmolen' }], explain: 'Een dieselgenerator verbrandt brandstof. Zon en wind maken stroom zonder rook.' },
  // ---- sea, ice and the farm ----
  { topic: 'sea', q: 'Wat hoort niet in de zee?', a: [{ art: 'bottle', label: 'Plastic fles' }, { art: 'vis', label: 'Vis' }, { art: 'zeester', label: 'Zeester' }], explain: 'Plastic hoort niet in zee. Vissen en zeesterren wel!' },
  { topic: 'sea', q: 'Wie woont er in het koraal?', a: [{ art: 'clownvis', label: 'Clownvis' }, { art: 'koe', label: 'Koe' }, { art: 'kip', label: 'Kip' }], explain: 'De clownvis woont tussen het koraal. Daar is hij veilig.' },
  { topic: 'sea', q: 'Waar woont de ijsbeer?', a: [{ art: 'ijsberg', label: 'Op het ijs' }, { art: 'palm', label: 'Onder een palm' }, { art: 'school', label: 'In de stad' }], explain: 'De ijsbeer woont op het ijs bij de Noordpool.' },
  { topic: 'sea', q: 'Welk dier moet boven water ademhalen?', a: [{ art: 'dolfijn', label: 'Dolfijn' }, { art: 'vis', label: 'Vis' }, { art: 'krab', label: 'Krab' }], explain: 'Een dolfijn is geen vis. Hij komt boven om lucht te happen.' },
  { topic: 'sea', q: 'Wat helpt de zee schoon te houden?', a: [{ art: 'net', label: 'Afval opvissen' }, { art: 'balloon', label: 'Ballonnen oplaten' }, { art: 'rietje', label: 'Rietjes gebruiken' }], explain: 'Afval uit zee halen helpt de dieren. Ballonnen en rietjes worden juist afval.' },
  { topic: 'sea', q: 'Wat meet een onderzoeker op het ijs?', a: [{ art: 'thermometer', label: 'Hoe warm het is' }, { art: 'radio', label: 'Muziek' }, { art: 'tv', label: 'Tv-programma’s' }], explain: 'Onderzoekers meten hoe warm het is. Zo zien ze hoe snel het ijs smelt.' },
  { topic: 'farm', q: 'Van welk dier komt wol?', a: [{ art: 'schaap', label: 'Schaap' }, { art: 'kip', label: 'Kip' }, { art: 'varken', label: 'Varken' }], explain: 'Van de wol van een schaap maak je warme truien.' },
  { topic: 'farm', q: 'Wie legt er eieren?', a: [{ art: 'kip', label: 'Kip' }, { art: 'koe', label: 'Koe' }, { art: 'varken', label: 'Varken' }], explain: 'Een kip legt bijna elke dag een ei.' },
  { topic: 'farm', q: 'Wat heeft een plantje nodig om te groeien?', a: [{ art: 'watering-can', label: 'Water' }, { art: 'tv', label: 'Tv' }, { art: 'car', label: 'Auto' }], explain: 'Water, zon en goede aarde: dan groeit een plantje goed.' },
  { topic: 'farm', q: 'Wat maakt de boer van graan?', a: [{ art: 'meel', label: 'Meel' }, { art: 'melk', label: 'Melk' }, { art: 'honing', label: 'Honing' }], explain: 'Graan wordt fijngemalen tot meel. Daar bak je brood van.' },
  { topic: 'farm', q: 'Wat zet je neer voor de bijen?', a: [{ art: 'bijenhotel', label: 'Bijenhotel' }, { art: 'bin-rest', label: 'Afvalbak' }, { art: 'tractor', label: 'Tractor' }], explain: 'In een bijenhotel kunnen wilde bijen veilig wonen.' },
];

/** True or not true: a statement, whether it is true, and why. Used next to the statements in `quiz.items`. */
export const tf: { text: string; topic: Topic; truth: boolean; explain: string }[] = [
  { topic: 'energy', text: 'Een windmolen draait ook als het niet waait.', truth: false, explain: 'Zonder wind draaien de wieken niet. Daarom hebben we ook zonnepanelen.' },
  { topic: 'energy', text: 'Zonnepanelen werken alleen in de zomer.', truth: false, explain: 'Ook in de winter maken ze stroom. Wel minder, want de zon schijnt dan korter.' },
  { topic: 'travel', text: 'Fietsen is goed voor jou én voor de lucht.', truth: true, explain: 'Je beweegt lekker en er komen geen uitlaatgassen bij.' },
  { topic: 'travel', text: 'Een vliegtuig is de schoonste manier om te reizen.', truth: false, explain: 'Een vliegtuig gebruikt heel veel brandstof. De trein is veel schoner.' },
  { topic: 'waste', text: 'Een plastic fles kun je recyclen.', truth: true, explain: 'Van oude flessen maken ze nieuwe flessen, of zelfs truien.' },
  { topic: 'waste', text: 'Een bananenschil hoort bij het plastic.', truth: false, explain: 'Een bananenschil hoort in de groene bak. Daar wordt compost van gemaakt.' },
  { topic: 'sea', text: 'Plastic in zee is gevaarlijk voor dieren.', truth: true, explain: 'Schildpadden en vogels denken soms dat plastic eten is.' },
  { topic: 'sea', text: 'Koraal houdt van heel warm zeewater.', truth: false, explain: 'Als het zeewater te warm wordt, wordt koraal wit en ziek.' },
  { topic: 'farm', text: 'Bijen zijn belangrijk voor ons eten.', truth: true, explain: 'Bijen helpen bloemen en fruitbomen. Zonder bijen minder appels!' },
  { topic: 'energy', text: 'Een tv op stand-by gebruikt geen stroom.', truth: false, explain: 'Op stand-by gebruikt hij nog steeds een beetje. Helemaal uit is beter.' },
  { topic: 'energy', text: 'Korter douchen spaart water en energie.', truth: true, explain: 'Het warme water moet verwarmd worden. Korter douchen scheelt dus twee keer.' },
  { topic: 'sea', text: 'Een ijsbeer kan prima zonder ijs.', truth: false, explain: 'De ijsbeer jaagt vanaf het ijs op zeehonden. Zonder ijs heeft hij honger.' },
  { topic: 'waste', text: 'Oude kleren kun je doorgeven aan iemand anders.', truth: true, explain: 'Zo gaan kleren veel langer mee. Dat is goed voor de aarde.' },
  { topic: 'nature', text: 'Een boom planten helpt tegen klimaatverandering.', truth: true, explain: 'Een boom haalt CO₂ uit de lucht terwijl hij groeit.' },
  { topic: 'waste', text: 'Hoe meer spullen je koopt, hoe beter voor de aarde.', truth: false, explain: 'Nieuwe spullen maken kost energie en grondstoffen. Minder is vaak beter.' },
  { topic: 'sea', text: 'De zee wordt warmer door klimaatverandering.', truth: true, explain: 'De zee neemt veel warmte op. Dat merken vissen en koraal.' },
  { topic: 'animals', text: 'Een egel woont graag in een heel nette tuin zonder struiken.', truth: false, explain: 'Een egel houdt van bladeren, struiken en rommelige hoekjes.' },
  { topic: 'travel', text: 'Een elektrische auto heeft geen uitlaat.', truth: true, explain: 'Hij rijdt op stroom. Er komen geen uitlaatgassen uit.' },
  { topic: 'food', text: 'Brood dat over is, moet je meteen weggooien.', truth: false, explain: 'Je kunt het morgen nog eten, of er wentelteefjes van maken.' },
  { topic: 'energy', text: 'Licht uit als je weggaat spaart stroom.', truth: true, explain: 'Een lamp die niemand gebruikt, verspilt stroom.' },
  { topic: 'weather', text: 'Een thermometer meet hoe hard het waait.', truth: false, explain: 'Een thermometer meet hoe warm het is. Wind meet je met een windmeter.' },
  { topic: 'weather', text: 'Smog is vieze lucht.', truth: true, explain: 'Smog komt van uitlaatgassen en fabrieken. Het is slecht voor je longen.' },
  { topic: 'nature', text: 'Water is op aarde nooit op.', truth: false, explain: 'Schoon drinkwater is kostbaar. Zuinig zijn is slim.' },
  { topic: 'waste', text: 'Een klokhuis wordt in de groene bak nieuwe aarde.', truth: true, explain: 'Van groente- en fruitafval maken ze compost voor planten.' },
  { topic: 'farm', text: 'Koeien stoten een broeikasgas uit.', truth: true, explain: 'Koeien laten boeren met methaan erin. Dat warmt de aarde op.' },
  { topic: 'waste', text: 'Een kapot speelgoedje kun je soms zelf repareren.', truth: true, explain: 'Met wat lijm of plakband doet het vaak weer mee!' },
  { topic: 'energy', text: 'De zon raakt binnenkort op.', truth: false, explain: 'De zon schijnt nog miljarden jaren. Zonne-energie raakt dus niet op.' },
  { topic: 'waste', text: 'Een ballon oplaten is goed voor de natuur.', truth: false, explain: 'Een ballon valt ergens neer als afval. Dieren kunnen erin stikken.' },
  { topic: 'food', text: 'Groente uit je eigen tuin hoeft niet te reizen.', truth: true, explain: 'Geen vrachtwagen of vliegtuig nodig. Superschoon!' },
  { topic: 'nature', text: 'Een kraan die drupt, verspilt water.', truth: true, explain: 'Druppel voor druppel gaat er een hoop water verloren.' },
  // ---- more about the sea, the ice, the farm and the weather ----
  { topic: 'sea', text: 'Een ijsberg is gemaakt van zoet water.', truth: true, explain: 'Een ijsberg komt van een gletsjer op het land. Dat ijs is van sneeuw gemaakt, niet van zeewater.' },
  { topic: 'sea', text: 'Een dolfijn is een vis.', truth: false, explain: 'Een dolfijn is een zoogdier. Hij moet boven water ademhalen.' },
  { topic: 'sea', text: 'Koraal is een dier.', truth: true, explain: 'Koraal bestaat uit heel veel piepkleine diertjes die samen wonen.' },
  { topic: 'sea', text: 'Als het ijs op de Noordpool smelt, hebben walrussen minder plek om te rusten.', truth: true, explain: 'Walrussen rusten op het ijs. Zonder ijs moeten ze naar het strand.' },
  { topic: 'sea', text: 'Een zeester heeft meestal vijf armen.', truth: true, explain: 'De meeste zeesterren hebben vijf armen. Als er een afbreekt, groeit hij weer aan!' },
  { topic: 'sea', text: 'Zwerfafval op het strand blijft altijd op het strand liggen.', truth: false, explain: 'De golven nemen het mee de zee in. Daarom ruim je het op.' },
  { topic: 'sea', text: 'Op de Zuidpool wonen pinguïns.', truth: true, explain: 'Pinguïns wonen op de Zuidpool. IJsberen wonen juist bij de Noordpool.' },
  { topic: 'weather', text: 'Door klimaatverandering komen er meer hete zomers.', truth: true, explain: 'Als de aarde opwarmt, worden hete dagen vaker en heter.' },
  { topic: 'weather', text: 'Wolken zijn van watten gemaakt.', truth: false, explain: 'Wolken zijn gemaakt van piepkleine waterdruppeltjes of ijskristalletjes.' },
  { topic: 'weather', text: 'Sneeuw is bevroren water.', truth: true, explain: 'Als het koud genoeg is, bevriezen de druppels in de wolk tot sneeuwvlokjes.' },
  { topic: 'farm', text: 'Bijen helpen de boer.', truth: true, explain: 'Bijen brengen stuifmeel van bloem naar bloem. Zo groeien er appels, peren en aardbeien.' },
  { topic: 'farm', text: 'Een kip legt eieren.', truth: true, explain: 'Een kip legt bijna elke dag een ei.' },
  { topic: 'farm', text: 'Kaas groeit aan een boom.', truth: false, explain: 'Kaas wordt gemaakt van melk, die komt van de koe.' },
  { topic: 'farm', text: 'Planten hebben geen water nodig.', truth: false, explain: 'Zonder water verdrogen planten. Daarom geeft de boer ze water.' },
  { topic: 'food', text: 'Aardbeien groeien in de winter buiten.', truth: false, explain: 'Aardbeien groeien buiten in de zomer. In de winter komen ze van ver of uit een verwarmde kas.' },
  { topic: 'travel', text: 'In een bus kunnen meer mensen dan in een auto.', truth: true, explain: 'In één bus passen wel vijftig mensen. Dat scheelt een hoop auto’s.' },
  { topic: 'energy', text: 'Een zonnepaneel maakt ook stroom als het bewolkt is.', truth: true, explain: 'Ja, alleen minder. Er komt nog steeds licht door de wolken.' },
];

/**
 * "Wat hoort waar?": sort the cards into two groups. Every visit picks one set (one not played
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
    name: 'Stroom thuis',
    topic: 'energy',
    sides: [{ label: 'Kost stroom', art: 'lamp' }, { label: 'Geen stroom nodig', art: 'sun' }],
    cards: [
      { text: 'Televisie kijken', art: 'tv', group: 0, why: 'Een tv werkt op stroom. Zet hem uit als niemand kijkt.' },
      { text: 'Een boek lezen', art: 'notebook', group: 1, why: 'Een boek heeft geen stroom nodig. Alleen een beetje licht.' },
      { text: 'Gamen op de spelcomputer', art: 'console', group: 0, why: 'Een spelcomputer gebruikt flink wat stroom.' },
      { text: 'Een tekening maken', art: 'drawing', group: 1, why: 'Tekenen kost helemaal geen stroom!' },
      { text: 'De koelkast koelt het eten', art: 'koelkast', group: 0, why: 'De koelkast staat altijd aan. Doe de deur snel weer dicht.' },
      { text: 'Op de fiets naar school', art: 'bike', group: 1, why: 'Fietsen doe je met je eigen benen. Geen stroom nodig!' },
      { text: 'Je telefoon opladen', art: 'charger', group: 0, why: 'Opladen kost stroom. Haal de oplader eruit als hij vol is.' },
      { text: 'Een trui aantrekken', art: 'sweater', group: 1, why: 'Een trui houdt je warm zonder stroom of gas.' },
      { text: 'Muziek op de radio', art: 'radio', group: 0, why: 'Een radio werkt op stroom of op batterijen.' },
      { text: 'Buiten wandelen', art: 'walk', group: 1, why: 'Wandelen kost geen stroom en het is gezond.' },
      { text: 'Werken op de laptop', art: 'laptop', group: 0, why: 'Een laptop werkt op stroom uit de batterij.' },
      { text: 'Een brief schrijven met een pen', art: 'pen', group: 1, why: 'Een pen heeft geen stroom nodig.' },
    ],
  },
  {
    name: 'Op weg',
    topic: 'travel',
    sides: [{ label: 'Schone lucht', art: 'g-rainbow' }, { label: 'Vieze lucht', art: 'smoke' }],
    cards: [
      { text: 'Fietsen', art: 'bike', group: 0, why: 'Een fiets heeft geen uitlaat. Helemaal schoon!' },
      { text: 'Een grote auto', art: 'suv', group: 1, why: 'Een grote auto gebruikt veel benzine en geeft vieze lucht.' },
      { text: 'Lopen', art: 'walk', group: 0, why: 'Lopen is het schoonst van allemaal.' },
      { text: 'Vliegen', art: 'plane', group: 1, why: 'Een vliegtuig stoot heel veel CO₂ uit.' },
      { text: 'De trein', art: 'train', group: 0, why: 'De trein rijdt op stroom en neemt veel mensen tegelijk mee.' },
      { text: 'Een benzineauto', art: 'car', group: 1, why: 'Uit de uitlaat komen gassen die de aarde opwarmen.' },
      { text: 'Een elektrische auto met stroom van de zon', art: 'ecar', group: 0, why: 'Met zonnestroom rijdt hij zonder vieze lucht.' },
      { text: 'Een scooter op benzine', art: 'scooter', group: 1, why: 'Een benzinescooter maakt vieze lucht en herrie.' },
      { text: 'Met de bus naar school', art: 'bus', group: 0, why: 'In één bus passen heel veel kinderen. Dat scheelt een hoop auto’s.' },
    ],
  },
  {
    name: 'Slim of niet zo slim?',
    topic: 'energy',
    sides: [{ label: 'Slim voor het klimaat', art: 'leaf' }, { label: 'Kan beter', art: 'thermometer' }],
    cards: [
      { text: 'Een trui aan in plaats van de verwarming hoger', art: 'sweater', group: 0, why: 'Zo hoeft de verwarming minder te stoken.' },
      { text: 'De kraan laten lopen bij het tandenpoetsen', art: 'tap', group: 1, why: 'Er stroomt dan voor niks schoon water weg.' },
      { text: 'Het licht uit doen als je weggaat', art: 'lamp', group: 0, why: 'Een lamp in een lege kamer verspilt stroom.' },
      { text: 'Met de auto naar de bakker om de hoek', art: 'car', group: 1, why: 'Een klein stukje kun je prima lopen of fietsen.' },
      { text: 'Een kapot speelgoedje repareren', art: 'hamer', group: 0, why: 'Repareren is beter dan iets nieuws kopen.' },
      { text: 'Elke keer een nieuw plastic tasje', art: 'bag', group: 1, why: 'Neem een tas van thuis mee. Die kun je vaak gebruiken.' },
      { text: 'Groente uit de buurt eten', art: 'veg', group: 0, why: 'Die hoeft niet van ver te komen.' },
      { text: 'De oplader in het stopcontact laten zitten', art: 'charger', group: 1, why: 'Ook zonder telefoon gebruikt hij een beetje stroom.' },
      { text: 'Korter douchen', art: 'water', group: 0, why: 'Warm water kost veel energie. Een korte douche scheelt veel.' },
      { text: 'De verwarming aan met het raam open', art: 'kachel', group: 1, why: 'De warmte vliegt dan zo naar buiten.' },
    ],
  },
  {
    name: 'Afval',
    topic: 'waste',
    sides: [{ label: 'Kan opnieuw gebruikt worden', art: 'recycle' }, { label: 'Restafval', art: 'bin-rest' }],
    cards: [
      { text: 'Een lege fles', art: 'bottle', group: 0, why: 'Van plastic flessen maken ze nieuwe spullen.' },
      { text: 'Een oude krant', art: 'newspaper', group: 0, why: 'Van oud papier maken ze nieuw papier.' },
      { text: 'Een kapotte mok', art: 'mug', group: 1, why: 'Een kapotte mok hoort bij het restafval.' },
      { text: 'Een leeg blikje', art: 'can', group: 0, why: 'Blik kan worden omgesmolten tot iets nieuws.' },
      { text: 'Een gebruikte tandenborstel', art: 'toothbrush', group: 1, why: 'Een tandenborstel is restafval.' },
      { text: 'Een kartonnen doos', art: 'box', group: 0, why: 'Karton gaat bij het oud papier.' },
      { text: 'Een kapotte ballon', art: 'balloon', group: 1, why: 'Een ballon hoort bij het restafval.' },
      { text: 'Een bananenschil', art: 'banana', group: 0, why: 'Van een schil wordt in de groene bak weer nieuwe aarde.' },
    ],
  },
];

/**
 * "Op volgorde": put the steps in the right order. Every visit picks a few sets; `steps` are
 * in the right order here (the game shuffles them). `done` is what Bo says when it is right.
 */
export const orders: { name: string; topic: Topic; steps: { art: string; text: string }[]; done: string }[] = [
  {
    name: 'Stroom van de zon',
    topic: 'energy',
    steps: [
      { art: 'sun', text: 'De zon schijnt' },
      { art: 'paneel', text: 'Het zonnepaneel vangt het licht' },
      { art: 'house', text: 'De stroom gaat naar huis' },
      { art: 'lamp', text: 'De lamp gaat aan' },
    ],
    done: 'Zo maak je stroom van zonlicht. Die raakt nooit op!',
  },
  {
    name: 'Stroom van de wind',
    topic: 'energy',
    steps: [
      { art: 'wind', text: 'Het waait' },
      { art: 'part-blades', text: 'De wieken gaan draaien' },
      { art: 'part-motor', text: 'De dynamo maakt stroom' },
      { art: 'laptop', text: 'De laptop laadt op' },
    ],
    done: 'Een windmolen maakt schone stroom van wind.',
  },
  {
    name: 'Van fles tot fles',
    topic: 'waste',
    steps: [
      { art: 'juice', text: 'Je drinkt je flesje leeg' },
      { art: 'bin-pmd', text: 'Het flesje gaat in de plasticbak' },
      { art: 'recycle', text: 'In de fabriek wordt het gesmolten' },
      { art: 'bottle', text: 'Er komt een nieuwe fles uit' },
    ],
    done: 'Zo wordt oud plastic weer iets nieuws.',
  },
  {
    name: 'Van zaadje tot appeltaart',
    topic: 'food',
    steps: [
      { art: 'seeds', text: 'Een pitje gaat de grond in' },
      { art: 'g-sprout', text: 'Er komt een plantje op' },
      { art: 'tree', text: 'Het wordt een appelboom' },
      { art: 'g-apple', text: 'Er groeien appels aan' },
      { art: 'appeltaart', text: 'Er komt een appeltaart van' },
    ],
    done: 'Een appelboom haalt ook nog CO₂ uit de lucht. Lekker en goed!',
  },
  {
    name: 'Van graan tot boterham',
    topic: 'food',
    steps: [
      { art: 'g-wheat', text: 'Het graan groeit op het land' },
      { art: 'meel', text: 'De molen maalt er meel van' },
      { art: 'brood', text: 'De bakker bakt brood' },
      { art: 'boterham', text: 'Jij eet een boterham' },
    ],
    done: 'Brood van graan uit de buurt hoeft niet ver te reizen.',
  },
  {
    name: 'De reis van een regendruppel',
    topic: 'weather',
    steps: [
      { art: 'sun', text: 'De zon warmt het water op' },
      { art: 'wx-cloudy', text: 'Er groeien wolken' },
      { art: 'wx-rain', text: 'Het gaat regenen' },
      { art: 'water', text: 'Het water stroomt terug naar de zee' },
    ],
    done: 'Water gaat steeds rond: van zee naar wolk en weer terug.',
  },
  {
    name: 'Van schil tot aarde',
    topic: 'waste',
    steps: [
      { art: 'banana', text: 'Je eet een banaan' },
      { art: 'bin-gft', text: 'De schil gaat in de groene bak' },
      { art: 'leaves', text: 'Het wordt compost' },
      { art: 'g-tomato', text: 'Er groeien nieuwe planten in' },
    ],
    done: 'Van groente- en fruitafval maken ze nieuwe aarde.',
  },
];
