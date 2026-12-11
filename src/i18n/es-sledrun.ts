// The dog sled ride along IJseiland's sled trail (src/world/SledRun.tsx). Dutch (nl-sledrun.ts) is the source.

import type { SledRunText } from './nl-sledrun';

export const sledrun: SledRunText = {
  title: 'El camino del trineo',
  back: 'Volver',
  story: 'Olaf: «Mis perros corren sin gasolina. ¡Vamos al campamento!»',
  groups: { jump: 'Saltar', steer: 'Esquivar', grab: 'Coger' },
  melt: '¡La isla está cálida: hay mucha agua de deshielo!',
  start: '¡Vamos, perros!',
  go: '¡Ya!',
  jump: 'Saltar',
  bump: ['¡Ay, una roca!', '¡Pum!', '¡Uy!', '¡Cuidado!'],
  splash: '¡Plaf! Agua de deshielo.',
  fish: '¡Ñam! ¡Más rápido!',
  things: { rock: 'Roca', stump: 'Tocón', melt: 'Agua de deshielo', tree: 'Árbol', ice: 'Bloque de hielo', fox: 'Zorro ártico', deer: 'Reno', fish: 'Pescado' },
  result: {
    title: '¡Llegaste al campamento!',
    time: 'Tiempo: {t} segundos',
    best: 'Tu mejor tiempo: {t} segundos',
    newBest: '¡Tu viaje más rápido!',
    fish: 'Pescados: {n}',
    bumps: 'Golpes: {n}',
    noBumps: '¡No chocaste con nada!',
    olaf: [
      'En Groenlandia, los cazadores van en trineos de perros sobre el hielo del mar. Pero el hielo dura menos cada año, porque la Tierra se está calentando.',
      'Una moto de nieve funciona con gasolina. ¡Mis perros funcionan con pescado y una caricia en la cabeza!',
      'Cuanto más fría está la isla, menos agua de deshielo hay en el camino. Así que tu trabajo también ayuda a mis perros.',
    ],
    again: 'Otra vez',
    done: 'Bajar',
  },
};
