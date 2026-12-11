import type { RiverText } from '../../world/water/riverText';

// German: room for the river: the sand table, the side channel, the sheep to the mound, the inlet.
// Short sentences: a child of six should be able to read them. Keep nl-river.ts and de-river.ts in step.

const text: RiverText = {
  job: {
    title: 'Gib dem Fluss Platz',
    intro: ['Gib dem Wasser Platz. Dann bleibt der Fluss niedriger.', 'Schau dir zuerst den [[zandtafel]] Sandtisch am Fuß des Deichs an.'],
    done: ['Der Fluss hat Platz!', 'Das Wasser breitet sich weit aus. So bleibt es beim Dorf niedriger.'],
    steps: ['Teste drei Flüsse am [[zandtafel]] Sandtisch', 'Grab den Kanal: {n} von {of}', 'Bring die [[schaap]] Schafe auf den Hügel', 'Öffne den [[inlaat]] Einlass'],
    labels: ['Testen', 'Graben', 'Mitkommen', 'Öffnen'],
  },
  labels: {
    table: 'Sandtisch',
    spade: 'Spaten nehmen',
    back: 'Zurücklegen',
    dig: 'Graben',
    come: 'Mitkommen',
    pet: 'Streicheln',
    inlet: 'Öffnen',
    test: 'Hochwasser',
  },
  hints: {
    tableFirst: 'Geh zuerst zum [[zandtafel]] Sandtisch.',
    toSpade: 'Nimm den [[graafschep]] Spaten am Fluss.',
    needSpade: 'Nimm erst den [[graafschep]] Spaten. Folge dem Pfeil.',
    gotSpade: 'Grab zwischen den Pflöcken.',
    sod: 'Noch einmal graben!',
    dug: 'Gegraben: {n} von {of}!',
    allDug: 'Der Kanal ist fertig! Bring die [[schaap]] Schafe auf den Hügel.',
    allDugGate: 'Der Kanal ist fertig! Jetzt kann der Einlass aufgehen.',
    follow: 'Bring die [[schaap]] Schafe auf den Hügel. Folge dem Pfeil.',
    stay: 'Geh zurück, dann folgen dir die Schafe wieder.',
    onMound: 'Die Schafe stehen trocken auf dem Hügel.',
    wetSheep: 'Nasse Füße! Bring die [[schaap]] Schafe auf den Hügel.',
    digFirst: 'Grab erst alle acht Stücke.',
    sheepFirst: 'Warte! Erst die Schafe auf den Hügel.',
    opened: 'Der Einlass ist offen! Schau, da kommt das Wasser!',
    test: 'Da kommt das Hochwasser. Schau auf den Kanal!',
    wadeChannel: 'Wasser im Kanal: Hier hat der Fluss Platz.',
  },
  table: {
    title: 'Der Sandtisch',
    back: 'Zurück',
    names: { narrow: 'Schmal, mit hohen Deichen', plain: 'Breit', channel: 'Breit, mit Kanal' },
    seen: {
      narrow: 'Das Wasser kann nirgendwohin. Es steigt bis zur Deichkrone ... und läuft darüber!',
      plain: 'Das Wasser breitet sich weit über das Land neben dem Fluss aus. Es bleibt viel niedriger.',
      channel: 'Das Wasser hat auch noch einen zusätzlichen Kanal. Schau, wie niedrig es bleibt!',
    },
    guess: 'Drei Flüsse aus Sand. Gleich kommt viel Wasser. Welcher hält das Dorf am trockensten? Stell deine Fahne dorthin.',
    guessed: 'Du meinst: {name}. Stimmt das wohl? Lass es uns testen!',
    test: 'Testen',
    pour: 'Zieh die Gießkanne zu einem Fluss. Jeder Fluss bekommt gleich viel Wasser.',
    pouring: 'Da kommt das Wasser ...',
    high: 'Nass: {n}',
    ask: 'Schau auf die Pegel bei den Dörfern. Bei welchem Fluss blieb das Wasser am niedrigsten?',
    wrong: 'Schau nochmal. Zähl die nassen Streifen am Pegel.',
    show: 'Schau, es ist dieser: Hier sind nur {n} Streifen nass.',
    rightGuess: 'Ja! Du hast richtig geraten. Der Fluss mit dem Kanal hält das Dorf am trockensten.',
    otherGuess: 'Ja! Erst dachtest du: {name}. Jetzt weißt du es sicher: Der Kanal wirkt am besten. Dafür ist ein Test da!',
    next: 'Weiter',
    why: 'Hohe Deiche quetschen den Fluss schmal. Dann muss das Wasser nach oben. Gib ihm Platz, dann bleibt es niedrig. Mit Kanal noch niedriger.',
    done: 'Fertig',
    flag: 'Deine Fahne',
    can: 'Die Gießkanne',
  },
};

export default text;
