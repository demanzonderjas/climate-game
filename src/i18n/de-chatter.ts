// What people say when you click them: people walking around town, the children at school, and now
// and then the characters with a job too (see Engine.banter). Every entry is one little conversation:
// one line, or two (a joke: the question, then after "Next" the answer).
// There is a lot of it on purpose, so clicking someone again keeps giving something new.
// Short sentences: a child of six should be able to read them. {name} is the player's name.

type Talk = string[];

/** Names for people walking around, by who they are. */
export const names = {
  kid: ['Leo', 'Mia', 'Sam', 'Noah', 'Maya', 'Finn', 'Sara', 'Omar', 'Zoe', 'Amir', 'Lilly', 'Luca', 'Priya', 'Jonas', 'Lena', 'Kenji'],
  adult: ['Herr Schmidt', 'Frau Weber', 'Fatima', 'Peter', 'Anna', 'Kofi', 'Lisa', 'Ahmed', 'Sophie', 'Markus', 'Rosa', 'Frau Braun'],
  old: ['Opa Karl', 'Oma Rosa', 'Herr Bäcker', 'Oma Fatma', 'Opa Heinz', 'Frau Schulz', 'Opa Josef', 'Oma Anni'],
};

/** Anyone can say these. */
const hello: Talk[] = [
  ['Hallo {name}! Schön, dich zu sehen.'],
  ['Hallo! Bist du nicht der Klimaheld?'],
  ['Guten Morgen! Hast du gut geschlafen?'],
  ['Hey {name}! Wohin gehst du?'],
  ['Hallo! Ich gehe zum Laden. Zu Fuß, natürlich!'],
  ['Hallo! Ich bin auf dem Weg zum Park.'],
  ['Hallo! Was für ein schöner Tag zum Draußensein!'],
  ['Hallo! Pass auf, wenn du über die Straße gehst.'],
  ['Wow, du bist schnell! Ich komme kaum mit.'],
  ['Hallo {name}! Winkst du zurück?'],
  ['Hallo! Weißt du, wo Oma Tines Laden ist? Ach ja, da drüben!'],
  ['Hallo! Heute habe ich zehnmal gewinkt. Das ist das elfte Mal!'],
];

const jokes: Talk[] = [
  ['Was sagt eine Ampel zur anderen?', 'Nicht hinschauen, ich wechsle gerade!'],
  ['Was bekommt man, wenn eine Kuh Fahrrad fährt?', 'Einen Milchshake!'],
  ['Was sagt ein Schneemann zum anderen?', 'Riechst du auch Karotten?'],
  ['Warum ging die Sonne nicht zur Schule?', 'Sie hatte schon eine Million Grad!'],
  ['Warum haben Bienen klebrige Haare?', 'Sie benutzen Honigwaben!'],
  ['Warum wurde die Tomate rot?', 'Sie hat das Salatdressing gesehen!'],
  ['Was sagte die Schnecke auf dem Rücken der Schildkröte?', 'Juhuuu!'],
  ['Was ist grün und fährt rauf und runter?', 'Eine Erbse im Aufzug!'],
  ['Warum ist ein Solarpanel so schlau?', 'Es hat immer helle Ideen!'],
  ['Was sagte das Windrad zum Wind?', 'Ich bin dein größter Fan!'],
  ['Warum klingeln Fahrräder mit der Klingel?', 'Weil sie nicht pfeifen können!'],
  ['Was ist das Lieblingsfach eines Baumes?', 'Geome-Baum-trie!'],
  ['Was sagte die Ente, als sie Lippenpflege kaufte?', 'Schreiben Sie es auf meine Rechnung!'],
  ['Warum kann ein Fahrrad nicht alleine stehen?', 'Es ist zweimal müde!'],
  ['Was sagte der Vulkan zu seiner Mama?', 'Ich lava dich!'],
  ['Was sagte der Mond zur Sonne?', 'Du bekommst den Tag, ich die Nacht. Fair ist fair!'],
  ['Warum sind Fische so schlau?', 'Sie sind immer in einer Schule!'],
  ['Wie nennt man einen Pinguin in der Wüste?', 'Verloren!'],
  ['Was trägt eine Wolke unter ihrem Regenmantel?', 'Donnerwäsche!'],
  ['Warum sind Blumen so schläfrig?', 'Sie sind immer im Beet!'],
  ['Wie nennt man einen schlafenden Dinosaurier?', 'Einen Dino-Schnarcher!'],
  ['Warum ging das Huhn in die Bibliothek?', 'Um ein Buch-Buch-Buch zu holen!'],
];

const tips: Talk[] = [
  ['Wusstest du, dass ein Baum viel schmutzige Luft reinigt?'],
  ['Ich mache immer das Licht aus, wenn ich einen Raum verlasse. Das spart Strom!'],
  ['Kurze Wege? Da gehe ich einfach zu Fuß. Schön frische Luft!'],
  ['Ich nehme immer einen Beutel zum Einkaufen mit. Keine Plastiktüten!'],
  ['In der Stadt ist ein Fahrrad oft schneller als ein Auto.'],
  ['Dreh den Wasserhahn zu, während du die Zähne putzt! Das spart Wasser.'],
  ['Ich esse gern Essen aus der Nähe. Es muss nicht weit reisen.'],
  ['Zieh einen Pulli an, statt mehr zu heizen. Schön warm!'],
  ['Spielzeug kaputt? Versuch erst, es zu reparieren. Dann brauchst du kein neues.'],
  ['Wusstest du, dass Bienen sehr wichtig sind? Ohne Bienen keine Äpfel!'],
  ['Meine Solarpanels machen Strom aus Sonne. Auch wenn es ein bisschen bewölkt ist.'],
  ['Alte Kleidung? Die verschenke ich. Dann bekommt sie ein zweites Leben.'],
  ['Eine Trinkflasche kannst du immer wieder auffüllen. Praktisch, oder?'],
  ['Ich schalte meine Spielkonsole ganz aus, nicht auf Standby.'],
];

const kind: Talk[] = [
  ['Du machst das richtig toll, Held!'],
  ['Ich habe gehört, was du alles machst. Super!'],
  ['Danke, dass du so gut auf die Insel aufpasst.'],
  ['Weißt du, was du bist? Ein echter Held!'],
  ['Du bist immer so fröhlich. Das macht mich auch froh.'],
  ['Ohne dich wäre es hier nicht so schön.'],
];

/** Children say these too. */
const kid: Talk[] = [
  ['Sollen wir Fangen spielen? Du bist dran!', 'Haha, war nur Spaß. Ich muss nach Hause.'],
  ['Ich habe heute die Sonne gemalt!'],
  ['Ich kann ohne Stützräder Fahrrad fahren!'],
  ['Weißt du, was mein Lieblingstier ist?', 'Ein Igel! Die sind so süß.'],
  ['Ich habe eine Schnecke gefunden. Ich nenne sie Turbo.'],
  ['Meine Lehrerin sagt, du hilfst ganz viel!'],
  ['Wenn ich groß bin, will ich auch Klimaheld werden!'],
  ['Ich habe heute meine Fahrradprüfung bestanden!'],
  ['Ich sammle schöne Steine. Ich habe schon siebzehn!'],
  ['Ich kann superschnell rennen. Schau!', 'Okay, vielleicht ein andermal.'],
  ['Mein kleiner Bruder ist erst zwei. Er sagt nur: Auto!'],
  ['Wirst du mein Freund? Ja? Hurra!'],
];

/** Grown-ups say these too. */
const adult: Talk[] = [
  ['Ich fahre jeden Tag mit dem Rad zur Arbeit. Ich liebe es!'],
  ['Ich habe gerade frisches Brot vom Bäcker geholt. Es riecht so gut.'],
  ['Mein Hund wartet zu Hause. Gleich gehen wir spazieren.'],
  ['Ich arbeite in der Bücherei. Kommst du ein Buch ausleihen?'],
  ['Ich habe einen Gemüsegarten. Meine Tomaten sind fast rot!'],
  ['Meine Kinder wollen später so sein wie du.'],
  ['Früher bin ich überallhin gefahren. Jetzt gehe ich mehr zu Fuß. Das macht viel mehr Spaß!'],
];

/** Grandparents say these too. */
const old: Talk[] = [
  ['Als ich klein war, sind alle Rad gefahren. Ich freue mich, dass es wiederkommt!'],
  ['Ich gehe jeden Tag ein Stückchen spazieren. Das hält jung!'],
  ['Wir hatten damals nicht mal einen Fernseher. Und wir hatten trotzdem Spaß.'],
  ['Möchtest du ein Bonbon? Ach, ich habe sie vergessen. Nächstes Mal!'],
  ['Mein Enkelkind ist so alt wie du. Ihr könntet Freunde werden.'],
  ['Ich habe einmal mein eigenes Fahrrad gebaut. Aus alten Teilen!'],
  ['Kennst du das Geheimnis für ein langes Leben?', 'Ein Apfel am Tag und ein breites Lächeln!'],
];

/** While the island is still sick. */
const sick: Talk[] = [
  ['Hust, hust … dieser Smog! Gut, dass du da bist.'],
  ['Hoffentlich ist die Luft bald wieder sauber.'],
  ['Puh, all die Autos. Ich gehe lieber zu Fuß.'],
  ['Durch den grauen Himmel sehe ich die Sonne kaum.'],
];

export const chatter = { names, hello, jokes, tips, kind, kid, adult, old, sick };
