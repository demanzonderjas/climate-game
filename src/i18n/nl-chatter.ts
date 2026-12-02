// What people say when you click them: people walking around town, the children at school, and now
// and then the characters with a job too (see Engine.banter). Every entry is one little conversation:
// one line, or two (a joke: the question, then after "Verder" the answer).
// There is a lot of it on purpose, so clicking someone again keeps giving something new.
// Short sentences: a child of six should be able to read them. {name} is the player's name.

type Talk = string[];

/** Names for people walking around, by who they are. */
export const names = {
  kid: ['Daan', 'Lotte', 'Sem', 'Noah', 'Yara', 'Finn', 'Saar', 'Milan', 'Zoë', 'Amir', 'Fenna', 'Luuk', 'Mila', 'Jesse', 'Noor', 'Ayoub'],
  adult: ['Meneer Jansen', 'Mevrouw De Vries', 'Fatima', 'Peter', 'Anouk', 'Kofi', 'Lisa', 'Ahmed', 'Sanne', 'Mark', 'Juul', 'Mevrouw Bos'],
  old: ['Opa Kees', 'Oma Riet', 'Meneer Bakker', 'Oma Fatma', 'Opa Henk', 'Mevrouw Smit', 'Opa Jan', 'Oma Ans'],
};

/** Anyone can say these. */
const hello: Talk[] = [
  ['Hoi {name}! Wat leuk dat ik je zie.'],
  ['Hallo! Jij bent toch die klimaatkanjer?'],
  ['Goedemorgen! Heb je lekker geslapen?'],
  ['Hé {name}! Waar ga jij naartoe?'],
  ['Dag! Ik ga even een boodschapje doen. Lopend natuurlijk!'],
  ['Hoi! Ik ben op weg naar het park.'],
  ['Hallo! Mooie dag om buiten te zijn, hè?'],
  ['Hoi! Pas goed op bij het oversteken, hoor.'],
  ['Hé, jij bent snel! Ik kan je bijna niet bijhouden.'],
  ['Hallo {name}! Zwaai je even terug?'],
  ['Hoi! Weet jij waar de winkel van oma Tine is? Oh ja, daar!'],
  ['Dag! Ik heb vandaag al tien keer gezwaaid. Dit is elf!'],
];

const jokes: Talk[] = [
  ['Wat zegt het ene stoplicht tegen het andere?', 'Niet kijken, ik ga me omkleden!'],
  ['Wat krijg je als je een koe op de fiets zet?', 'Een melkshake!'],
  ['Wat zegt de ene sneeuwpop tegen de andere?', 'Ruik jij ook wortels?'],
  ['Waarom gaat de zon nooit naar school?', 'Hij is al heel slim. Hij is een groot licht!'],
  ['Wat doet een bij in de sportschool?', 'Zoemba!'],
  ['Waarom ging de tomaat blozen?', 'Hij zag de slasaus!'],
  ['Wat zegt een slak op de rug van een schildpad?', 'Wieeee!'],
  ['Wat is groen en springt door de kamer?', 'Een springerwt!'],
  ['Waarom is een zonnepaneel zo slim?', 'Het heeft altijd een stralend idee!'],
  ['Wat zegt de wind tegen de windmolen?', 'Jij draait er altijd zo leuk omheen!'],
  ['Waarom nam de fiets een dutje?', 'Hij was een beetje band-moe!'],
  ['Wat is het lievelingsvak van een boom?', 'Natuurkunde!'],
  ['Hoe noem je een eend die zingt?', 'Een kwaakzanger!'],
  ['Waarom kan een fiets niet alleen staan?', 'Omdat hij twee-wielerig is!'],
  ['Wat eet een vulkaan het liefst?', 'Lava-spaghetti!'],
  ['Wat zegt de maan tegen de zon?', 'Jij mag overdag, ik mag ’s nachts. Eerlijk delen!'],
  ['Waarom zijn vissen zo slim?', 'Ze zitten altijd in een school!'],
  ['Wat is een pinguïn in de woestijn?', 'Verdwaald!'],
  ['Wat doet een wolk als hij jeuk heeft?', 'Hij gaat lekker regenen. Ahhh!'],
  ['Wat is de lievelingsmuziek van een bloem?', 'Pop! Want dan gaan ze open.'],
  ['Hoe noem je een dinosaurus die slaapt?', 'Een dino-snurkus!'],
  ['Waarom gaat de kip naar de bieb?', 'Om een boek-boek-boek te lenen!'],
];

const tips: Talk[] = [
  ['Wist je dat een boom heel veel vieze lucht schoonmaakt?'],
  ['Ik doe altijd het licht uit als ik een kamer uitga. Dat scheelt stroom!'],
  ['Korte stukjes? Die loop ik gewoon. Lekker in de frisse lucht.'],
  ['Ik neem altijd een tas mee naar de winkel. Geen plastic zakjes!'],
  ['In de stad ben je met de fiets vaak sneller dan met de auto.'],
  ['Kraan dicht tijdens het tandenpoetsen! Dat spaart water.'],
  ['Ik eet graag groente uit de buurt. Die hoeft niet ver te reizen.'],
  ['Een trui aan in plaats van de verwarming hoger. Lekker warm!'],
  ['Kapot speelgoed? Eerst proberen te maken. Dan hoeft er niks nieuws.'],
  ['Wist je dat bijen heel belangrijk zijn? Zonder bijen geen appels!'],
  ['Mijn zonnepanelen maken stroom van de zon. Zelfs als het een beetje bewolkt is.'],
  ['Oude kleren? Die geef ik weg. Dan krijgen ze een tweede leven.'],
  ['Een flesje water kun je steeds opnieuw vullen. Handig hè?'],
  ['Ik zet mijn spelcomputer helemaal uit, niet op stand-by.'],
];

const kind: Talk[] = [
  ['Jij doet het echt goed, kanjer!'],
  ['Ik heb gehoord wat jij allemaal doet. Knap hoor!'],
  ['Dank je wel dat je zo goed voor het eiland zorgt.'],
  ['Weet je wat jij bent? Een echte held!'],
  ['Je bent altijd zo vrolijk. Daar word ik ook blij van.'],
  ['Zonder jou was het hier lang niet zo fijn.'],
];

/** Children say these too. */
const kid: Talk[] = [
  ['Zullen we tikkertje doen? Jij bent hem!', 'Haha, grapje. Ik moet naar huis.'],
  ['Ik heb vandaag een tekening gemaakt van de zon!'],
  ['Ik kan al zonder zijwieltjes fietsen!'],
  ['Weet jij wat mijn lievelingsdier is?', 'Een egel! Die zijn zo schattig.'],
  ['Ik heb een slak gevonden. Ik noem hem Turbo.'],
  ['Mijn juf zegt dat jij heel goed helpt!'],
  ['Ik ga later ook een klimaatkanjer worden!'],
  ['Ik heb vandaag mijn fietsdiploma gehaald!'],
  ['Ik spaar mooie steentjes. Ik heb er al zeventien!'],
  ['Ik kan heel hard rennen. Kijk maar!', 'Oké, misschien een andere keer.'],
  ['Mijn broertje is pas twee. Hij zegt alleen maar: auto!'],
  ['Wil jij mijn vriend zijn? Ja? Joepie!'],
];

/** Grown-ups say these too. */
const adult: Talk[] = [
  ['Ik fiets elke dag naar mijn werk. Heerlijk!'],
  ['Ik heb net verse broodjes gehaald bij de bakker. Ze ruiken zo lekker.'],
  ['Mijn hond wacht thuis. Straks gaan we samen wandelen.'],
  ['Ik werk in de bibliotheek. Kom je eens een boek lenen?'],
  ['Ik heb een moestuin. Mijn tomaten zijn bijna rood!'],
  ['Mijn kinderen willen later net zo worden als jij.'],
  ['Vroeger nam ik overal de auto. Nu loop ik meer. Veel gezelliger!'],
];

/** Grandparents say these too. */
const old: Talk[] = [
  ['Toen ik klein was, fietste iedereen. Mooi dat het terugkomt!'],
  ['Ik loop elke dag een rondje. Dat houdt me jong!'],
  ['Vroeger hadden we niet eens een tv. En toch was het gezellig.'],
  ['Wil je een snoepje? Oh, ik ben ze vergeten. Volgende keer!'],
  ['Mijn kleinkind is net zo oud als jij. Jullie zouden vrienden kunnen zijn.'],
  ['Ik heb vroeger zelf een fiets gemaakt. Van oude onderdelen!'],
  ['Weet je wat het geheim van een lang leven is?', 'Elke dag een appel en een goed humeur!'],
];

/** While the island is still sick. */
const sick: Talk[] = [
  ['Kuch kuch… die smog, hè? Gelukkig ben jij er.'],
  ['Ik hoop dat de lucht snel weer schoon is.'],
  ['Pfff, al die auto’s. Ik loop liever.'],
  ['Ik zie de zon bijna niet door die grijze lucht.'],
];

export const chatter = { names, hello, jokes, tips, kind, kid, adult, old, sick };
