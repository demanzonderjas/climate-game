import { EndLayer } from './ending';

// The Koraalzee's engine, whole: the lagoon, getting about and job 1 (./base.ts), then one layer per later job,
// each in its own file and each extending the one before:
//   ReefBase > NetLayer > PlasticLayer > ClearLayer > WarmLayer > CoastLayer > TurtleLayer > JellyLayer
//   > EndLayer > ReefEngine
// See ./places.ts for how the parts are laid out, and docs/koraalzee-plan.md for the jobs.

export class ReefEngine extends EndLayer {}
