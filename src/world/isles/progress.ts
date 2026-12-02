import type { IsleState } from '../engine';
import type { IsleDef, Job, TendJob } from './types';

// How far a job is, worked out from the numbers that are saved for it. No drawing,
// no game loop: the engine, the boat screen and the tests all use these.
//
// What is saved per job (IsleState.jobs[i]):
//   sort    [how many things were delivered]
//   tend    for every place: how much work was done (see units)
//   craft   for every puzzle 1 when solved, then for every building place 1 when built
//   switch  [how often the lever was pulled]
//   escort  for every child: 1 when it got there
//   farm    [how many things were done]; the farm itself (beds, animals, stock) is in IsleState.farm
//   ice     [how many things were done]; the dogs, the sled and what was built are in IsleState.ice
//   water   [how many things were done]; what Waterland itself keeps is in IsleState.water

/** How much work each step of a place takes: a press per tap, one for bringing something. */
export function units(job: TendJob): number[] {
  return job.stages.map((stage) => (stage.kind === 'work' ? stage.taps : 1));
}

export function tendTotal(job: TendJob): number {
  return units(job).reduce((a, b) => a + b, 0);
}

/** Which step a place is at, and how far that step is. `stage` equals the number of steps when all is done. */
export function stageAt(job: TendJob, done: number): { stage: number; within: number } {
  let left = done;
  const each = units(job);
  for (let k = 0; k < each.length; k++) {
    if (left < each[k]) return { stage: k, within: left };
    left -= each[k];
  }
  return { stage: each.length, within: 0 };
}

export function freshJob(job: Job): number[] {
  switch (job.kind) {
    case 'sort':
      return [0];
    case 'tend':
      return job.spots.map(() => 0);
    case 'craft':
      return [...job.puzzles.map(() => 0), ...(job.sites ?? []).map(() => 0)];
    case 'switch':
      return [0];
    case 'escort':
      return job.kids.map(() => 0);
    case 'farm':
    case 'ice':
    case 'water':
      return [0];
  }
}

export function fullJob(job: Job): number[] {
  switch (job.kind) {
    case 'sort':
      return [job.items.length];
    case 'tend':
      return job.spots.map(() => tendTotal(job));
    case 'craft':
      return [...job.puzzles.map(() => 1), ...(job.sites ?? []).map(() => 1)];
    case 'switch':
      return [job.pulls];
    case 'escort':
      return job.kids.map(() => 1);
    case 'farm':
    case 'ice':
    case 'water':
      return [job.need];
  }
}

export function freshState(def: IsleDef): IsleState {
  return { seen: false, x: def.geo.start.x, y: def.geo.start.y, jobs: def.jobs.map(freshJob), picked: [], tools: [] };
}

/** The saved state of an island, made whole: a save from before a job was added still works. */
export function stateOf(saved: IsleState | undefined, def: IsleDef): IsleState {
  const fresh = freshState(def);
  if (!saved) return fresh;
  return {
    ...fresh,
    ...saved,
    jobs: def.jobs.map((job, i) => (saved.jobs?.[i]?.length === fresh.jobs[i].length ? saved.jobs[i] : freshJob(job))),
  };
}

/** How far a job is, as "n of total". */
export function count(job: Job, done: number[]): [number, number] {
  switch (job.kind) {
    case 'sort':
      return [done[0], job.items.length];
    case 'tend': {
      const total = tendTotal(job);
      return [done.filter((n) => n >= total).length, job.spots.length];
    }
    case 'craft': {
      const rounds = job.puzzles.length;
      // With building places the job is about what stands; without, about the puzzles.
      const part = job.sites ? done.slice(rounds) : done.slice(0, rounds);
      return [part.filter((n) => n >= 1).length, part.length];
    }
    case 'switch':
      return [done[0], job.pulls];
    case 'escort':
      return [done.filter((n) => n >= 1).length, job.kids.length];
    case 'farm':
    case 'ice':
    case 'water':
      return [Math.min(done[0], job.need), job.need];
  }
}

export function isDone(job: Job, done: number[]): boolean {
  const [n, total] = count(job, done);
  return n >= total;
}

/** The job to do now: the first one that is not finished. -1 when the island is done. */
export function activeJob(def: IsleDef, st: IsleState): number {
  return def.jobs.findIndex((job, i) => !isDone(job, st.jobs[i]));
}

/** How healthy the island is, 0-100. */
export function isleHealth(def: IsleDef, st: IsleState): number {
  let sum = 0;
  def.jobs.forEach((job, i) => {
    const [n, total] = count(job, st.jobs[i]);
    // The lever only counts once it is all the way over.
    sum += job.heal * (job.kind === 'switch' ? (n >= total ? 1 : 0) : n / total);
  });
  return Math.round(sum);
}
