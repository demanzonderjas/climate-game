import type { JumpText } from '../../world/water/jumpText';

// Spanish: the pole-jump game (fierljeppen) over the ditches: open at all times, not a job.
// Short sentences: a child of six should be able to read them. Keep nl-jump.ts and es-jump.ts in step.

const text: JumpText = {
  job: {
    title: 'Salto con pértiga',
    intro: ['Coge una pértiga larga del soporte [[jump-paal]] junto a la zanja.', '¡Salta la zanja pequeña y luego la zanja grande!'],
    done: [
      '¡Al otro lado y sin mojarte! Así llegaban los granjeros a sus vacas.',
      '¿La isla puede con el agua? Entonces las zanjas se hacen más estrechas.',
    ],
    steps: ['Salta la zanja pequeña', 'Salta la zanja. ¡Ahora trepas tú solo!'],
    labels: ['Saltar la zanja'],
  },
  labels: { go: 'Saltar la zanja' },
  hints: {},
  game: {
    title: 'Salto con pértiga',
    back: 'Atrás',
    story: [
      'En Frisia la gente salta zanjas. ¡Con una pértiga larga!',
      'Hace mucho los granjeros lo hacían para llegar a sus vacas. Un puente solía estar lejos.',
      'Ahora es un deporte. Se llama fierljeppen. En frisón significa: salto lejos.',
    ],
    toCourses: '¡Quiero saltar!',
    courses: ['La zanja pequeña', 'La zanja', 'Dos zanjas', 'Tres zanjas', 'El canal ancho'],
    row: { one: '1 zanja', many: '{n} zanjas seguidas' },
    locked: 'Primero salta la zanja anterior.',
    isle: {
      sick: '¡Las zanjas son anchas. Las orillas resbalan!',
      mid: 'Las zanjas se hacen más estrechas.',
      well: '¡Zanjas estrechas. Estupendas para saltar!',
    },
    how: {
      run: 'Toca Correr rápido. Pértiga en la tabla.',
      climb: 'Trepa alto.',
      auto: 'Trepar es automático.',
      let: 'Suelta en verde.',
    },
    keys: 'Flecha arriba: correr y trepar. Espacio: pértiga y soltar.',
    start: 'Empezar',
    buttons: { run: '¡Corre!', plant: '¡Pértiga!', wait: 'Espera...', let: '¡Suelta!', climb: '¡Trepa!', again: '¡Otra vez!', next: '¡Seguir!' },
    ditch: 'Zanja {n} de {of}',
    best: 'Récord: {m} metros',
    decimal: ',',
    flag: '{m} m',
    pops: {
      early: '¡Muy pronto! Tu pértiga se atascó.',
      plant: ['¡Pértiga puesta!', '¡Bien clavada!', '¡Justo en el borde!'],
      top: '¡Hasta arriba del todo!',
      over: '¡Ahora puedes soltar!',
      wait: 'Todavía no. Primero pasa la cima.',
      land: '¡{m} metros!',
      flop: '¡Plaf! {m} metros.',
      record: '¡Nuevo récord!',
      splash: ['¡Chof!', '¡Empapado!', '¡Chof! ¡Qué fría!'],
      now: '¡Ya!',
    },
    why: {
      plant: 'Pértiga demasiado pronto. Se atascó en la hierba. Espera a estar en la tabla.',
      edge: 'Corriste hasta la zanja. Toca Pértiga cuando estés en la tabla.',
      early: 'Soltaste demasiado pronto. Espera a que la cruz esté verde.',
      low: 'No subiste lo suficiente. Trepa más alto y llegarás más lejos.',
      slip: '¡Resbala! Te deslizaste en el barro. Salta más allá.',
    },
    help: 'Mira el botón. Se pone verde cuando es el momento.',
    result: {
      win: '¡Llegaste al otro lado!',
      dry: '¡Al otro lado y seco! El zueco dorado es tuyo.',
      wet: { one: 'Mojado 1 vez. ¡Eso es parte del juego!', many: 'Mojado {n} veces. ¡Eso es parte del juego!' },
      line: 'Zanja {n}: {m} metros',
      record: '¡Nuevo récord!',
      tip: 'Ayuda a la isla con el agua. Así las zanjas se hacen más estrechas y las orillas más firmes.',
      all: '¡Saltaste todas las zanjas de Waterland!',
      again: 'Otra vez',
      next: 'Siguiente',
      done: 'Listo',
    },
  },
};

export default text;
