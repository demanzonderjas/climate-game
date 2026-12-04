import { JumpEngine } from './jump';

// Waterland's engine, whole: the water and jobs 1 and 2 (../waterland.ts), then one layer per later job,
// each in its own file and each extending the one before:
//   WaterBase > Sponge > Rain > Dike > River > Dune > Heat > Drought > Drill > Jump > WaterEngine

export class WaterEngine extends JumpEngine {
  /** What else a sum may count in Waterland: the things its jobs have you carry (see Engine.makeSum). */
  protected override sumThings(): string[] {
    return [...new Set([...super.sumThings(), 'kleikluit', 'riet', 'sedummat', 'helmgras-bak', 'stuifscherm', 'duinbord', 'schaduwdoek', 'drinkbak'])];
  }
}
