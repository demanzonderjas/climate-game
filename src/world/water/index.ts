import { WaterBase } from '../waterland';

// Waterland's engine, whole: the island, the water and the punt (../waterland.ts), with one feature per job
// (./feature.ts): sponge, rain, dike, river, dune, heat, drought, drill and jump, each in its own file.

export class WaterEngine extends WaterBase {
  /** What else a sum may count in Waterland: the things its jobs have you carry (see Engine.makeSum). */
  protected override sumThings(): string[] {
    return [...new Set([...super.sumThings(), 'kleikluit', 'riet', 'sedummat', 'helmgras-bak', 'stuifscherm', 'duinbord', 'schaduwdoek', 'drinkbak'])];
  }
}
