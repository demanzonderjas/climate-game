import type { JobText } from '../../world/isles/types';
import type { CoastText } from '../../world/reef/coast';

// The texts of job kust (French; Dutch is the source: nl-coast.ts).

export const jobs: Record<string, JobText> = {
  kust: {
    title: 'Mangroves et herbiers',
    intro: [
      'La côte est nue : il n’y a plus de mangroves ni d’herbiers.',
      'Prends de jeunes [[mangrove-bak]] mangroves dans la caisse. Plante-les à marée basse.',
    ],
    done: ['La côte est de nouveau verte, au-dessus et sous l’eau !', 'Elles brisent les vagues et gardent le carbone dans la vase.'],
    steps: ['Plante des [[mangrove-bak]] mangroves le long du ruisseau ({n} sur {of})', 'Plante de l’herbier dans le lagon', 'Trouve les jeunes poissons entre les racines', 'Creuse un peu de vase'],
    labels: ['Planter', 'Plonger', 'Regarder', 'Creuser'],
  },
};

export const text: CoastText = {
  labels: {
    tray: 'Jeunes mangroves',
    plant: 'Planter',
    bank: 'Berge nue',
    dive: 'Plonger vers l’herbier',
    roots: 'Regarder entre les racines',
    spade: 'Pelle',
    dig: 'Creuser',
  },
  hints: {
    tray: 'Plante-les le long du ruisseau à marée basse.',
    needTray: 'Va chercher un [[mangrove-bak]] bac de mangroves dans la caisse.',
    waitLow: 'L’eau est haute. Attends la marée basse.',
    waitHigh: 'Attends que l’eau revienne.',
    growing: 'Les mangroves poussent encore. Reviens vite les voir !',
    planted: 'Bien planté ! Encore {n}.',
    banksDone: 'Le ruisseau est tout vert ! Maintenant l’herbier.',
    meadowDone: 'L’herbier est de retour, et l’hippocampe aussi !',
    fishDone: 'Les racines sont une crèche pour les poissons !',
    spade: 'Creuse dans la vase à marée basse.',
    mudDone: 'La vase garde le carbone très, très longtemps !',
    toMeadow: 'Nage jusqu’à la [[duikboei]] bouée de l’herbier et plonge.',
    toRoots: 'Regarde entre les racines à marée haute.',
  },
  plant: {
    title: 'Planter des mangroves',
    back: 'Fini',
    how: 'Glisse les jeunes mangroves sur les berges. Des deux côtés !',
    dry: 'Trop sec ! La mer ne monte jamais jusqu’ici. Les racines ont besoin d’eau salée.',
    deep: 'Trop profond ! Dans l’eau, la petite plante est emportée.',
    full: 'Ce côté en a assez. Plante le reste de l’autre côté.',
    close: 'Trop près d’une autre petite plante. Laisse-lui de la place.',
    good: 'Bien, dans la vase mouillée ! Encore {n}.',
    tide: 'Elles sont toutes plantées ! Regarde, l’eau revient.',
    why: 'À marée haute, les mangroves ont les pieds dans la mer. Leurs racines tiennent la vase et brisent les vagues.',
  },
  meadow: {
    say: 'Il y avait ici un champ d’herbier. Glisse les petites plantes sur les endroits du sable.',
    where: 'Mets la petite plante sur un endroit du sable.',
    good: 'Planté ! L’herbier retient le sable.',
    done: 'L’herbier est de retour ! Regarde, voici l’hippocampe. Il s’accroche à l’herbe.',
  },
  roots: {
    title: 'Entre les racines',
    back: 'Fini',
    how: 'De jeunes poissons se cachent entre les racines. Touche chaque poisson que tu vois !',
    found: 'Trouvé ! {n} sur {of}.',
    shark: 'Un jeune requin ! Les requins grandissent aussi entre les racines.',
    done: 'Tous les poissons sont trouvés ! Les gros poissons ne passent pas entre les racines. Les petits sont donc en sécurité, jusqu’à ce qu’ils soient assez grands pour le récif.',
  },
  mud: {
    title: 'La vieille vase',
    back: 'Fini',
    how: 'Il y a de vieilles feuilles dans la vase. Quel âge a chaque couche ? Glisse le temps sur la bonne couche.',
    wrong: 'Regarde bien : plus c’est profond, plus c’est vieux.',
    right: 'Bravo !',
    ages: ['De cette année', 'De quand papi était petit', 'Vieux de centaines d’années', 'Vieux de milliers d’années'],
    agesYoung: ['Nouveau', 'Vieux', 'Très, très vieux'],
    done: 'Sur la terre, une feuille pourrit en un an. Mais la vase mouillée garde les vieilles feuilles, et le carbone qu’elles contiennent, très longtemps.',
  },
};
