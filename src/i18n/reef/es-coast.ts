import type { JobText } from '../../world/isles/types';
import type { CoastText } from '../../world/reef/coast';

// The texts of job kust (Spanish; Dutch is the source: nl-coast.ts).

export const jobs: Record<string, JobText> = {
  kust: {
    title: 'Manglares y pastos marinos',
    intro: [
      'La costa está pelada: ya no quedan manglares ni pastos marinos.',
      'Coge [[mangrove-bak]] manglares jóvenes de la caja. Plántalos con la marea baja.',
    ],
    done: ['¡La costa vuelve a estar verde, sobre el agua y debajo!', 'Rompen las olas y guardan carbono en el barro.'],
    steps: ['Planta [[mangrove-bak]] manglares junto al arroyo ({n}/{of})', 'Planta pastos marinos en la laguna', 'Busca los peces jóvenes entre las raíces', 'Cava un poco de barro'],
    labels: ['Plantar', 'Bucear', 'Mirar', 'Cavar'],
  },
};

export const text: CoastText = {
  labels: {
    tray: 'Manglares jóvenes',
    plant: 'Plantar',
    bank: 'Orilla pelada',
    dive: 'Bucear en los pastos marinos',
    roots: 'Mirar entre las raíces',
    spade: 'Pala',
    dig: 'Cavar',
  },
  hints: {
    tray: 'Plántalos junto al arroyo con la marea baja.',
    needTray: 'Trae una [[mangrove-bak]] bandeja de manglares de la caja.',
    waitLow: 'El agua está alta. Espera a la marea baja.',
    waitHigh: 'Espera a que vuelva el agua.',
    growing: 'Los manglares todavía están creciendo. ¡Vuelve a mirar pronto!',
    planted: '¡Bien plantado! Faltan {n}.',
    banksDone: '¡El arroyo está verde! Ahora los pastos marinos.',
    meadowDone: '¡Los pastos marinos han vuelto, y el caballito de mar también!',
    fishDone: '¡Las raíces son una guardería para peces!',
    spade: 'Cava en el barro con la marea baja.',
    mudDone: '¡El barro guarda el carbono durante muchísimo tiempo!',
    toMeadow: 'Nada hasta la [[duikboei]] boya de los pastos marinos y bucea.',
    toRoots: 'Mira entre las raíces con la marea alta.',
  },
  plant: {
    title: 'Plantar manglares',
    back: 'Listo',
    how: 'Arrastra los manglares jóvenes a las orillas. ¡A los dos lados!',
    dry: '¡Muy seco! El mar nunca llega hasta aquí. Las raíces necesitan agua salada.',
    deep: '¡Muy hondo! En el agua la plantita se la lleva la corriente.',
    full: 'Este lado ya tiene suficientes. Planta el resto en el otro lado.',
    close: 'Muy cerca de otra plantita. Dale algo de espacio.',
    good: '¡Bien, en el barro mojado! Faltan {n}.',
    tide: '¡Ya están todos! Mira, el agua vuelve.',
    why: 'Con la marea alta los manglares están dentro del mar. Sus raíces se agarran al barro y rompen las olas.',
  },
  meadow: {
    say: 'Aquí antes había un campo de pastos marinos. Arrastra las plantitas a los puntos de la arena.',
    where: 'Pon la plantita en un punto de la arena.',
    good: '¡Plantada! Los pastos marinos sujetan la arena.',
    done: '¡Los pastos marinos han vuelto! Mira, aquí viene el caballito de mar. Se agarra a la hierba.',
  },
  roots: {
    title: 'Entre las raíces',
    back: 'Listo',
    how: 'Los peces jóvenes se esconden entre las raíces. ¡Toca cada pez que veas!',
    found: '¡Encontrado! {n} de {of}.',
    shark: '¡Un tiburón joven! Los tiburones también crecen entre las raíces.',
    done: '¡Todos los peces encontrados! Los peces grandes no caben entre las raíces. Así los pequeños están a salvo hasta ser lo bastante grandes para el arrecife.',
  },
  mud: {
    title: 'Barro viejo',
    back: 'Listo',
    how: 'Hay hojas viejas en el barro. ¿Qué edad tiene cada capa? Arrastra el tiempo a la capa correcta.',
    wrong: 'Mira otra vez: cuanto más hondo, más viejo.',
    right: '¡Muy bien!',
    ages: ['De este año', 'De cuando el abuelo era pequeño', 'De hace cientos de años', 'De hace miles de años'],
    agesYoung: ['Nuevo', 'Viejo', 'Muy, muy viejo'],
    done: 'En tierra una hoja se pudre en un año. Pero el barro mojado guarda las hojas viejas, y el carbono que tienen, durante muchísimo tiempo.',
  },
};
