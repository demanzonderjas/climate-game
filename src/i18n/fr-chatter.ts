// What people say when you click them: people walking around town, the children at school, and now
// and then the characters with a job too (see Engine.banter). Every entry is one little conversation:
// one line, or two (a joke: the question, then after "Next" the answer).
// There is a lot of it on purpose, so clicking someone again keeps giving something new.
// Short sentences: a child of six should be able to read them. {name} is the player's name.

type Talk = string[];

/** Names for people walking around, by who they are. */
export const names = {
  kid: ['Léo', 'Mia', 'Sam', 'Noé', 'Maya', 'Gabin', 'Sara', 'Omar', 'Zoé', 'Amir', 'Lily', 'Lucas', 'Priya', 'Hugo', 'Inès', 'Kenji'],
  adult: ['M. Dupont', 'Mme Martin', 'Fatima', 'Pierre', 'Anna', 'Kofi', 'Lisa', 'Ahmed', 'Sophie', 'Marc', 'Rosa', 'Mme Durand'],
  old: ['Papi Ken', 'Mamie Rose', 'M. Boulanger', 'Mamie Fatma', 'Papi Henri', 'Mme Petit', 'Papi Joseph', 'Mamie Annie'],
};

/** Anyone can say these. */
const hello: Talk[] = [
  ['Salut {name} ! Quel plaisir de te voir.'],
  ['Bonjour ! Tu n’es pas ce héros du climat ?'],
  ['Bonjour ! Tu as bien dormi ?'],
  ['Hé {name} ! Tu vas où ?'],
  ['Salut ! Je vais au magasin. À pied, bien sûr !'],
  ['Salut ! Je vais au parc.'],
  ['Bonjour ! Quelle belle journée pour sortir !'],
  ['Salut ! Fais bien attention quand tu traverses la rue.'],
  ['Oh là là, tu es rapide ! J’ai du mal à te suivre.'],
  ['Bonjour {name} ! Tu me fais un petit coucou ?'],
  ['Salut ! Tu sais où est le magasin de Mamie Jeanne ? Ah oui, là-bas !'],
  ['Salut ! J’ai fait coucou dix fois aujourd’hui. Et là, c’est onze !'],
];

const jokes: Talk[] = [
  ['Que dit un feu rouge à l’autre ?', 'Ne regarde pas, je change !'],
  ['Qu’est-ce qu’on obtient quand une vache fait du vélo ?', 'Un milk-shake !'],
  ['Que dit un bonhomme de neige à l’autre ?', 'Tu sens la carotte, toi aussi ?'],
  ['Pourquoi le soleil ne va pas à l’école ?', 'Il a déjà un million de degrés !'],
  ['Pourquoi les abeilles ont les cheveux collants ?', 'Elles se peignent avec des rayons de miel !'],
  ['Pourquoi la tomate est rouge ?', 'Elle a vu la vinaigrette !'],
  ['Que dit l’escargot sur le dos de la tortue ?', 'Youhou, ça va vite !'],
  ['Qu’est-ce qui est vert et qui monte et descend ?', 'Un petit pois dans un ascenseur !'],
  ['Pourquoi un panneau solaire est si malin ?', 'Il a toujours de brillantes idées !'],
  ['Que dit l’éolienne au vent ?', 'Je suis ta plus grande fan !'],
  ['Pourquoi les vélos font dring dring ?', 'Parce qu’ils ne savent pas siffler !'],
  ['Quelle est la matière préférée de l’arbre ?', 'La géo-métr-arbre !'],
  ['Que dit le canard quand il achète du baume à lèvres ?', 'Mettez-le sur mon bec !'],
  ['Pourquoi un vélo ne tient pas debout tout seul ?', 'Il est deux-tiré !'],
  ['Que dit le volcan à sa maman ?', 'Je te lave… euh, je te lave-aime !'],
  ['Que dit la lune au soleil ?', 'Toi, tu as le jour, moi, la nuit. C’est juste !'],
  ['Pourquoi les poissons sont si malins ?', 'Ils vont toujours en banc de classe !'],
  ['Comment appelle-t-on un pingouin dans le désert ?', 'Perdu !'],
  ['Que porte un nuage sous son imperméable ?', 'Un petit tonnerre-slip !'],
  ['Pourquoi les fleurs sont si endormies ?', 'Elles sont toujours dans leur lit de fleurs !'],
  ['Comment appelle-t-on un dinosaure qui dort ?', 'Un dino-ronfle !'],
  ['Pourquoi la poule va à la bibliothèque ?', 'Pour emprunter un livre, cot cot cot !'],
];

const tips: Talk[] = [
  ['Tu savais qu’un arbre nettoie beaucoup d’air sale ?'],
  ['J’éteins toujours la lumière en sortant d’une pièce. Ça économise de l’électricité !'],
  ['Un petit trajet ? Je marche, tout simplement. Quel bon air frais !'],
  ['J’emporte toujours un sac au magasin. Pas de sacs en plastique !'],
  ['En ville, le vélo va souvent plus vite que la voiture.'],
  ['Ferme le robinet quand tu te brosses les dents ! Ça économise l’eau.'],
  ['J’aime manger des aliments de près d’ici. Ils n’ont pas besoin de voyager loin.'],
  ['Mets un pull plutôt que de monter le chauffage. Bien au chaud !'],
  ['Un jouet cassé ? Essaie d’abord de le réparer. Pas besoin d’en acheter un neuf.'],
  ['Tu savais que les abeilles sont très importantes ? Sans abeilles, pas de pommes !'],
  ['Mes panneaux solaires font de l’électricité avec le soleil. Même quand il y a un peu de nuages.'],
  ['De vieux vêtements ? Je les donne. Comme ça, ils ont une deuxième vie.'],
  ['Tu peux remplir une gourde encore et encore. Pratique, non ?'],
  ['J’éteins complètement ma console, je ne la laisse pas en veille.'],
];

const kind: Talk[] = [
  ['Tu t’en sors vraiment bien, héros !'],
  ['J’ai entendu parler de tout ce que tu fais. Bravo !'],
  ['Merci de bien t’occuper de l’île.'],
  ['Tu sais ce que tu es ? Un vrai héros !'],
  ['Tu es toujours si joyeux. Ça me rend heureux aussi.'],
  ['Sans toi, ce ne serait pas aussi bien ici.'],
];

/** Children say these too. */
const kid: Talk[] = [
  ['On joue à chat ? C’est toi le chat !', 'Haha, je rigole. Je dois rentrer à la maison.'],
  ['J’ai fait un dessin du soleil aujourd’hui !'],
  ['Je sais faire du vélo sans petites roues !'],
  ['Tu sais quel est mon animal préféré ?', 'Le hérisson ! Il est trop mignon.'],
  ['J’ai trouvé un escargot. Je l’appelle Turbo.'],
  ['Ma maîtresse dit que tu aides beaucoup !'],
  ['Quand je serai grand, je serai un héros du climat aussi !'],
  ['J’ai réussi mon examen de vélo aujourd’hui !'],
  ['Je collectionne les jolis cailloux. J’en ai déjà dix-sept !'],
  ['Je cours super vite. Regarde !', 'Bon, peut-être une autre fois.'],
  ['Mon petit frère n’a que deux ans. Il dit seulement : voiture !'],
  ['Tu veux être mon ami ? Oui ? Hourra !'],
];

/** Grown-ups say these too. */
const adult: Talk[] = [
  ['Je vais au travail à vélo tous les jours. J’adore ça !'],
  ['Je viens d’acheter du pain frais à la boulangerie. Ça sent tellement bon.'],
  ['Mon chien m’attend à la maison. On va bientôt aller se promener.'],
  ['Je travaille à la bibliothèque. Tu viens emprunter un livre ?'],
  ['J’ai un potager. Mes tomates sont presque rouges !'],
  ['Mes enfants veulent être comme toi quand ils seront grands.'],
  ['Avant, j’allais partout en voiture. Maintenant, je marche plus. C’est bien plus agréable !'],
];

/** Grandparents say these too. */
const old: Talk[] = [
  ['Quand j’étais petit, tout le monde roulait à vélo. Je suis content que ça revienne !'],
  ['Je fais une petite promenade tous les jours. Ça me garde jeune !'],
  ['On n’avait même pas la télé, à l’époque. Et on s’amusait quand même.'],
  ['Tu veux un bonbon ? Oh, je les ai oubliés. La prochaine fois !'],
  ['Mon petit-fils a ton âge. Vous pourriez être amis.'],
  ['Un jour, j’ai construit mon propre vélo. Avec de vieilles pièces !'],
  ['Tu connais le secret d’une longue vie ?', 'Une pomme par jour et un grand sourire !'],
];

/** While the island is still sick. */
const sick: Talk[] = [
  ['Atchoum, toux, toux… ce smog ! Heureusement que tu es là.'],
  ['J’espère que l’air sera bientôt propre à nouveau.'],
  ['Pfff, toutes ces voitures. Je préfère marcher.'],
  ['Je vois à peine le soleil à travers ce ciel gris.'],
];

export const chatter = { names, hello, jokes, tips, kind, kid, adult, old, sick };
