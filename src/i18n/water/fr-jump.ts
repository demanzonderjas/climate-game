import type { JumpText } from '../../world/water/jumpText';

// French: the pole-jump game (fierljeppen) over the ditches: open at all times, not a job.
// Short sentences: a child of six should be able to read them. Keep nl-jump.ts and fr-jump.ts in step.

const text: JumpText = {
  job: {
    title: 'Saut à la perche',
    intro: ['Prends une longue perche au râtelier [[jump-paal]] près du fossé.', 'Saute par-dessus la tranchée, puis par-dessus le fossé !'],
    done: [
      'Passé au sec ! C’est comme ça que les fermiers rejoignaient leurs vaches.',
      'L’île sait-elle gérer l’eau ? Alors les fossés deviennent plus étroits.',
    ],
    steps: ['Saute la tranchée', 'Saute le fossé. Maintenant tu grimpes toi-même !'],
    labels: ['Sauter le fossé'],
  },
  labels: { go: 'Sauter le fossé' },
  hints: {},
  game: {
    title: 'Saut à la perche',
    back: 'Retour',
    story: [
      'En Frise, on saute par-dessus les fossés. Avec une longue perche !',
      'Il y a longtemps, les fermiers le faisaient pour aller voir leurs vaches. Un pont était souvent loin.',
      'Maintenant c’est un sport. Il s’appelle fierljeppen. En frison, ça veut dire : saut lointain.',
    ],
    toCourses: 'Je veux sauter !',
    courses: ['La tranchée', 'Le fossé', 'Deux fossés', 'Trois fossés', 'Le large canal'],
    row: { one: '1 fossé', many: '{n} fossés à la suite' },
    locked: 'Saute d’abord le fossé d’avant.',
    isle: {
      sick: 'Les fossés sont larges. Les berges sont glissantes !',
      mid: 'Les fossés deviennent plus étroits.',
      well: 'Des fossés étroits. Super pour sauter !',
    },
    how: {
      run: 'Touche Cours vite. Perche sur la planche.',
      climb: 'Grimpe haut.',
      auto: 'La montée se fait toute seule.',
      let: 'Lâche au vert.',
    },
    keys: 'Flèche du haut : courir et grimper. Espace : perche et lâcher.',
    start: 'Commencer',
    buttons: { run: 'Cours !', plant: 'Perche !', wait: 'Attends...', let: 'Lâche !', climb: 'Grimpe !', again: 'Encore !', next: 'Continuer !' },
    ditch: 'Fossé {n} sur {of}',
    best: 'Record : {m} mètres',
    decimal: ',',
    flag: '{m} m',
    pops: {
      early: 'Trop tôt ! Ta perche est coincée.',
      plant: ['Perche plantée !', 'Bien planté !', 'Pile au bord !'],
      top: 'Tout en haut !',
      over: 'Maintenant tu peux lâcher !',
      wait: 'Pas encore. D’abord passe le sommet.',
      land: '{m} mètres !',
      flop: 'Plouf ! {m} mètres.',
      record: 'Nouveau record !',
      splash: ['Splash !', 'Trempé !', 'Splash ! Froid !'],
      now: 'Maintenant !',
    },
    why: {
      plant: 'Perche trop tôt. Elle s’est coincée dans l’herbe. Attends d’être sur la planche.',
      edge: 'Tu as couru dans le fossé. Appuie sur Perche quand tu es sur la planche.',
      early: 'Tu as lâché trop tôt. Attends que la croix soit verte.',
      low: 'Tu n’étais pas assez haut. Grimpe plus haut, et tu iras plus loin.',
      slip: 'Glissant ! Tu as glissé sur la boue. Saute au-delà.',
    },
    help: 'Regarde le bouton. Il devient vert quand le moment est bon.',
    result: {
      win: 'Tu as traversé !',
      dry: 'Traversé au sec ! Le sabot d’or est à toi.',
      wet: { one: 'Mouillé 1 fois. Ça fait partie du jeu !', many: 'Mouillé {n} fois. Ça fait partie du jeu !' },
      line: 'Fossé {n} : {m} mètres',
      record: 'Nouveau record !',
      tip: 'Aide l’île avec l’eau. Alors les fossés deviennent plus étroits et les berges plus solides.',
      all: 'Tu as sauté tous les fossés du Pays de l’Eau !',
      again: 'Encore une fois',
      next: 'Suivant',
      done: 'Terminé',
    },
  },
};

export default text;
