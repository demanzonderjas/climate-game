import type { RainText } from '../../world/water/rainText';

// French: catch the rain: the gutter run, rain barrels, the sedum roof, watering from what you saved.
// Short sentences: a child of six should be able to read them. Keep nl-rain.ts and fr-rain.ts in step.

const text: RainText = {
  job: {
    title: 'Récupère la pluie',
    intro: ['La pluie des toits part tout droit dans l’égout. Quel gâchis !', 'Récupère-la dans des [[regenton]] tonneaux, chez trois maisons.'],
    done: ['Les jardins ont eu l’eau de tes tonneaux !', 'Garder la pluie pour les jours secs, c’est malin.'],
    steps: [
      'Pose la gouttière jusqu’au [[regenton]] tonneau de pluie chez trois maisons ({n} sur {of})',
      'Pose des [[sedummat]] tapis de sédum sur le toit de l’abri à vélos ({n} sur {of})',
      'Laisse la pluie remplir les tonneaux',
      'Arrose les jardins secs avec tes tonneaux ({n} sur {of})',
    ],
    labels: ['Poser la gouttière', 'Poser sur le toit', 'Regarder', 'Arroser'],
  },
  labels: {
    gutter: 'Poser la gouttière',
    gutterAgain: 'Voir la gouttière',
    mat: 'Prendre un tapis',
    roof: 'Poser sur le toit',
    fill: 'Remplir l’arrosoir',
    water: 'Arroser',
  },
  hints: {
    barrelIn: 'Le tonneau est en place ! Regarde-le se remplir.',
    matTaken: 'Apporte le [[sedummat]] tapis de sédum à l’abri à vélos.',
    needMat: 'Prends un [[sedummat]] tapis de sédum sur la pile.',
    roofMore: 'Déroulé ! Encore {n}.',
    roofDone: 'Le toit est vert ! Il boit la pluie.',
    rainComes: 'Voilà la pluie. Les tonneaux se remplissent !',
    dryComes: 'Maintenant, il fait chaud et sec. Regarde les jardins !',
    thirsty: 'Les jardins sont secs ! Remplis l’[[watering-can]] arrosoir à un tonneau.',
    filled: 'Apporte l’eau à un jardin sec.',
    needCan: 'Remplis d’abord l’[[watering-can]] arrosoir à un tonneau.',
    empty: 'Ce tonneau est vide. Essaie un autre.',
    allEmpty: 'Tous les tonneaux sont vides. Attends la pluie.',
    wateredMore: 'Le jardin boit ! Encore {n}.',
    wateredAll: 'Tous les jardins ont de l’eau. Grâce à ta pluie !',
  },
  gutter: {
    title: 'Le chemin des gouttières',
    back: 'Retour',
    intro: [
      'L’eau de pluie tombe tout droit dans l’égout. Fais glisser des gouttières sur le mur. L’eau doit aller dans le tonneau. Et le trop-plein doit aller au jardin !',
      'Ici, le tonneau est loin. Il te faut plus de gouttières. Attention : l’eau ne coule que vers le bas.',
      'Le petit toit envoie l’eau du mauvais côté. Amène-la au tonneau avec des gouttières. Et ensuite au jardin !',
    ],
    test: 'Faire pleuvoir',
    build: 'Continuer',
    done: 'Fini',
    running: 'Voilà la pluie. Regarde où va l’eau !',
    drain: 'Regarde : l’eau tombe tout droit dans l’égout et elle est perdue. Accroche des gouttières pour la récupérer !',
    street: 'Splash ! L’eau tombe dans la rue. Elle doit aller dans le tonneau. Regarde où elle tombe de la gouttière.',
    past: 'Le jardin a de l’eau, mais le tonneau reste vide. Tu n’as rien pour les jours secs.',
    spill: 'Le tonneau est plein et déborde dans la rue. Amène cette eau au jardin avec une gouttière.',
    right: 'Bravo ! L’eau coule dans le tonneau. Et le trop-plein, le jardin le boit.',
    way: 'Regarde, les places jaunes montrent le chemin. Les gouttières vont là.',
    noFit: 'Cette gouttière ne peut pas aller là. Trouve une place libre sur le mur.',
    barrel: 'tonneau',
    garden: 'jardin',
    tray: 'Gouttières',
  },
};

export default text;
