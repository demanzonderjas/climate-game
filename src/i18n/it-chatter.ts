// What people say when you click them: people walking around town, the children at school, and now
// and then the characters with a job too (see Engine.banter). Every entry is one little conversation:
// one line, or two (a joke: the question, then after "Next" the answer).
// There is a lot of it on purpose, so clicking someone again keeps giving something new.
// Short sentences: a child of six should be able to read them. {name} is the player's name.

type Talk = string[];

/** Names for people walking around, by who they are. */
export const names = {
  kid: ['Leo', 'Mia', 'Sam', 'Noah', 'Maya', 'Finn', 'Sara', 'Omar', 'Zoe', 'Amir', 'Lily', 'Luca', 'Priya', 'Jesse', 'Elena', 'Kenji'],
  adult: ['Signor Rossi', 'Signora Conti', 'Fatima', 'Pietro', 'Anna', 'Kofi', 'Lisa', 'Ahmed', 'Sofia', 'Marco', 'Rosa', 'Signora Bruni'],
  old: ['Nonno Carlo', 'Nonna Rosa', 'Signor Fornaio', 'Nonna Fatma', 'Nonno Enrico', 'Signora Smith', 'Nonno Dario', 'Nonna Anna'],
};

/** Anyone can say these. */
const hello: Talk[] = [
  ['Ciao {name}! Che bello vederti.'],
  ['Ciao! Ma tu non sei quell’eroe del clima?'],
  ['Buongiorno! Hai dormito bene?'],
  ['Ehi {name}! Dove vai?'],
  ['Ciao! Vado al negozio. A piedi, ovvio!'],
  ['Ciao! Sto andando al parco.'],
  ['Ciao! Che bella giornata per stare fuori!'],
  ['Ciao! Fai attenzione quando attraversi la strada.'],
  ['Wow, sei veloce! Faccio fatica a starti dietro.'],
  ['Ciao {name}! Mi saluti anche tu?'],
  ['Ciao! Sai dov’è il negozio di Nonna Tina? Ah sì, è laggiù!'],
  ['Ciao! Oggi ho salutato dieci volte. Questa è l’undicesima!'],
];

const jokes: Talk[] = [
  ['Cosa ha detto un semaforo all’altro?', 'Non guardare, sto cambiando!'],
  ['Cosa ottieni se una mucca va in bici?', 'Un frullato!'],
  ['Cosa ha detto un pupazzo di neve all’altro?', 'Senti anche tu odore di carote?'],
  ['Perché il sole non è andato a scuola?', 'Aveva già un milione di gradi!'],
  ['Perché le api hanno i capelli appiccicosi?', 'Usano i favi!'],
  ['Perché il pomodoro è diventato rosso?', 'Ha visto il condimento dell’insalata!'],
  ['Cosa ha detto la lumaca sul dorso della tartaruga?', 'Uiii!'],
  ['Cos’è verde e va su e giù?', 'Un pisello in ascensore!'],
  ['Perché un pannello solare è così intelligente?', 'Ha sempre idee brillanti!'],
  ['Cosa ha detto la turbina eolica al vento?', 'Sono il tuo più grande tifoso!'],
  ['Perché le bici suonano il campanello?', 'Perché non sanno fischiare!'],
  ['Qual è la materia preferita di un albero?', 'La geome-tria… la geome-albero!'],
  ['Cosa ha detto l’anatra quando ha comprato il burrocacao?', 'Mettilo sul mio conto… sul mio becco!'],
  ['Perché una bici non sta in piedi da sola?', 'È troppo stanca… ha due ruote!'],
  ['Cosa ha detto il vulcano alla mamma?', 'Ti lava-voglio bene!'],
  ['Cosa ha detto la luna al sole?', 'Tu hai il giorno, io la notte. Giusto è giusto!'],
  ['Perché i pesci sono così intelligenti?', 'Stanno sempre in banco!'],
  ['Come chiami un pinguino nel deserto?', 'Perso!'],
  ['Cosa porta una nuvola sotto l’impermeabile?', 'La biancheria tuonante!'],
  ['Perché i fiori hanno sempre sonno?', 'Stanno sempre in un’aiuola… a letto!'],
  ['Come chiami un dinosauro che dorme?', 'Un dino-russa!'],
  ['Perché la gallina è andata in biblioteca?', 'Per prendere un libro-co-co-co!'],
];

const tips: Talk[] = [
  ['Sapevi che un albero pulisce tantissima aria sporca?'],
  ['Spengo sempre la luce quando esco da una stanza. Così risparmio energia!'],
  ['Brevi tragitti? Vado a piedi. Che bell’aria fresca!'],
  ['Porto sempre una borsa al negozio. Niente sacchetti di plastica!'],
  ['In città la bici è spesso più veloce dell’auto.'],
  ['Chiudi il rubinetto mentre ti lavi i denti! Così risparmi acqua.'],
  ['Mi piace mangiare cibo che viene da vicino. Non deve fare un lungo viaggio.'],
  ['Metto un maglione, non più riscaldamento. Bello caldo!'],
  ['Un giocattolo rotto? Prova prima a ripararlo. Così non ne serve uno nuovo.'],
  ['Sapevi che le api sono importantissime? Senza api, niente mele!'],
  ['I miei pannelli solari fanno energia dal sole. Anche quando è un po’ nuvoloso.'],
  ['Vestiti vecchi? Li regalo. Così hanno una seconda vita.'],
  ['Puoi riempire una borraccia ancora e ancora. Comodo, vero?'],
  ['Spengo la console del tutto, non la lascio in standby.'],
];

const kind: Talk[] = [
  ['Stai andando proprio bene, eroe!'],
  ['Ho sentito di tutte le cose che fai. Bravo!'],
  ['Grazie di prenderti cura dell’isola.'],
  ['Sai cosa sei? Un vero eroe!'],
  ['Sei sempre così allegro. Rende felice anche me.'],
  ['Senza di te non sarebbe così bello qui.'],
];

/** Children say these too. */
const kid: Talk[] = [
  ['Giochiamo a prenderci? Tocca a te!', 'Ahah, scherzavo. Devo andare a casa.'],
  ['Oggi ho fatto un disegno del sole!'],
  ['So andare in bici senza rotelle!'],
  ['Sai qual è il mio animale preferito?', 'Il riccio! Sono così carini.'],
  ['Ho trovato una lumaca. La chiamo Turbo.'],
  ['La mia maestra dice che aiuti tanto!'],
  ['Da grande voglio essere anch’io un eroe del clima!'],
  ['Oggi ho passato l’esame di sicurezza in bici!'],
  ['Colleziono sassi belli. Ne ho già diciassette!'],
  ['So correre velocissimo. Guarda!', 'Va bene, forse un’altra volta.'],
  ['Il mio fratellino ha solo due anni. Dice solo: auto!'],
  ['Vuoi essere mio amico? Sì? Evviva!'],
];

/** Grown-ups say these too. */
const adult: Talk[] = [
  ['Vado al lavoro in bici ogni giorno. Mi piace tanto!'],
  ['Ho appena preso il pane fresco dal fornaio. Che buon profumo.'],
  ['Il mio cane mi aspetta a casa. Presto andiamo a fare una passeggiata.'],
  ['Lavoro in biblioteca. Vieni a prendere un libro?'],
  ['Ho un orto. I miei pomodori sono quasi rossi!'],
  ['I miei figli da grandi vogliono essere proprio come te.'],
  ['Prima andavo in macchina dappertutto. Adesso cammino di più. È molto più divertente!'],
];

/** Grandparents say these too. */
const old: Talk[] = [
  ['Quando ero piccolo, andavano tutti in bici. Sono contento che stia tornando!'],
  ['Faccio una passeggiatina ogni giorno. Mi tiene giovane!'],
  ['Allora non avevamo nemmeno la TV. E ci divertivamo lo stesso.'],
  ['Vuoi una caramella? Ah, le ho dimenticate. La prossima volta!'],
  ['Mio nipote ha la tua stessa età. Potreste diventare amici.'],
  ['Una volta mi sono costruito da solo una bici. Con pezzi vecchi!'],
  ['Sai il segreto per vivere a lungo?', 'Una mela al giorno e un grande sorriso!'],
];

/** While the island is still sick. */
const sick: Talk[] = [
  ['Cof, cof… questo smog! Per fortuna ci sei tu.'],
  ['Spero che l’aria torni presto pulita.'],
  ['Uff, tutte queste auto. Preferisco camminare.'],
  ['Faccio fatica a vedere il sole attraverso questo cielo grigio.'],
];

export const chatter = { names, hello, jokes, tips, kind, kid, adult, old, sick };
