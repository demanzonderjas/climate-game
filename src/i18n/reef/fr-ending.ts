import type { JobText } from '../../world/isles/types';
import type { EndingText } from '../../world/reef/ending';

// The texts of job telling (French; Dutch is the source: nl-ending.ts).

export const jobs: Record<string, JobText> = {
  telling: {
    title: 'Le grand comptage',
    intro: ['Tu te souviens combien d’animaux tu as comptés au bord du récif ?', 'Plonge encore une fois là-bas et recompte !'],
    done: ['Tu as compté deux fois. Le récif va mieux grâce à tout le monde !', 'Merci, héros du climat !'],
    steps: ['Plonge au bord du récif et recompte', 'Fais les barres sur le tableau de Lani', 'Donne à chaque île une [[taartpunt]] part de gâteau ({n} sur {of})', 'Fais la fête avec Bo'],
    labels: ['Compter', 'Tableau', 'Gâteau', 'Fête'],
  },
};

export const text: EndingText = {
  labels: { board: 'Tableau de comptage', slice: 'Part de gâteau', greet: 'Gâteau pour {who}', party: 'Disco !', discoOff: 'Disco éteinte', discoOn: 'Disco allumée' },
  hints: {
    counted: 'Compté ! Porte l’[[duiklei]] ardoise à Lani.',
    boardDone: 'Quelle différence ! Regarde, un bateau arrive.',
    boat: 'Des gens de toutes les îles arrivent. Il y a du gâteau !',
    toBo: 'Touche Bo pour la fête !',
    toCake: 'Prends une [[taartpunt]] part de gâteau et porte-la sur une île.',
    giveSlice: 'Donne-la à une île qui n’a pas encore de gâteau.',
    toLab: 'Va voir Lani dans le labo du récif.',
    toBeach: 'Des visiteurs arrivent ! Va au ponton.',
  },
  hello: {
    kanjer: 'Miam, du gâteau ! Nous venons de l’Île des Héros !',
    stad: 'Merci ! Nous venons de l’Île de la Ville !',
    boer: 'Délicieux ! Nous venons de l’Île de la Ferme !',
    ijs: 'Miam ! Nous venons de l’Île de Glace !',
    water: 'Merci ! Nous venons de Waterland !',
  },
  told: {
    kanjer: 'Sam : Nous avons planté des arbres et la centrale à charbon s’est arrêtée. Moins de CO₂, donc moins de chaleur pour la mer.',
    stad: 'Mo : Sur l’Île de la Ville, nous faisons du vélo et le soleil nous donne de l’électricité. Ça garde la terre et la mer moins chaudes.',
    boer: 'Bruno : Nous mangeons nos propres légumes et moins de viande. Et il n’y a plus de poison qui coule dans la mer.',
    ijs: 'Nora : Nous mesurons la glace. Moins de chaleur : elle fond moins et la mer monte moins.',
    water: 'Jade : Nous récupérons la pluie et gardons l’eau propre. L’eau propre fait du bien à la mer.',
  },
  board: {
    title: 'Le tableau de comptage de Lani',
    back: 'Fini',
    first: 'Avant',
    now: 'Maintenant',
    how: 'Regarde l’ardoise. Pour chaque animal, glisse des blocs sur la barre « Maintenant ».',
    tooMany: 'Tu n’en as pas compté autant. Regarde encore l’ardoise.',
    built: '{n} {a}. Comme sur l’ardoise !',
    allBuilt: 'Toutes les barres sont sur le tableau !',
    most: 'Quel animal est revenu le plus ? Touche-le.',
    mostWrong: 'Regarde la différence entre les deux barres.',
    mostRight: 'Oui ! Ce sont les {a} qui sont le plus revenus.',
    newKinds: 'Quels animaux n’étaient pas là la première fois ? Touche-les tous.',
    newWrong: 'Cet animal était déjà là la première fois.',
    newRight: 'Bravo ! Ces animaux sont de retour, parce que le récif va mieux.',
    sum: 'La première fois, tu as compté {a} animaux. Maintenant {b}. Combien de plus ça fait ?',
    sumWrong: 'Compte de {a} jusqu’à {b}.',
    sumRight: 'Oui, {n} animaux de plus !',
    why: 'Compter montre ce qui a changé. Et ça a changé grâce à tout le monde ensemble : moins de saleté ici, et moins de chaleur grâce à toutes les îles.',
    done: 'Fini',
  },
  names: {
    'vis-zij': 'poissons du récif',
    clownvis: 'poissons-clowns',
    papegaaivis: 'poissons-perroquets',
    'schildpad-zij': 'tortues',
    zeepaardje: 'hippocampes',
    rog: 'raies',
    octopus: 'pieuvres',
  },
};
