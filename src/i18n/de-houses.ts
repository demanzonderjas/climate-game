// The games inside the houses on Kanjereiland (see src/world/House.tsx): the word search themes,
// the picture quiz and the true-or-not-true statements. There is a lot of it on purpose: a child can
// come back many times and keep getting words and questions it has not seen yet.
// Short sentences: a child of six should be able to read them.
// Words are plain A-Z (no umlauts or ß), so words with them are left out.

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
    name: 'Natur',
    topic: 'nature',
    words: [
      { word: 'BAUM', art: 'tree', fact: 'Ein Baum holt CO₂ aus der Luft. Darum sind Bäume so toll.' },
      { word: 'WALD', art: 'g-pine', fact: 'Im Wald leben ganz, ganz viele Tiere.', pic: false },
      { word: 'BLATT', art: 'leaf', fact: 'Im Herbst fallen die Blätter ab. Sie werden zu neuer Erde.' },
      { word: 'PFLANZE', art: 'g-sprout', fact: 'Pflanzen machen Sauerstoff. Den atmen wir ein.' },
      { word: 'BLUME', art: 'g-tulip', fact: 'Blumen geben Bienen und Schmetterlingen Futter.' },
      { word: 'SAMEN', art: 'seeds', fact: 'Aus einem winzigen Samen kann eine große Pflanze wachsen.', pic: false },
      { word: 'EICHEL', art: 'g-acorn', fact: 'Aus einer Eichel wächst eine Eiche. Eichhörnchen fressen sie gern.' },
      { word: 'APFEL', art: 'g-apple', fact: 'Ein Apfel aus der Nähe muss nicht weit reisen.' },
      { word: 'BIRNE', art: 'g-pear', fact: 'Birnen wachsen am Birnbaum.' },
      { word: 'KLEE', art: 'g-clover', fact: 'Bienen lieben Klee.' },
    ],
  },
  {
    name: 'Tiere',
    topic: 'animals',
    words: [
      { word: 'FROSCH', art: 'g-frog', fact: 'Ein Frosch lebt gern in sauberem Wasser.' },
      { word: 'BIENE', art: 'bee', fact: 'Bienen helfen Blumen und Früchten beim Wachsen.' },
      { word: 'ENTE', art: 'g-duck', fact: 'Enten schwimmen in Gräben und Teichen.' },
      { word: 'IGEL', art: 'g-hedgehog', fact: 'Ein Igel liebt eine unordentliche Ecke im Garten.' },
      { word: 'KANINCHEN', art: 'g-rabbit', fact: 'Kaninchen leben in Höhlen unter der Erde.' },
      { word: 'FALTER', art: 'g-butterfly', fact: 'Ein Falter, also ein Schmetterling, war erst eine Raupe.' },
      { word: 'SPATZ', art: 'mus', fact: 'Der Spatz ist ein Vogel, der gern in der Nähe von Menschen lebt.' },
      { word: 'EULE', art: 'sneeuwuil', fact: 'Eine Eule jagt meistens im Dunkeln.' },
      { word: 'FUCHS', art: 'poolvos', fact: 'Der Polarfuchs bekommt im Winter ein weißes Fell.' },
      { word: 'EICHHORN', art: 'g-squirrel', fact: 'Ein Eichhorn, also ein Eichhörnchen, versteckt Nüsse für den Winter.' },
      { word: 'VOGEL', art: 'g-bird', fact: 'Vögel bauen Nester in Bäumen und Büschen.' },
      { word: 'EISBAER', art: 'polarbear', fact: 'Der Eisbär braucht das Eis zum Jagen.' },
    ],
  },
  {
    name: 'Das Wetter',
    topic: 'weather',
    words: [
      { word: 'SONNE', art: 'sun', fact: 'Die Sonne gibt Licht und Wärme. Solarpanels machen daraus Strom.' },
      { word: 'WIND', art: 'wind', fact: 'Wind lässt Windräder drehen. Das macht saubere Energie.' },
      { word: 'REGEN', art: 'wx-rain', fact: 'Wegen des Klimawandels regnet es manchmal sehr stark.' },
      { word: 'SCHNEE', art: 'wx-snow', fact: 'Schnee ist gefrorenes Wasser, das aus den Wolken fällt.' },
      { word: 'NEBEL', art: 'wx-fog', fact: 'Nebel ist eine Wolke, die ganz tief hängt.' },
      { word: 'STURM', art: 'wx-storm', fact: 'Im Sturm weht der Wind sehr stark. Bleib schön drinnen!' },
      { word: 'WOLKE', art: 'wx-cloudy', fact: 'Eine Wolke besteht aus ganz winzigen Wassertropfen.' },
      { word: 'HITZE', art: 'wx-heat', fact: 'Wenn die Erde wärmer wird, gibt es mehr heiße Tage.' },
      { word: 'EIS', art: 'ice', fact: 'An den Polen schmilzt das Eis, weil die Erde wärmer wird.' },
      { word: 'BOGEN', art: 'g-rainbow', fact: 'Ein Regenbogen entsteht, wenn die Sonne durch den Regen scheint.' },
      { word: 'SMOG', art: 'wx-smog', fact: 'Smog ist schmutzige Luft von Autos und Fabriken.' },
      { word: 'WAERME', art: 'thermometer', fact: 'Wenn es warm ist, hast du Wärme. Die Sonne macht sie.', pic: false },
    ],
  },
  {
    name: 'Energie',
    topic: 'energy',
    words: [
      { word: 'LAMPE', art: 'lamp', fact: 'Mach die Lampe aus, wenn du den Raum verlässt.' },
      { word: 'WINDRAD', art: 'wind', fact: 'Ein Windrad macht Strom aus Wind, ganz ohne Rauch.', pic: false },
      { word: 'PANEL', art: 'paneel', fact: 'Ein Solarpanel macht Strom aus Sonnenlicht.' },
      { word: 'LADEKABEL', art: 'charger', fact: 'Zieh das Ladekabel raus, wenn dein Handy voll ist.' },
      { word: 'HEIZUNG', art: 'kachel', fact: 'Die Heizung ein bisschen runterzudrehen spart viel Energie.' },
      { word: 'RADIO', art: 'radio', fact: 'Schalte das Radio aus, wenn niemand zuhört.' },
      { word: 'LAPTOP', art: 'laptop', fact: 'Klapp deinen Laptop zu, wenn du fertig bist.' },
      { word: 'FROSTER', art: 'koelkast', fact: 'Ein Kühlschrank hält das Essen kalt. Mach die Tür schnell wieder zu.' },
      { word: 'STROM', art: 'lamp', fact: 'Saubere Energie kommt von Sonne, Wind und Wasser.', pic: false },
      { word: 'DYNAMO', art: 'part-motor', fact: 'Ein Dynamo macht Strom, wenn er sich dreht.', pic: false },
      { word: 'PULLI', art: 'sweater', fact: 'Dir ist kalt? Zieh erst einen Pulli an, bevor du die Heizung aufdrehst.' },
    ],
  },
  {
    name: 'Unterwegs',
    topic: 'travel',
    words: [
      { word: 'RAD', art: 'bike', fact: 'Mit dem Rad kommst du ohne Abgase überallhin.' },
      { word: 'ZUG', art: 'train', fact: 'Im Zug reisen viele Menschen zusammen. Das spart Sprit.' },
      { word: 'BUS', art: 'bus', fact: 'In einen Bus passen viele Leute. Das heißt viel weniger Autos.' },
      { word: 'AUTO', art: 'car', fact: 'Ein Auto mit Benzin stößt CO₂ aus.' },
      { word: 'BOOT', art: 'boat', fact: 'Ein Segelboot wird vom Wind angeschoben.' },
      { word: 'ROLLER', art: 'scooter', fact: 'Ein Roller mit Benzin macht schmutzige Luft und viel Lärm. Ein Tretroller nicht!' },
      { word: 'GEHEN', art: 'walk', fact: 'Zu Fuß gehen ist die sauberste Art zu reisen.', pic: false },
      { word: 'FLUGZEUG', art: 'plane', fact: 'Ein Flugzeug braucht viel Sprit.' },
      { word: 'TRAKTOR', art: 'tractor', fact: 'Der Bauer arbeitet mit einem Traktor auf den Feldern.' },
      { word: 'AMPEL', art: 'stoplicht', fact: 'Rot heißt Stopp, Grün heißt Gehen.' },
      { word: 'HELM', art: 'rider', fact: 'Mit Helm fährst du sicher Rad.', pic: false },
    ],
  },
  {
    name: 'Müll und Zeug',
    topic: 'waste',
    words: [
      { word: 'ABFALL', art: 'bin-pmd', fact: 'Abfall kommt in die richtige Tonne. Dann kann man ihn wiederverwenden.', pic: false },
      { word: 'FLASCHE', art: 'bottle', fact: 'Aus alten Plastikflaschen kann man neue Dinge machen.' },
      { word: 'DOSE', art: 'can', fact: 'Eine leere Dose kommt in die Tonne für Plastik und Dosen.' },
      { word: 'ZEITUNG', art: 'newspaper', fact: 'Aus alten Zeitungen wird neues Papier.' },
      { word: 'KARTON', art: 'box', fact: 'Ein Pappkarton kommt in die Papiertonne.' },
      { word: 'BEUTEL', art: 'bag', fact: 'Nimm deinen eigenen Beutel mit in den Laden.' },
      { word: 'STROHHALM', art: 'rietje', fact: 'Ein Plastikstrohhalm kann im Meer landen. Trink ohne!' },
      { word: 'BALLON', art: 'balloon', fact: 'Ein Ballon, der davonfliegt, wird zu Müll.' },
      { word: 'TASSE', art: 'mug', fact: 'Eine Tasse kann man immer wieder benutzen.' },
      { word: 'SCHWAMM', art: 'sponge', fact: 'Mit einem Schwamm macht man Sachen sauber.' },
      { word: 'SCHERE', art: 'schaar', fact: 'Schneide Altes auseinander und bastle etwas Neues.' },
      { word: 'HAMMER', art: 'hamer', fact: 'Reparieren ist besser, als Neues zu kaufen.' },
    ],
  },
  {
    name: 'Meer und Eis',
    topic: 'sea',
    words: [
      { word: 'MEER', art: 'wave', fact: 'Wenn das Eis schmilzt, steigt das Meer.', pic: false },
      { word: 'WELLE', art: 'wave', fact: 'Der Wind macht Wellen auf dem Meer.' },
      { word: 'KORALLE', art: 'koraal', fact: 'Korallen werden weiß, wenn das Meer zu warm wird.' },
      { word: 'SEESTERN', art: 'zeester', fact: 'Ein Seestern hat meistens fünf Arme.' },
      { word: 'KRABBE', art: 'krab', fact: 'Eine Krabbe läuft seitwärts.' },
      { word: 'FISCH', art: 'vis', fact: 'Fische brauchen sauberes Wasser.' },
      { word: 'EISBERG', art: 'ijsberg', fact: 'Der größte Teil eines Eisbergs ist unter Wasser versteckt.' },
      { word: 'DELFIN', art: 'dolfijn', fact: 'Ein Delfin ist kein Fisch. Er muss zum Atmen auftauchen.' },
      { word: 'ROBBE', art: 'zeehond', fact: 'Robben ruhen sich gern am Strand aus.' },
      { word: 'WALROSS', art: 'walrus', fact: 'Ein Walross hat lange Stoßzähne.' },
      { word: 'PANZER', art: 'schildpad', fact: 'Eine Schildkröte trägt ihren Panzer immer mit sich.' },
      { word: 'PELIKAN', art: 'pelikaan', fact: 'Ein Pelikan fängt Fische mit seinem großen Schnabel.' },
    ],
  },
  {
    name: 'Essen',
    topic: 'food',
    words: [
      { word: 'BROT', art: 'brood', fact: 'Brot wird aus Getreide gemacht.' },
      { word: 'KAESE', art: 'kaas', fact: 'Käse wird aus Milch gemacht.' },
      { word: 'MILCH', art: 'melk', fact: 'Milch kommt von der Kuh.' },
      { word: 'SALAT', art: 'sla', fact: 'Salat aus dem eigenen Garten ist superfrisch.' },
      { word: 'TOMATE', art: 'tomaat', fact: 'Eine Tomate wächst gut in der Sonne.' },
      { word: 'KAROTTE', art: 'carrot', fact: 'Eine Karotte wächst unter der Erde.' },
      { word: 'HONIG', art: 'honing', fact: 'Bienen machen Honig aus Blumen.' },
      { word: 'MAIS', art: 'g-corn', fact: 'Mais wächst hoch auf dem Feld des Bauern.' },
      { word: 'KUERBIS', art: 'g-pumpkin', fact: 'Kürbis ist lecker in der Suppe.' },
      { word: 'ERDBEERE', art: 'g-strawberry', fact: 'Erdbeeren aus der Nähe schmecken im Sommer am besten.' },
      { word: 'GEMUESE', art: 'veg', fact: 'Gemüse wächst auf dem Feld und im Garten.' },
      { word: 'EI', art: 'ei', fact: 'Ein Huhn legt fast jeden Tag ein Ei.' },
    ],
  },
  {
    name: 'Der Bauernhof',
    topic: 'farm',
    words: [
      { word: 'KUH', art: 'koe', fact: 'Eine Kuh frisst Gras und gibt Milch. Kühe rülpsen ein Gas, das die Erde aufheizt.' },
      { word: 'HUHN', art: 'kip', fact: 'Ein Huhn scharrt gern draußen herum.' },
      { word: 'SCHAF', art: 'schaap', fact: 'Aus der Wolle eines Schafs wird ein warmer Pullover.' },
      { word: 'SCHWEIN', art: 'varken', fact: 'Schweine suhlen sich im Schlamm, um sich abzukühlen.' },
      { word: 'SCHEUNE', art: 'schuur', fact: 'Der Bauer lagert allerlei Sachen in der Scheune.' },
      { word: 'STALL', art: 'stal', fact: 'Die Kühe schlafen im Stall, wenn es draußen kalt ist.' },
      { word: 'FELD', art: 'stuk-land', fact: 'Der Bauer sät Gemüse und Getreide auf dem Feld.' },
      { word: 'WEIZEN', art: 'g-wheat', fact: 'Weizen wird zu Mehl gemahlen, und aus Mehl macht man Brot.' },
      { word: 'GARBE', art: 'schoof', fact: 'Nach der Ernte bindet der Bauer den Weizen zu einer Garbe.' },
      { word: 'MUEHLE', art: 'molen', fact: 'In einer Mühle wird Korn zu Mehl gemahlen.' },
      { word: 'MEHL', art: 'meel', fact: 'Mehl ist Getreide, das ganz fein gemahlen ist.' },
      { word: 'HUHNSTALL', art: 'kippenhok', fact: 'Im Hühnerstall schlafen die Hühner und legen Eier.' },
      { word: 'FUTTER', art: 'voerbak', fact: 'Der Bauer legt das Futter für die Tiere in den Trog.' },
      { word: 'MIST', art: 'mest', fact: 'Mist von den Tieren macht den Acker kräftig. Dann wächst alles besser.' },
      { word: 'KOMPOST', art: 'compost', fact: 'Schalen und Blätter werden zu Kompost: neue Erde voller Nahrung für Pflanzen.' },
      { word: 'WURM', art: 'worm', fact: 'Würmer machen die Erde locker und luftig. Pflanzen wachsen darin gut.' },
      { word: 'SPATEN', art: 'shovel', fact: 'Der Bauer gräbt die Erde mit einem Spaten um.' },
      { word: 'TONNE', art: 'regenton', fact: 'Fang Regenwasser in einer Tonne auf. Damit kannst du die Pflanzen gießen.' },
      { word: 'KARTOFFEL', art: 'aardappel', fact: 'Eine Kartoffel wächst unter der Erde.' },
      { word: 'BOHNEN', art: 'bonen', fact: 'Bohnen sind voller Eiweiß, genau wie Fleisch. Und sie sind viel besser für die Erde.' },
      { word: 'KISTE', art: 'crate', fact: 'Gemüse kommt in einer Kiste zum Markt.', pic: false },
    ],
  },
];

/** The picture quiz: three answers, the first is the right one (they are shuffled on the screen). */
export const quiz: { q: string; topic: Topic; a: { art: string; label: string }[]; explain: string }[] = [
  // ---- energy ----
  { topic: 'energy', q: 'Was macht saubere Energie?', a: [{ art: 'wind', label: 'Windrad' }, { art: 'factory', label: 'Fabrik' }, { art: 'car', label: 'Auto' }], explain: 'Ein Windrad macht Strom aus Wind, ganz ohne Rauch.' },
  { topic: 'energy', q: 'Was macht Strom aus Sonnenlicht?', a: [{ art: 'paneel', label: 'Solarpanel' }, { art: 'radio', label: 'Radio' }, { art: 'lamp', label: 'Lampe' }], explain: 'Ein Solarpanel fängt Sonnenlicht ein und macht Strom daraus.' },
  { topic: 'energy', q: 'Zu Hause ist es kalt. Was machst du zuerst?', a: [{ art: 'sweater', label: 'Pulli anziehen' }, { art: 'kachel', label: 'Heizung aufdrehen' }, { art: 'tv', label: 'Fernseher anmachen' }], explain: 'Zieh einen warmen Pulli an. Dann muss die Heizung nicht so viel arbeiten.' },
  { topic: 'energy', q: 'Dein Handy ist voll. Was machst du mit dem Ladekabel?', a: [{ art: 'charger', label: 'Rausziehen' }, { art: 'lamp', label: 'Stecken lassen' }, { art: 'tv', label: 'Fernseher anmachen' }], explain: 'Ein Ladekabel in der Steckdose braucht noch ein bisschen Strom.' },
  { topic: 'energy', q: 'Du verlässt den Raum. Was machst du?', a: [{ art: 'lamp', label: 'Licht aus' }, { art: 'radio', label: 'Radio an' }, { art: 'kachel', label: 'Heizen' }], explain: 'Licht aus, wenn niemand da ist. Das spart Strom.' },
  { topic: 'energy', q: 'Was braucht Strom, auch wenn man es nicht sieht?', a: [{ art: 'koelkast', label: 'Kühlschrank' }, { art: 'sweater', label: 'Pulli' }, { art: 'notebook', label: 'Heft' }], explain: 'Ein Kühlschrank läuft Tag und Nacht. Mach die Tür also schnell wieder zu.' },
  { topic: 'energy', q: 'Du hast fertig gespielt. Was machst du mit der Spielkonsole?', a: [{ art: 'console', label: 'Ganz ausschalten' }, { art: 'tv', label: 'Auf Standby' }, { art: 'lamp', label: 'Anlassen' }], explain: 'Auch auf Standby braucht sie Strom. Ganz aus ist besser.' },
  { topic: 'energy', q: 'Was passt nicht dazu? Alle machen saubere Energie, außer ...', a: [{ art: 'factory', label: 'Rauchende Fabrik' }, { art: 'wind', label: 'Windrad' }, { art: 'paneel', label: 'Solarpanel' }], explain: 'Eine rauchende Fabrik macht die Luft schmutzig. Wind und Sonne sind sauber.' },
  { topic: 'energy', q: 'Was dreht sich an einem Windrad?', a: [{ art: 'part-blades', label: 'Flügel' }, { art: 'part-mast', label: 'Mast' }, { art: 'lamp', label: 'Lampe' }], explain: 'Der Wind drückt gegen die Flügel. Dadurch drehen sie sich.' },
  // ---- travel ----
  { topic: 'travel', q: 'Wie kommst du zur Schule, wenn sie ganz nah ist?', a: [{ art: 'bike', label: 'Fahrrad' }, { art: 'car', label: 'Auto' }, { art: 'helicopter', label: 'Hubschrauber' }], explain: 'Radfahren oder Laufen ist gut für dich und für die Luft.' },
  { topic: 'travel', q: 'Welche Reise ist am besten für die Erde?', a: [{ art: 'train', label: 'Zug' }, { art: 'plane', label: 'Flugzeug' }, { art: 'car', label: 'Auto' }], explain: 'Im Zug reisen viele Menschen zusammen. Das braucht viel weniger Sprit.' },
  { topic: 'travel', q: 'Was braucht am meisten Sprit?', a: [{ art: 'plane', label: 'Flugzeug' }, { art: 'bike', label: 'Fahrrad' }, { art: 'scooter', label: 'Tretroller' }], explain: 'Ein Flugzeug braucht viel Sprit. Ein Fahrrad braucht gar keinen.' },
  { topic: 'travel', q: 'Deine ganze Klasse macht einen Ausflug. Was ist schlau?', a: [{ art: 'bus', label: 'Alle in einen Bus' }, { art: 'car', label: 'Jeder ein Auto' }, { art: 'helicopter', label: 'Hubschrauber' }], explain: 'In einen Bus passen viele Kinder. Das heißt viel weniger Autos.' },
  { topic: 'travel', q: 'Welches Auto hat keine Abgase?', a: [{ art: 'ecar', label: 'Elektroauto' }, { art: 'suv', label: 'Großes Benzinauto' }, { art: 'car', label: 'Benzinauto' }], explain: 'Ein Elektroauto fährt mit Strom und hat keinen Auspuff.' },
  { topic: 'travel', q: 'Wie kommst du zur Bäckerei um die Ecke?', a: [{ art: 'walk', label: 'Zu Fuß' }, { art: 'car', label: 'Auto' }, { art: 'bus', label: 'Bus' }], explain: 'Um die Ecke kann man leicht laufen. Gesund und sauber!' },
  { topic: 'travel', q: 'Was passt nicht dazu? Alle fahren ohne Benzin, außer ...', a: [{ art: 'suv', label: 'Großes Auto' }, { art: 'bike', label: 'Fahrrad' }, { art: 'scooter', label: 'Tretroller' }], explain: 'Ein großes Auto fährt mit Benzin. Fahrrad und Tretroller fahren mit Muskelkraft.' },
  // ---- waste ----
  { topic: 'waste', q: 'Wohin wirfst du eine Bananenschale?', a: [{ art: 'bin-gft', label: 'Biotonne' }, { art: 'bin-pmd', label: 'Plastiktonne' }, { art: 'bin-paper', label: 'Papiertonne' }], explain: 'Obst- und Gemüsereste kommen in die Biotonne. Daraus wird neue Erde.' },
  { topic: 'waste', q: 'Wohin kommt eine Plastikflasche?', a: [{ art: 'bin-pmd', label: 'Plastiktonne' }, { art: 'bin-gft', label: 'Biotonne' }, { art: 'bin-paper', label: 'Papiertonne' }], explain: 'Aus alten Plastikflaschen kann man neue Dinge machen.' },
  { topic: 'waste', q: 'Was kommt in die Papiertonne?', a: [{ art: 'newspaper', label: 'Zeitung' }, { art: 'bottle', label: 'Flasche' }, { art: 'apple', label: 'Apfelrest' }], explain: 'Aus altem Papier wird neues Papier.' },
  { topic: 'waste', q: 'Was kommt in die Biotonne?', a: [{ art: 'apple', label: 'Apfelrest' }, { art: 'can', label: 'Dose' }, { art: 'box', label: 'Karton' }], explain: 'Aus einem Apfelrest wird Kompost: neue Erde für Pflanzen.' },
  { topic: 'waste', q: 'Wohin kommt eine leere Dose?', a: [{ art: 'bin-pmd', label: 'Plastiktonne' }, { art: 'bin-gft', label: 'Biotonne' }, { art: 'bin-paper', label: 'Papiertonne' }], explain: 'Dosen, Plastik und Getränkekartons kommen zusammen in eine Tonne.' },
  { topic: 'waste', q: 'Wohin kommt ein Pappkarton?', a: [{ art: 'bin-paper', label: 'Papiertonne' }, { art: 'bin-pmd', label: 'Plastiktonne' }, { art: 'bin-gft', label: 'Biotonne' }], explain: 'Pappe ist Papier. Falt den Karton flach, dann passt mehr hinein.' },
  { topic: 'waste', q: 'Wohin kommt eine kaputte Tasse?', a: [{ art: 'bin-rest', label: 'Restmüll' }, { art: 'bin-paper', label: 'Papiertonne' }, { art: 'bin-gft', label: 'Biotonne' }], explain: 'Eine kaputte Tasse kann man nicht recyceln. Sie kommt in den Restmüll.' },
  { topic: 'waste', q: 'Dein Fahrrad ist kaputt. Was ist am besten?', a: [{ art: 'wrench', label: 'Reparieren' }, { art: 'bin-rest', label: 'Wegwerfen' }, { art: 'car', label: 'Das Auto nehmen' }], explain: 'Reparieren ist oft besser, als Neues zu kaufen.' },
  { topic: 'waste', q: 'Was nimmst du mit in den Laden?', a: [{ art: 'bag', label: 'Deinen eigenen Beutel' }, { art: 'balloon', label: 'Ballon' }, { art: 'tv', label: 'Fernseher' }], explain: 'Mit deinem eigenen Beutel brauchst du keine neue Plastiktüte.' },
  { topic: 'waste', q: 'Was kann man am häufigsten wiederverwenden?', a: [{ art: 'mug', label: 'Tasse' }, { art: 'rietje', label: 'Plastikstrohhalm' }, { art: 'balloon', label: 'Ballon' }], explain: 'Eine Tasse hält jahrelang. Einen Plastikstrohhalm benutzt man nur einmal.' },
  { topic: 'waste', q: 'Dein Pulli passt nicht mehr. Was machst du?', a: [{ art: 'gift', label: 'Verschenken' }, { art: 'bin-rest', label: 'Wegwerfen' }, { art: 'kachel', label: 'Verbrennen' }], explain: 'Ein anderes Kind freut sich darüber. So hält der Pulli lange.' },
  // ---- nature and animals ----
  { topic: 'nature', q: 'Was holt CO₂ aus der Luft?', a: [{ art: 'tree', label: 'Baum' }, { art: 'car', label: 'Auto' }, { art: 'tv', label: 'Fernseher' }], explain: 'Bäume brauchen CO₂ zum Wachsen.' },
  { topic: 'sea', q: 'Welches Tier hat es schwer, wenn das Eis schmilzt?', a: [{ art: 'polarbear', label: 'Eisbär' }, { art: 'g-rabbit', label: 'Kaninchen' }, { art: 'g-duck', label: 'Ente' }], explain: 'Der Eisbär jagt vom Eis aus. Wenn das Eis schmilzt, wird sein Leben schwer.' },
  { topic: 'nature', q: 'Wo wohnen Bienen gern?', a: [{ art: 'bijenhotel', label: 'Bienenhotel' }, { art: 'factory', label: 'Fabrik' }, { art: 'car', label: 'Auto' }], explain: 'Ein Bienenhotel und viele Blumen: Das macht Bienen glücklich.' },
  { topic: 'nature', q: 'Wer macht Honig?', a: [{ art: 'bee', label: 'Biene' }, { art: 'g-ladybug', label: 'Marienkäfer' }, { art: 'g-butterfly', label: 'Schmetterling' }], explain: 'Bienen machen Honig aus dem süßen Saft in Blumen.' },
  { topic: 'sea', q: 'Was wird weiß, wenn das Meer zu warm wird?', a: [{ art: 'koraal', label: 'Koralle' }, { art: 'vis', label: 'Fisch' }, { art: 'krab', label: 'Krabbe' }], explain: 'In zu warmem Wasser verliert die Koralle ihre Farbe. Dann wird sie weiß.' },
  { topic: 'sea', q: 'Welches Tier hält vielleicht eine Plastiktüte für Futter?', a: [{ art: 'schildpad', label: 'Schildkröte' }, { art: 'koe', label: 'Kuh' }, { art: 'kip', label: 'Huhn' }], explain: 'Im Meer sieht eine Plastiktüte aus wie eine Qualle. Darum: kein Müll ins Meer!' },
  { topic: 'nature', q: 'Was frisst ein Eichhörnchen gern?', a: [{ art: 'g-acorn', label: 'Eichel' }, { art: 'kaas', label: 'Käse' }, { art: 'brood', label: 'Brot' }], explain: 'Eichhörnchen fressen Nüsse und Eicheln. Sie verstecken sie für den Winter.' },
  { topic: 'nature', q: 'Was brauchen Pflanzen zum Wachsen?', a: [{ art: 'water', label: 'Wasser' }, { art: 'tv', label: 'Fernseher' }, { art: 'car', label: 'Auto' }], explain: 'Pflanzen brauchen Wasser, Licht und gute Erde.' },
  { topic: 'nature', q: 'Wo lebt ein Frosch gern?', a: [{ art: 'water', label: 'In sauberem Wasser' }, { art: 'factory', label: 'Bei der Fabrik' }, { art: 'bus', label: 'Im Bus' }], explain: 'Frösche brauchen sauberes Wasser, um ihre Eier zu legen.' },
  { topic: 'sea', q: 'Welches Tier lebt auf dem Eis am Nordpol?', a: [{ art: 'walrus', label: 'Walross' }, { art: 'koe', label: 'Kuh' }, { art: 'g-frog', label: 'Frosch' }], explain: 'Walrosse ruhen sich auf dem Eis aus. Sie brauchen das Eis wirklich.' },
  // ---- food and water ----
  { topic: 'food', q: 'Was ist am besten für die Erde?', a: [{ art: 'veg', label: 'Gemüse aus der Nähe' }, { art: 'plane', label: 'Essen von weit weg' }, { art: 'bin-rest', label: 'Essen wegwerfen' }], explain: 'Gemüse aus der Nähe muss nicht weit reisen. Essen aus fernen Ländern kommt manchmal mit dem Flugzeug, und das ist schlecht für die Luft.' },
  { topic: 'food', q: 'Du hast Brot übrig. Was machst du?', a: [{ art: 'boterham', label: 'Morgen essen' }, { art: 'bin-rest', label: 'Wegwerfen' }, { art: 'bin-paper', label: 'Papiertonne' }], explain: 'Heb Essen auf und iss es später. Es ist schade, es wegzuwerfen!' },
  { topic: 'food', q: 'Du putzt dir die Zähne. Was machst du mit dem Wasserhahn?', a: [{ art: 'tap', label: 'Zudrehen' }, { art: 'water', label: 'Laufen lassen' }, { art: 'sponge', label: 'Einen Schwamm nehmen' }], explain: 'Hahn zu, während du putzt. Das spart viel Wasser.' },
  { topic: 'food', q: 'Was macht man aus Milch?', a: [{ art: 'kaas', label: 'Käse' }, { art: 'brood', label: 'Brot' }, { art: 'honing', label: 'Honig' }], explain: 'Aus Milch macht man Käse. Brot wird aus Getreide gemacht.' },
  { topic: 'food', q: 'Woraus wird Brot gemacht?', a: [{ art: 'g-wheat', label: 'Getreide' }, { art: 'melk', label: 'Milch' }, { art: 'tomaat', label: 'Tomate' }], explain: 'Getreide wird zu Mehl gemahlen, und aus Mehl wird Brot gebacken.' },
  // ---- weather and climate ----
  { topic: 'weather', q: 'Wie heißt die schmutzige Luft über einer Stadt?', a: [{ art: 'wx-smog', label: 'Smog' }, { art: 'wx-snow', label: 'Schnee' }, { art: 'g-rainbow', label: 'Regenbogen' }], explain: 'Smog kommt von Autoabgasen und Fabriken.' },
  { topic: 'weather', q: 'Was zeigt dir, wie warm es ist?', a: [{ art: 'thermometer', label: 'Thermometer' }, { art: 'radio', label: 'Radio' }, { art: 'lamp', label: 'Lampe' }], explain: 'Ein Thermometer misst die Temperatur.' },
  { topic: 'weather', q: 'Was passiert mit dem Eis, wenn die Erde wärmer wird?', a: [{ art: 'water', label: 'Es schmilzt' }, { art: 'ice', label: 'Es wächst' }, { art: 'wx-snow', label: 'Es schneit' }], explain: 'Wenn es wärmer wird, schmilzt das Eis. Dann steigt das Meer.' },
  { topic: 'weather', q: 'Wann siehst du einen Regenbogen?', a: [{ art: 'g-rainbow', label: 'Sonne und Regen' }, { art: 'wx-fog', label: 'Im Nebel' }, { art: 'wx-snow', label: 'Im Schnee' }], explain: 'Einen Regenbogen siehst du, wenn die Sonne scheint, während es regnet.' },
  // ---- more travel and energy (for the city island) ----
  { topic: 'travel', q: 'Was bedeutet eine rote Ampel?', a: [{ art: 'stoplicht', label: 'Stopp' }, { art: 'bike', label: 'Weiterfahren' }, { art: 'car', label: 'Schneller fahren' }], explain: 'Rot heißt Stopp. So bleibt die Straße sicher.' },
  { topic: 'travel', q: 'Was schützt dich auf dem Fahrrad?', a: [{ art: 'rider', label: 'Ein Helm' }, { art: 'tv', label: 'Ein Fernseher' }, { art: 'balloon', label: 'Ein Ballon' }], explain: 'Ein Helm schützt deinen Kopf, wenn du fällst.' },
  { topic: 'travel', q: 'Wie kommt der Bauer aufs Feld?', a: [{ art: 'tractor', label: 'Traktor' }, { art: 'plane', label: 'Flugzeug' }, { art: 'boat', label: 'Boot' }], explain: 'Der Bauer pflügt und erntet das Feld mit dem Traktor.' },
  { topic: 'travel', q: 'Welches Boot wird vom Wind angeschoben?', a: [{ art: 'boat', label: 'Segelboot' }, { art: 'car', label: 'Auto' }, { art: 'bus', label: 'Bus' }], explain: 'Ein Segelboot braucht keinen Motor. Der Wind bläst ins Segel.' },
  { topic: 'travel', q: 'Was ist am schnellsten ohne Benzin?', a: [{ art: 'train', label: 'Elektrischer Zug' }, { art: 'walk', label: 'Zu Fuß gehen' }, { art: 'scooter', label: 'Tretroller' }], explain: 'Ein Zug fährt mit Strom und ist sehr schnell. Gehen und Rollerfahren sind auch sauber, aber langsamer.' },
  { topic: 'energy', q: 'Was hält dich zu Hause warm?', a: [{ art: 'deken', label: 'Eine dicke Decke' }, { art: 'koelkast', label: 'Offene Kühlschranktür' }, { art: 'wx-wind', label: 'Offenes Fenster' }], explain: 'Unter einer dicken Decke braucht man weniger Heizung.' },
  { topic: 'energy', q: 'Was braucht keinen Strom?', a: [{ art: 'notebook', label: 'Ein Buch lesen' }, { art: 'tv', label: 'Fernsehen' }, { art: 'console', label: 'Videospiele' }], explain: 'Ein Buch lesen oder malen braucht gar keinen Strom.' },
  { topic: 'energy', q: 'Welche Maschine macht Strom mit schmutzigem Rauch?', a: [{ art: 'generator', label: 'Dieselgenerator' }, { art: 'paneel', label: 'Solarpanel' }, { art: 'wind', label: 'Windrad' }], explain: 'Ein Dieselgenerator verbrennt Treibstoff. Sonne und Wind machen Strom ohne Rauch.' },
  // ---- sea, ice and the farm ----
  { topic: 'sea', q: 'Was gehört nicht ins Meer?', a: [{ art: 'bottle', label: 'Plastikflasche' }, { art: 'vis', label: 'Fisch' }, { art: 'zeester', label: 'Seestern' }], explain: 'Plastik gehört nicht ins Meer. Fische und Seesterne schon!' },
  { topic: 'sea', q: 'Wer lebt in der Koralle?', a: [{ art: 'clownvis', label: 'Clownfisch' }, { art: 'koe', label: 'Kuh' }, { art: 'kip', label: 'Huhn' }], explain: 'Der Clownfisch lebt in der Koralle. Dort ist er sicher.' },
  { topic: 'sea', q: 'Wo lebt der Eisbär?', a: [{ art: 'ijsberg', label: 'Auf dem Eis' }, { art: 'palm', label: 'Unter einer Palme' }, { art: 'school', label: 'In der Stadt' }], explain: 'Der Eisbär lebt auf dem Eis in der Nähe des Nordpols.' },
  { topic: 'sea', q: 'Welches Tier muss zum Atmen auftauchen?', a: [{ art: 'dolfijn', label: 'Delfin' }, { art: 'vis', label: 'Fisch' }, { art: 'krab', label: 'Krabbe' }], explain: 'Ein Delfin ist kein Fisch. Er taucht auf, um Luft zu holen.' },
  { topic: 'sea', q: 'Was hilft, das Meer sauber zu halten?', a: [{ art: 'net', label: 'Müll herausfischen' }, { art: 'balloon', label: 'Ballons loslassen' }, { art: 'rietje', label: 'Strohhalme benutzen' }], explain: 'Müll aus dem Meer zu holen hilft den Tieren. Ballons und Strohhalme machen nur mehr Müll.' },
  { topic: 'sea', q: 'Was misst eine Forscherin auf dem Eis?', a: [{ art: 'thermometer', label: 'Wie warm es ist' }, { art: 'radio', label: 'Musik' }, { art: 'tv', label: 'Fernsehsendungen' }], explain: 'Forscher messen, wie warm es ist. Daran sieht man, wie schnell das Eis schmilzt.' },
  { topic: 'farm', q: 'Welches Tier gibt uns Wolle?', a: [{ art: 'schaap', label: 'Schaf' }, { art: 'kip', label: 'Huhn' }, { art: 'varken', label: 'Schwein' }], explain: 'Aus der Wolle eines Schafs macht man warme Pullover.' },
  { topic: 'farm', q: 'Wer legt Eier?', a: [{ art: 'kip', label: 'Huhn' }, { art: 'koe', label: 'Kuh' }, { art: 'varken', label: 'Schwein' }], explain: 'Ein Huhn legt fast jeden Tag ein Ei.' },
  { topic: 'farm', q: 'Was braucht eine kleine Pflanze zum Wachsen?', a: [{ art: 'watering-can', label: 'Wasser' }, { art: 'tv', label: 'Fernseher' }, { art: 'car', label: 'Auto' }], explain: 'Wasser, Sonne und gute Erde: Dann wächst eine kleine Pflanze gut.' },
  { topic: 'farm', q: 'Was macht der Bauer aus Getreide?', a: [{ art: 'meel', label: 'Mehl' }, { art: 'melk', label: 'Milch' }, { art: 'honing', label: 'Honig' }], explain: 'Getreide wird zu Mehl gemahlen. Damit backt man Brot.' },
  { topic: 'farm', q: 'Was stellst du für die Bienen auf?', a: [{ art: 'bijenhotel', label: 'Bienenhotel' }, { art: 'bin-rest', label: 'Mülleimer' }, { art: 'tractor', label: 'Traktor' }], explain: 'Wildbienen können in einem Bienenhotel sicher wohnen.' },
];

/** True or not true: a statement, whether it is true, and why. Used next to the statements in `quiz.items`. */
export const tf: { text: string; topic: Topic; truth: boolean; explain: string }[] = [
  { topic: 'energy', text: 'Ein Windrad dreht sich auch, wenn es keinen Wind gibt.', truth: false, explain: 'Ohne Wind drehen sich die Flügel nicht. Darum haben wir auch Solarpanels.' },
  { topic: 'energy', text: 'Solarpanels funktionieren nur im Sommer.', truth: false, explain: 'Sie machen auch im Winter Strom. Ein bisschen weniger, weil die Tage kürzer sind.' },
  { topic: 'travel', text: 'Radfahren ist gut für dich und für die Luft.', truth: true, explain: 'Du bewegst dich, und es gibt keine Abgase.' },
  { topic: 'travel', text: 'Ein Flugzeug ist die sauberste Art zu reisen.', truth: false, explain: 'Ein Flugzeug braucht viel Sprit. Der Zug ist viel sauberer.' },
  { topic: 'waste', text: 'Eine Plastikflasche kann man recyceln.', truth: true, explain: 'Aus alten Flaschen werden neue Flaschen oder sogar Pullover.' },
  { topic: 'waste', text: 'Eine Bananenschale kommt zum Plastik.', truth: false, explain: 'Eine Bananenschale kommt in die Biotonne. Daraus wird Kompost.' },
  { topic: 'sea', text: 'Plastik im Meer ist gefährlich für Tiere.', truth: true, explain: 'Schildkröten und Vögel halten Plastik manchmal für Futter.' },
  { topic: 'sea', text: 'Korallen lieben sehr warmes Meerwasser.', truth: false, explain: 'Wenn das Meer zu warm wird, werden Korallen weiß und krank.' },
  { topic: 'farm', text: 'Bienen sind wichtig für unser Essen.', truth: true, explain: 'Bienen helfen Blumen und Obstbäumen. Keine Bienen heißt weniger Äpfel!' },
  { topic: 'energy', text: 'Ein Fernseher auf Standby braucht keinen Strom.', truth: false, explain: 'Auf Standby braucht er noch ein bisschen. Ganz aus ist besser.' },
  { topic: 'energy', text: 'Kürzer duschen spart Wasser und Energie.', truth: true, explain: 'Das Wasser muss erwärmt werden. Kürzer duschen spart also doppelt.' },
  { topic: 'sea', text: 'Ein Eisbär kommt auch ohne Eis gut zurecht.', truth: false, explain: 'Der Eisbär jagt Robben vom Eis aus. Ohne Eis hat er Hunger.' },
  { topic: 'waste', text: 'Alte Kleidung kann man an jemand anderen weitergeben.', truth: true, explain: 'So halten Kleider viel länger. Das ist gut für die Erde.' },
  { topic: 'nature', text: 'Einen Baum zu pflanzen hilft gegen den Klimawandel.', truth: true, explain: 'Ein Baum holt beim Wachsen CO₂ aus der Luft.' },
  { topic: 'waste', text: 'Je mehr Sachen du kaufst, desto besser für die Erde.', truth: false, explain: 'Neue Dinge herzustellen braucht Energie und Material. Weniger ist oft besser.' },
  { topic: 'sea', text: 'Das Meer wird wegen des Klimawandels wärmer.', truth: true, explain: 'Das Meer nimmt viel Wärme auf. Fische und Korallen spüren das.' },
  { topic: 'animals', text: 'Ein Igel mag einen sehr aufgeräumten Garten ohne Büsche.', truth: false, explain: 'Ein Igel liebt Laub, Büsche und unordentliche Ecken.' },
  { topic: 'travel', text: 'Ein Elektroauto hat keinen Auspuff.', truth: true, explain: 'Es fährt mit Strom. Es kommen keine Abgase heraus.' },
  { topic: 'food', text: 'Übriges Brot muss man sofort wegwerfen.', truth: false, explain: 'Man kann es morgen noch essen oder Arme Ritter daraus machen.' },
  { topic: 'energy', text: 'Licht auszumachen, wenn du gehst, spart Strom.', truth: true, explain: 'Eine Lampe, die niemand braucht, verschwendet Strom.' },
  { topic: 'weather', text: 'Ein Thermometer misst, wie stark der Wind weht.', truth: false, explain: 'Ein Thermometer misst, wie warm es ist. Wind misst man mit einem Windmesser.' },
  { topic: 'weather', text: 'Smog ist schmutzige Luft.', truth: true, explain: 'Smog kommt von Autoabgasen und Fabriken. Er ist schlecht für deine Lunge.' },
  { topic: 'nature', text: 'Der Erde kann nie das Wasser ausgehen.', truth: false, explain: 'Sauberes Trinkwasser ist kostbar. Es ist schlau, es nicht zu verschwenden.' },
  { topic: 'waste', text: 'Ein Apfelrest in der Biotonne wird zu neuer Erde.', truth: true, explain: 'Aus Obst- und Gemüseresten macht man Kompost für Pflanzen.' },
  { topic: 'farm', text: 'Kühe stoßen ein Treibhausgas aus.', truth: true, explain: 'Kühe rülpsen ein Gas namens Methan. Es heizt die Erde auf.' },
  { topic: 'waste', text: 'Ein kaputtes Spielzeug kann man manchmal selbst reparieren.', truth: true, explain: 'Mit ein bisschen Kleber oder Klebeband geht es oft wieder!' },
  { topic: 'energy', text: 'Die Sonne geht bald aus.', truth: false, explain: 'Die Sonne scheint noch Milliarden von Jahren. Sonnenenergie geht also nicht aus.' },
  { topic: 'waste', text: 'Einen Ballon fliegen zu lassen ist gut für die Natur.', truth: false, explain: 'Ein Ballon landet irgendwo als Müll. Tiere können daran ersticken.' },
  { topic: 'food', text: 'Gemüse aus dem eigenen Garten muss nicht reisen.', truth: true, explain: 'Kein Lastwagen und kein Flugzeug nötig. Super sauber!' },
  { topic: 'nature', text: 'Ein tropfender Wasserhahn verschwendet Wasser.', truth: true, explain: 'Tropfen für Tropfen geht viel Wasser verloren.' },
  // ---- more about the sea, the ice, the farm and the weather ----
  { topic: 'sea', text: 'Ein Eisberg besteht aus Süßwasser.', truth: true, explain: 'Ein Eisberg bricht von einem Gletscher an Land ab. Dieses Eis besteht aus Schnee, nicht aus Meerwasser.' },
  { topic: 'sea', text: 'Ein Delfin ist ein Fisch.', truth: false, explain: 'Ein Delfin ist ein Säugetier. Er muss zum Atmen auftauchen.' },
  { topic: 'sea', text: 'Koralle ist ein Tier.', truth: true, explain: 'Korallen bestehen aus ganz vielen winzigen Tieren, die zusammenleben.' },
  { topic: 'sea', text: 'Wenn das Eis am Nordpol schmilzt, haben Walrosse weniger Platz zum Ausruhen.', truth: true, explain: 'Walrosse ruhen sich auf dem Eis aus. Ohne Eis müssen sie an den Strand.' },
  { topic: 'sea', text: 'Ein Seestern hat meistens fünf Arme.', truth: true, explain: 'Die meisten Seesterne haben fünf Arme. Wenn einer abbricht, wächst er nach!' },
  { topic: 'sea', text: 'Müll am Strand bleibt immer am Strand.', truth: false, explain: 'Die Wellen tragen ihn ins Meer. Darum sammeln wir ihn auf.' },
  { topic: 'sea', text: 'Pinguine leben am Südpol.', truth: true, explain: 'Pinguine leben am Südpol. Eisbären leben in der Nähe des Nordpols.' },
  { topic: 'weather', text: 'Der Klimawandel bringt mehr heiße Sommer.', truth: true, explain: 'Wenn die Erde wärmer wird, gibt es öfter heiße Tage, und sie werden heißer.' },
  { topic: 'weather', text: 'Wolken bestehen aus Watte.', truth: false, explain: 'Wolken bestehen aus winzigen Wassertropfen oder winzigen Eisstückchen.' },
  { topic: 'weather', text: 'Schnee ist gefrorenes Wasser.', truth: true, explain: 'Wenn es kalt genug ist, gefrieren die Tropfen in einer Wolke zu Schneeflocken.' },
  { topic: 'farm', text: 'Bienen helfen dem Bauern.', truth: true, explain: 'Bienen tragen Pollen von Blume zu Blume. Das hilft Äpfeln, Birnen und Erdbeeren beim Wachsen.' },
  { topic: 'farm', text: 'Ein Huhn legt Eier.', truth: true, explain: 'Ein Huhn legt fast jeden Tag ein Ei.' },
  { topic: 'farm', text: 'Käse wächst auf einem Baum.', truth: false, explain: 'Käse wird aus Milch gemacht, und Milch kommt von der Kuh.' },
  { topic: 'farm', text: 'Pflanzen brauchen kein Wasser.', truth: false, explain: 'Ohne Wasser vertrocknen Pflanzen. Darum gießt der Bauer sie.' },
  { topic: 'food', text: 'Erdbeeren wachsen im Winter draußen.', truth: false, explain: 'Erdbeeren wachsen im Sommer draußen. Im Winter kommen sie von weit weg oder aus einem beheizten Gewächshaus.' },
  { topic: 'travel', text: 'In einen Bus passen mehr Leute als in ein Auto.', truth: true, explain: 'In einen Bus passen etwa fünfzig Leute. Das heißt viel weniger Autos.' },
  { topic: 'energy', text: 'Ein Solarpanel macht auch bei Wolken Strom.', truth: true, explain: 'Ja, nur weniger. Ein bisschen Licht kommt durch die Wolken.' },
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
    name: 'Strom zu Hause',
    topic: 'energy',
    sides: [{ label: 'Braucht Strom', art: 'lamp' }, { label: 'Braucht keinen Strom', art: 'sun' }],
    cards: [
      { text: 'Fernsehen', art: 'tv', group: 0, why: 'Ein Fernseher läuft mit Strom. Mach ihn aus, wenn niemand zuschaut.' },
      { text: 'Ein Buch lesen', art: 'notebook', group: 1, why: 'Ein Buch braucht keinen Strom. Nur ein bisschen Licht.' },
      { text: 'Mit der Spielkonsole spielen', art: 'console', group: 0, why: 'Eine Spielkonsole braucht ziemlich viel Strom.' },
      { text: 'Etwas malen', art: 'drawing', group: 1, why: 'Malen braucht gar keinen Strom!' },
      { text: 'Der Kühlschrank hält das Essen kalt', art: 'koelkast', group: 0, why: 'Der Kühlschrank ist immer an. Mach die Tür schnell zu.' },
      { text: 'Mit dem Rad zur Schule fahren', art: 'bike', group: 1, why: 'Du fährst mit deinen eigenen Beinen. Kein Strom nötig!' },
      { text: 'Das Handy laden', art: 'charger', group: 0, why: 'Laden braucht Strom. Zieh das Ladekabel raus, wenn das Handy voll ist.' },
      { text: 'Einen Pulli anziehen', art: 'sweater', group: 1, why: 'Ein Pulli hält dich warm, ohne Strom und ohne Gas.' },
      { text: 'Musik im Radio', art: 'radio', group: 0, why: 'Ein Radio läuft mit Strom oder mit Batterien.' },
      { text: 'Spazieren gehen', art: 'walk', group: 1, why: 'Spazierengehen braucht keinen Strom, und es ist gesund.' },
      { text: 'Am Laptop arbeiten', art: 'laptop', group: 0, why: 'Ein Laptop läuft mit Strom aus seinem Akku.' },
      { text: 'Einen Brief mit dem Stift schreiben', art: 'pen', group: 1, why: 'Ein Stift braucht keinen Strom.' },
    ],
  },
  {
    name: 'Unterwegs',
    topic: 'travel',
    sides: [{ label: 'Saubere Luft', art: 'g-rainbow' }, { label: 'Schmutzige Luft', art: 'smoke' }],
    cards: [
      { text: 'Radfahren', art: 'bike', group: 0, why: 'Ein Fahrrad hat keinen Auspuff. Ganz sauber!' },
      { text: 'Ein großes Auto', art: 'suv', group: 1, why: 'Ein großes Auto braucht viel Benzin und macht die Luft schmutzig.' },
      { text: 'Zu Fuß gehen', art: 'walk', group: 0, why: 'Zu Fuß gehen ist am allersaubersten.' },
      { text: 'Fliegen', art: 'plane', group: 1, why: 'Ein Flugzeug stößt ganz, ganz viel CO₂ aus.' },
      { text: 'Der Zug', art: 'train', group: 0, why: 'Der Zug fährt mit Strom und nimmt viele Leute auf einmal mit.' },
      { text: 'Ein Auto mit Benzin', art: 'car', group: 1, why: 'Aus dem Auspuff kommen Gase, die die Erde aufheizen.' },
      { text: 'Ein Elektroauto mit Sonnenstrom', art: 'ecar', group: 0, why: 'Mit Sonnenstrom fährt es ohne schmutzige Luft.' },
      { text: 'Ein Roller mit Benzin', art: 'scooter', group: 1, why: 'Ein Roller mit Benzin macht schmutzige Luft und viel Lärm.' },
      { text: 'Mit dem Bus zur Schule fahren', art: 'bus', group: 0, why: 'In einen Bus passen viele Kinder. Das heißt viel weniger Autos.' },
    ],
  },
  {
    name: 'Schlau oder nicht so schlau?',
    topic: 'energy',
    sides: [{ label: 'Schlau fürs Klima', art: 'leaf' }, { label: 'Geht besser', art: 'thermometer' }],
    cards: [
      { text: 'Einen Pulli anziehen, statt die Heizung aufzudrehen', art: 'sweater', group: 0, why: 'Dann muss die Heizung nicht so viel arbeiten.' },
      { text: 'Das Wasser laufen lassen, während man Zähne putzt', art: 'tap', group: 1, why: 'Dann läuft sauberes Wasser umsonst weg.' },
      { text: 'Das Licht ausmachen, wenn man geht', art: 'lamp', group: 0, why: 'Eine Lampe in einem leeren Raum verschwendet Strom.' },
      { text: 'Mit dem Auto zur Bäckerei um die Ecke fahren', art: 'car', group: 1, why: 'Einen kurzen Weg kann man leicht laufen oder radeln.' },
      { text: 'Ein kaputtes Spielzeug reparieren', art: 'hamer', group: 0, why: 'Reparieren ist besser, als Neues zu kaufen.' },
      { text: 'Jedes Mal eine neue Plastiktüte', art: 'bag', group: 1, why: 'Bring einen Beutel von zu Hause mit. Den kannst du oft benutzen.' },
      { text: 'Gemüse aus der Nähe essen', art: 'veg', group: 0, why: 'Es muss nicht von weit weg kommen.' },
      { text: 'Das Ladekabel stecken lassen', art: 'charger', group: 1, why: 'Auch ohne Handy braucht es ein bisschen Strom.' },
      { text: 'Kürzer duschen', art: 'water', group: 0, why: 'Warmes Wasser braucht viel Energie. Kurz duschen spart viel.' },
      { text: 'Heizung an und Fenster offen', art: 'kachel', group: 1, why: 'Dann fliegt die Wärme gleich nach draußen.' },
    ],
  },
  {
    name: 'Müll',
    topic: 'waste',
    sides: [{ label: 'Kann man wiederverwenden', art: 'recycle' }, { label: 'Restmüll', art: 'bin-rest' }],
    cards: [
      { text: 'Eine leere Flasche', art: 'bottle', group: 0, why: 'Aus Plastikflaschen macht man neue Dinge.' },
      { text: 'Eine alte Zeitung', art: 'newspaper', group: 0, why: 'Aus altem Papier wird neues Papier.' },
      { text: 'Eine kaputte Tasse', art: 'mug', group: 1, why: 'Eine kaputte Tasse kommt in den Restmüll.' },
      { text: 'Eine leere Dose', art: 'can', group: 0, why: 'Eine Dose kann man einschmelzen und daraus etwas Neues machen.' },
      { text: 'Eine benutzte Zahnbürste', art: 'toothbrush', group: 1, why: 'Eine Zahnbürste kommt in den Restmüll.' },
      { text: 'Ein Pappkarton', art: 'box', group: 0, why: 'Pappe kommt zum Papier.' },
      { text: 'Ein geplatzter Luftballon', art: 'balloon', group: 1, why: 'Ein Luftballon kommt in den Restmüll.' },
      { text: 'Eine Bananenschale', art: 'banana', group: 0, why: 'In der Biotonne wird eine Schale zu neuer Erde.' },
    ],
  },
];

/**
 * "In order": put the steps in the right order. Every visit picks a few sets; `steps` are
 * in the right order here (the game shuffles them). `done` is what Bo says when it is right.
 */
export const orders: { name: string; topic: Topic; steps: { art: string; text: string }[]; done: string }[] = [
  {
    name: 'Strom von der Sonne',
    topic: 'energy',
    steps: [
      { art: 'sun', text: 'Die Sonne scheint' },
      { art: 'paneel', text: 'Das Solarpanel fängt das Licht ein' },
      { art: 'house', text: 'Der Strom fließt ins Haus' },
      { art: 'lamp', text: 'Die Lampe geht an' },
    ],
    done: 'So macht man Strom aus Sonnenlicht. Er geht nie aus!',
  },
  {
    name: 'Strom vom Wind',
    topic: 'energy',
    steps: [
      { art: 'wind', text: 'Der Wind weht' },
      { art: 'part-blades', text: 'Die Flügel fangen an zu drehen' },
      { art: 'part-motor', text: 'Der Dynamo macht Strom' },
      { art: 'laptop', text: 'Der Laptop lädt' },
    ],
    done: 'Ein Windrad macht saubere Energie aus Wind.',
  },
  {
    name: 'Von Flasche zu Flasche',
    topic: 'waste',
    steps: [
      { art: 'juice', text: 'Du trinkst aus' },
      { art: 'bin-pmd', text: 'Die Flasche kommt in die Plastiktonne' },
      { art: 'recycle', text: 'In der Fabrik wird sie eingeschmolzen' },
      { art: 'bottle', text: 'Heraus kommt eine neue Flasche' },
    ],
    done: 'So wird aus altem Plastik etwas Neues.',
  },
  {
    name: 'Vom Samen zum Apfelkuchen',
    topic: 'food',
    steps: [
      { art: 'seeds', text: 'Ein Samen kommt in die Erde' },
      { art: 'g-sprout', text: 'Eine kleine Pflanze sprießt' },
      { art: 'tree', text: 'Sie wächst zu einem Apfelbaum' },
      { art: 'g-apple', text: 'Daran wachsen Äpfel' },
      { art: 'appeltaart', text: 'Daraus wird ein Apfelkuchen' },
    ],
    done: 'Ein Apfelbaum holt auch CO₂ aus der Luft. Lecker und gut!',
  },
  {
    name: 'Vom Korn zum Brot',
    topic: 'food',
    steps: [
      { art: 'g-wheat', text: 'Das Getreide wächst auf dem Feld' },
      { art: 'meel', text: 'Die Mühle mahlt es zu Mehl' },
      { art: 'brood', text: 'Der Bäcker backt Brot' },
      { art: 'boterham', text: 'Du isst ein Butterbrot' },
    ],
    done: 'Brot aus Getreide aus der Nähe muss nicht weit reisen.',
  },
  {
    name: 'Die Reise eines Regentropfens',
    topic: 'weather',
    steps: [
      { art: 'sun', text: 'Die Sonne erwärmt das Wasser' },
      { art: 'wx-cloudy', text: 'Wolken wachsen' },
      { art: 'wx-rain', text: 'Es fängt an zu regnen' },
      { art: 'water', text: 'Das Wasser fließt zurück ins Meer' },
    ],
    done: 'Wasser dreht sich im Kreis: vom Meer zur Wolke und wieder zurück.',
  },
  {
    name: 'Von der Schale zur Erde',
    topic: 'waste',
    steps: [
      { art: 'banana', text: 'Du isst eine Banane' },
      { art: 'bin-gft', text: 'Die Schale kommt in die Biotonne' },
      { art: 'leaves', text: 'Sie wird zu Kompost' },
      { art: 'g-tomato', text: 'Darin wachsen neue Pflanzen' },
    ],
    done: 'Aus Obst- und Gemüseresten wird neue Erde.',
  },
];
