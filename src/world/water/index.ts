import { JumpEngine } from './jump';

// Waterland's engine, whole: the water and jobs 1 and 2 (../waterland.ts), then one layer per later job,
// each in its own file and each extending the one before:
//   WaterBase > Sponge > Rain > Dike > River > Dune > Heat > Drought > Drill > Jump > WaterEngine

export class WaterEngine extends JumpEngine {}
