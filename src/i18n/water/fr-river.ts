import type { RiverText } from '../../world/water/riverText';

// French: room for the river: the sand table, the side channel, the sheep to the mound, the inlet.
// Short sentences: a child of six should be able to read them. Keep nl-river.ts and fr-river.ts in step.

const text: RiverText = {
  job: {
    title: 'Donne de la place à la rivière',
    intro: ['Donne de la place à l’eau. Alors la rivière reste plus basse.', 'Regarde d’abord la [[zandtafel]] table de sable, au pied de la digue.'],
    done: ['La rivière a de la place !', 'L’eau s’étale bien large. Elle reste plus basse près du village.'],
    steps: ['Teste trois rivières à la [[zandtafel]] table de sable', 'Creuse le chenal : {n} sur {of}', 'Emmène les [[schaap]] moutons sur la butte', 'Ouvre la [[inlaat]] vanne'],
    labels: ['Tester', 'Creuser', 'Suivez-moi', 'Ouvrir'],
  },
  labels: {
    table: 'Table de sable',
    spade: 'Prendre la bêche',
    back: 'Reposer',
    dig: 'Creuser',
    come: 'Suivez-moi',
    pet: 'Caresser',
    inlet: 'Ouvrir',
    test: 'Crue',
  },
  hints: {
    tableFirst: 'Va d’abord à la [[zandtafel]] table de sable.',
    toSpade: 'Prends la [[graafschep]] bêche près de la rivière.',
    needSpade: 'Prends d’abord la [[graafschep]] bêche. Suis la flèche.',
    gotSpade: 'Creuse entre les piquets.',
    sod: 'Creuse encore une fois !',
    dug: 'Creusé : {n} sur {of} !',
    allDug: 'Le chenal est fini ! Emmène les [[schaap]] moutons sur la butte.',
    allDugGate: 'Le chenal est fini ! Maintenant, la vanne peut s’ouvrir.',
    follow: 'Emmène les [[schaap]] moutons sur la butte. Suis la flèche.',
    stay: 'Reviens, et les moutons te suivront.',
    onMound: 'Les moutons sont au sec sur la butte.',
    wetSheep: 'Les pieds mouillés ! Emmène les [[schaap]] moutons sur la butte.',
    digFirst: 'Creuse d’abord les huit morceaux.',
    sheepFirst: 'Attends ! D’abord les moutons sur la butte.',
    opened: 'La vanne est ouverte ! Regarde, voilà l’eau !',
    test: 'Voilà la crue. Regarde le chenal !',
    wadeChannel: 'De l’eau dans le chenal : ici, la rivière a de la place.',
  },
  table: {
    title: 'La table de sable',
    back: 'Retour',
    names: { narrow: 'Étroite, avec de hautes digues', plain: 'Large', channel: 'Large, avec un chenal' },
    seen: {
      narrow: 'L’eau ne peut aller nulle part. Elle monte jusqu’en haut de la digue... et passe par-dessus !',
      plain: 'L’eau s’étale bien large sur les terres à côté de la rivière. Elle reste beaucoup plus basse.',
      channel: 'L’eau a aussi un chenal en plus. Regarde comme elle reste basse !',
    },
    guess: 'Trois rivières en sable. Bientôt, il va arriver beaucoup d’eau. Laquelle garde le village le plus au sec ? Mets ton drapeau là.',
    guessed: 'Tu penses : {name}. Est-ce que c’est juste ? On va tester !',
    test: 'Tester',
    pour: 'Fais glisser l’arrosoir sur une rivière. Chaque rivière reçoit autant d’eau.',
    pouring: 'Voilà l’eau...',
    high: 'Mouillé : {n}',
    ask: 'Regarde les règles près des villages. Dans quelle rivière l’eau est-elle restée la plus basse ?',
    wrong: 'Regarde encore. Compte les traits mouillés sur la règle.',
    show: 'Regarde, c’est celle-ci : seulement {n} traits sont mouillés ici.',
    rightGuess: 'Oui ! Tu avais deviné juste. La rivière avec le chenal garde le village le plus au sec.',
    otherGuess: 'Oui ! D’abord, tu pensais : {name}. Maintenant tu le sais : le chenal marche le mieux. C’est à ça que sert un test !',
    next: 'Suivant',
    why: 'Les hautes digues serrent la rivière. Alors l’eau doit monter. Donne-lui de la place et elle reste basse. Avec un chenal, encore plus basse.',
    done: 'Fini',
    flag: 'Ton drapeau',
    can: 'L’arrosoir',
  },
};

export default text;
