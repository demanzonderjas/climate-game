import type { JobText } from '../../world/isles/types';
import type { ClearText } from '../../world/reef/clear';

// The texts of job water (French; Dutch is the source: nl-clear.ts).

export const jobs: Record<string, JobText> = {
  water: {
    title: 'De l’eau propre pour le récif',
    intro: ['L’eau sale du village rend le lagon tout vert.', 'Fais d’abord un test dans le labo de Lani.'],
    done: ['Ton filtre nettoie l’eau. Le lagon redevient clair !', 'L’eau propre garde le récif en forme.'],
    steps: ['Fais le test du filtre dans le labo de Lani', 'Creuse un trou près du ruisseau', 'Mets des [[emmer-grind]] graviers et du [[emmer-zand]] sable ({n} sur {of})', 'Plante les [[riet]] roseaux ({n} sur {of})', 'Fais passer le [[pijpstuk]] tuyau dans le filtre'],
    labels: ['Test', 'Creuser', 'Remplir', 'Planter', 'Tuyau'],
  },
};

export const text: ClearText = {
  labels: {
    test: 'Test du filtre',
    spade: 'Pelle',
    dig: 'Creuser',
    gravel: 'Graviers',
    sand: 'Sable',
    pour: 'Verser',
    reed: 'Roseau',
    plant: 'Planter',
    pipe: 'Tuyau',
    fit: 'Poser',
  },
  hints: {
    spade: 'Creuse un trou dans le champ !',
    needSpade: 'Il te faut la [[graafschep]] pelle pour ça.',
    digMore: 'Bien ! Creuse encore quelques fois.',
    dug: 'Le trou est prêt !',
    gravelFirst: 'D’abord les [[emmer-grind]] graviers, puis le [[emmer-zand]] sable.',
    gravelIn: 'Les graviers arrêtent les grosses saletés. Maintenant le [[emmer-zand]] sable !',
    sandFirst: 'Va d’abord chercher le [[emmer-zand]] seau de sable.',
    sandIn: 'Le sable arrête les saletés fines. Maintenant les [[riet]] roseaux !',
    reedFirst: 'Mets d’abord des [[emmer-grind]] graviers et du [[emmer-zand]] sable dans le trou.',
    planted: 'Le roseau est planté ! Encore {n}.',
    allPlanted: 'Le filtre est prêt ! Fais passer le [[pijpstuk]] tuyau dedans.',
    pipeFirst: 'Ramasse d’abord le [[pijpstuk]] tuyau près du champ.',
    pipeOn: 'Porte le tuyau à la [[regenput]] bouche d’égout près du ruisseau.',
    clearing: 'L’eau passe dans le filtre. Regarde, le lagon s’éclaircit !',
    clearNow: 'Le lagon est clair ! Les algues ont disparu.',
    toField: 'Construis maintenant un filtre dans le champ près du ruisseau.',
    testFirst: 'Fais d’abord le test du filtre avec Lani.',
    putDown: 'Pose la [[graafschep]] pelle pour prendre les graviers.',
  },
  test: {
    title: 'Le test du filtre',
    back: 'Fini',
    guess: 'Quatre entonnoirs : graviers, sable, roseaux et rien. Lequel rend l’eau la plus propre ? Touche ton idée !',
    guessed: 'Tu penses : {what}. Faisons le test !',
    pour: 'Glisse la cruche d’eau sale sur un entonnoir.',
    pouring: 'Bravo ! Verse aussi dans les autres entonnoirs.',
    pick: 'Quel bocal est le plus clair ? Touche-le.',
    order: 'Touche les bocaux, du plus clair au plus sale.',
    orderNext: 'Bien ! Et lequel vient après ?',
    right: 'Oui ! Le sable rend l’eau la plus claire.',
    wrong: 'Regarde bien. Quelle eau est la plus claire ?',
    guessRight: 'Tu avais deviné juste !',
    guessWrong: 'Tu pensais : {what}. Heureusement qu’on a testé !',
    why: 'Les graviers arrêtent les gros morceaux. Le sable arrête aussi la saleté fine. Et les roseaux mangent avec leurs racines la saleté qu’on ne voit pas. Cette saleté, c’est de la nourriture pour les algues. Tous ensemble, ils sont les plus forts !',
    build: 'Construire le filtre',
    names: { gravel: 'les graviers', sand: 'le sable', reed: 'les roseaux', none: 'rien' },
  },
};
