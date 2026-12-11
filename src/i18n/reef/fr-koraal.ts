import type { IsleText, JobText } from '../../world/isles/types';
import type { ReefText } from '../../world/reef/types';
import * as Plastic from './fr-plastic';
import * as Clear from './fr-clear';
import * as Warm from './fr-warm';
import * as Coast from './fr-coast';
import * as Turtle from './fr-turtle';
import * as Jelly from './fr-jelly';
import * as Ending from './fr-ending';

// The Coral Sea as it is being rebuilt (docs/koraalzee-plan.md). Dutch is the source: nl-koraal.ts.

export const intro: IsleText['intro'] = [
  'Bienvenue dans la mer de Corail, {name} !',
  'Sous l’eau se trouve un récif de corail. Il y vit plein, plein de poissons.',
  'Mais la mer est malade. Il y flotte du plastique, et de vieux filets.',
  'Et l’eau est trop chaude. Ça rend le corail tout blanc.',
  'La saleté et la chaleur : deux problèmes. On va s’occuper des deux !',
];

export const finish: IsleText['finish'] = {
  title: 'Toutes les îles sont en bonne santé !',
  body: 'Le récif est de nouveau vivant, et toutes les îles sont en bonne santé. Avec tout le monde, tu as aidé la Terre, {name}. Merci, héros du climat !',
};

export const jobs: Record<string, JobText> = {
  snorkel: {
    title: 'Snorkeling au récif',
    intro: ['Kai a du matériel de plongée pour toi. Il est sur le [[duikrek]] râtelier.', 'Après, tu peux nager et plonger au récif !'],
    done: ['Tu as compté les animaux du récif !', 'Le corail est un animal. Le corail blanc est malade.'],
    steps: ['Prends ton matériel de plongée sur le [[duikrek]] râtelier', 'Plonge aux [[duikboei]] bouées du parcours de snorkeling ({n} sur {of})', 'Compte les animaux au bord du récif'],
    labels: ['Prendre', 'Plonger', 'Compter'],
  },
  netten: {
    title: 'Adieu les vieux filets',
    intro: ['De vieux filets de pêche dérivent dans l’eau. Des animaux s’y retrouvent pris !', 'Va chercher les [[netschaar]] ciseaux à filet sur le râtelier de Kai.'],
    done: ['Tous les animaux sont libres et les filets sont sortis de la mer !', 'Un filet perdu continue de piéger.'],
    steps: ['Va chercher les [[netschaar]] ciseaux à filet sur le râtelier', 'Libère les animaux en coupant ({n} sur {of})', 'Remorque les filets jusqu’au port avec le [[kano]] canoë ({n} sur {of})'],
    labels: ['Prendre', 'Couper', 'Peser'],
  },
  ...Plastic.jobs,
  ...Clear.jobs,
  ...Warm.jobs,
  ...Coast.jobs,
  ...Turtle.jobs,
  ...Jelly.jobs,
  ...Ending.jobs,
};

export const reef: ReefText = {
  labels: {
    gear: 'Matériel de plongée',
    board: 'Monter',
    out: 'Descendre',
    jumpIn: 'Sauter',
    dive: 'Plonger',
    scissors: 'Ciseaux à filet',
    cut: 'Libérer',
    hook: 'Accrocher',
    weigh: 'Peser',
  },
  hints: {
    gearOn: 'Le masque est mis ! Entre dans le lagon.',
    noShore: 'Pagaie jusqu’à la rive pour descendre.',
    trailLeft: 'Trouvé ! Encore {n} bouées.',
    trailDone: 'Fini ! Maintenant, plonge à la [[duikboei]] bouée au bord du récif.',
    firstCount: 'Lani note ton comptage.',
    scissors: 'Libère les animaux en coupant !',
    needScissors: 'Va chercher les [[netschaar]] ciseaux à filet sur le râtelier de Kai.',
    hooked: 'Pagaie jusqu’au port !',
    harbourCloser: 'Pagaie plus près de la jetée.',
    netsLeft: 'Pesé ! Encore {n} filets.',
    netsDone: 'Tous les filets sont sortis de l’eau !',
    animalsLeft: 'Libre ! Encore {n}.',
    animalsDone: 'Tous les animaux sont libres !',
    deepNet: 'Un animal est pris ici. Plonge et libère-le !',
    toCanoe: 'Va chercher les filets avec le [[kano]] canoë.',
    netHeavy: 'Trop lourd ! Remorque-le avec le [[kano]] canoë.',
  },
  dive: {
    up: 'Remonter',
    air: 'Air',
    airOut: 'Tu n’as presque plus d’air ! Remonte.',
    find: 'Un animal se cache ici. Nage autour et trouve-le !',
    count: 'Compte tous les animaux. Touche chaque animal une seule fois.',
    nets: 'Un animal est pris dans un filet ici. Nage jusqu’à lui et touche-le.',
    look: 'Regarde un peu autour du récif.',
    closer: 'Nage d’abord un peu plus près.',
    noScissors: 'Tu n’as pas les ciseaux à filet avec toi. Ils sont sur le râtelier de Kai.',
    next: 'Trouvé ! Remonte et nage jusqu’à la bouée suivante.',
    onward: 'En avant',
    slate: 'L’ardoise de Lani',
    counted: 'Fini ! Tu as compté {n} animaux. Remonte.',
    freed: 'Libre ! Remonte à la surface.',
    how: 'Garde ton doigt là où tu veux nager.',
  },
  cut: {
    title: 'Couper le filet',
    back: 'Retour',
    how: 'Glisse les ciseaux sur le filet et lâche pour couper. Ils ne peuvent couper que {k} fois !',
    left: 'Fils restants : {n}. Coups restants : {k}.',
    blunt: 'Oh non, les ciseaux ne coupent plus ! Astuce : là où deux fils se croisent, tu coupes les deux d’un coup.',
    again: 'Réessayer',
    free: 'Libre !',
    why: 'Ce filet était perdu. Il continuait de piéger des animaux, même sans pêcheur.',
    done: 'Fini',
  },
  scale: {
    title: 'La balance du port',
    back: 'Fini',
    read: 'Combien de kilos pèse ce filet ? Regarde où est l’aiguille rouge.',
    wrong: 'Regarde bien. Chaque trait est un kilo.',
    right: 'Oui ! {n} kilos.',
    sum: 'Combien pèsent les trois filets ensemble ? {a} + {b} + {c}',
    sumWrong: 'Pas encore. Additionne {a} + {b} + {c} tout doucement.',
    sumRight: 'Bravo ! {n} kilos de filet, dans un seul lagon.',
    more: 'Va chercher le filet suivant.',
    done: 'Tous ces filets ne piègent plus rien.',
    kg: 'kilos',
  },
  creatures: {
    clownvis: { name: 'Poisson-clown', fact: 'Un poisson-clown vit dans une anémone. L’anémone pique, mais pas le poisson-clown !' },
    papegaaivis: { name: 'Poisson-perroquet', fact: 'Un poisson-perroquet grignote les algues du corail. Ses crottes deviennent du sable blanc !' },
    zeepaardje: { name: 'Hippocampe', fact: 'Chez les hippocampes, c’est le papa qui porte les œufs, dans une poche sur son ventre.' },
    rog: { name: 'Raie aigle', fact: 'Une raie nage comme si elle volait. Elle cherche des coquillages dans le sable.' },
    octopus: { name: 'Pieuvre', fact: 'Une pieuvre a huit bras et peut changer de couleur. C’est comme ça qu’elle se cache.' },
  },
  plastic: Plastic.text,
  clear: Clear.text,
  warm: Warm.text,
  coast: Coast.text,
  turtle: Turtle.text,
  jelly: Jelly.text,
  ending: Ending.text,
};
