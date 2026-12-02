import { thing } from '../kit.mjs';

// The pictures of Waterland's big storm drill: the storm plan on the map, then the storm itself.
// Generate with: node --env-file=/Users/demanzonderjas/projects/mikki-world/.env scripts/art/generate.mjs <id> <id> ...

export default [
  // The table at Jet's dike watch house where the storm plan is made (src/world/water/DrillPlan.tsx is the map itself).
  thing('kaarttafel', 'A sturdy low wooden outdoor table with a big paper map spread out flat on its top. The map shows a small island in bands of colour like a height map: dark green in the middle, light green and yellow around it, a little orange at the edge, with a thin blue river line across it. Four small round red pins hold the corners of the map down, and a rolled-up paper lies beside the map on the table. Seen from the front, slightly from above. No text, no letters and no numbers.', { size: 300 }),
  // The storm bell by the dike watch house: you ring it and the neighbours come out to help.
  thing('stormbel', 'A storm warning bell on a post: a tall sturdy wooden post standing upright in the ground with a short wooden arm at the top, and hanging from the arm a big shiny golden brass bell with a round clapper and a short red pull rope hanging down from the clapper. Seen from the front. Much taller than it is wide. Simple and chunky, like a toy. No text.', { size: 300 }),
  // One sandbag (dragged onto the map, and lying at the doors in the storm), and the heap of them at the dike watch house.
  thing('zandzak', 'One single sandbag: a plump, heavy, pillow-shaped sack of coarse light-brown burlap cloth, filled with sand, lying flat on its side, tied shut at one end with a short piece of string. Seen from the front, slightly from above. Only one sack, nothing else.', { size: 200 }),
  thing('zandzakken', 'A low neat pile of sandbags like the one in the reference image: the same plump pillow-shaped sacks of light-brown burlap cloth, all lying flat on their sides and stacked like bricks in a low wall, three rows high: four sacks side by side in the bottom row, three lying on top of them, and two on top of those. Every sack lies flat and horizontal; none stands upright and none looks like a money bag. Seen from the front, slightly from above. Same art style, outline thickness and colours as the reference image. Only the sacks, nothing else.', { size: 280, ref: 'zandzak' }),
  // The pump at the pumping mill: it lifts the water out of the polder, over the dike, into the river.
  thing('gemaalpomp', 'A small sturdy water pump machine for pumping a polder dry: a round bright blue pump housing with a red hand wheel on its side, standing on a low grey concrete block, a small green metal box with one round green lamp on top of it, and one short thick grey pipe stub with a bolted flange sticking out on the left and one on the right. Seen from the front, slightly from above. Simple and chunky, like a toy. No water, no long pipes, no text.', { size: 280 }),
];
