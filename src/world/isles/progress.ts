import { grade } from '../../state/age';
import type { IsleState } from '../engine';
import type { CraftJob, IsleDef, Job, TendJob } from './types';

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
//   reef    [how many things were done]; what the Koraalzee itself keeps is in IsleState.reef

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
      return [...job.puzzles.map(() => 0), ...(job.sites ?? []).map(() => 0), ...(job.plant ? [0] : [])];
    case 'switch':
      return [0];
    case 'escort':
      return job.kids.map(() => 0);
    case 'farm':
    case 'ice':
    case 'water':
    case 'reef':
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
      return [...job.puzzles.map(() => 1), ...(job.sites ?? []).map(() => 1), ...(job.plant ? [job.plant.pulls] : [])];
    case 'switch':
      return [job.pulls];
    case 'escort':
      return job.kids.map(() => 1);
    case 'farm':
    case 'ice':
    case 'water':
    case 'reef':
      return [job.need];
  }
}

export function freshState(def: IsleDef): IsleState {
  return { seen: false, x: def.geo.start.x, y: def.geo.start.y, jobs: def.jobs.map(freshJob), picked: [], tools: [], ids: def.jobs.map((job) => job.id) };
}

/**
 * The job order of a save from before saves kept their job ids, where it differs from the order now.
 * Boereneiland: compost moved in front of sowing.
 */
const OLD_ORDER: Record<string, string[]> = {
  boer: ['ploegen', 'zaaien', 'compost'],
};

/** The saved state of an island, made whole: a save from before a job was added or moved still works. */
export function stateOf(saved: IsleState | undefined, def: IsleDef): IsleState {
  const fresh = freshState(def);
  if (!saved) return fresh;
  // Progress belongs to a job, not to a place in the list: follow each job by its id.
  const now = def.jobs.map((job) => job.id);
  const old = OLD_ORDER[def.id];
  const ids = saved.ids ?? (old ? [...old, ...now.filter((id) => !old.includes(id))] : now);
  const from = (i: number) => ids.indexOf(now[i]);
  const moved = (k: number) => now.indexOf(ids[k]);
  return {
    ...fresh,
    ...saved,
    ids: now,
    jobs: def.jobs.map((job, i) => {
      const was = saved.jobs?.[from(i)];
      return from(i) >= 0 && was?.length === fresh.jobs[i].length ? was : freshJob(job);
    }),
    tools: (saved.tools ?? []).map(moved).filter((k) => k >= 0),
    picked: (saved.picked ?? []).map((tag) => tag.replace(/^(\w+):(\d+):/, (all, kind: string, k: string) => (Number(k) >= 0 ? `${kind}:${moved(Number(k))}:` : all))),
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
      // With building places the job is about what stands; without, about the puzzles (as many as the age asks).
      if (!job.sites) {
        const need = needed(job);
        return [Math.min(need, solvedOf(job, done)), need];
      }
      // The coal plant (if any) counts as one more thing, once its lever is all the way down.
      const part = done.slice(rounds, rounds + job.sites.length);
      const off = job.plant ? [plantOff(job, done) ? 1 : 0] : [];
      return [part.filter((n) => n >= 1).length + off.reduce((a, b) => a + b, 0), part.length + off.length];
    }
    case 'switch':
      return [done[0], job.pulls];
    case 'escort':
      return [done.filter((n) => n >= 1).length, job.kids.length];
    case 'farm':
    case 'ice':
    case 'water':
    case 'reef':
      return [Math.min(done[0], job.need), job.need];
  }
}

/** Whether every kit of a craft job is built (all its sites). */
export function allBuilt(job: CraftJob, done: number[]): boolean {
  const rounds = job.puzzles.length;
  return (job.sites ?? []).every((_, i) => done[rounds + i] >= 1);
}

/** How far the lever of a craft job's coal plant is pulled, and whether it is off. */
export const plantPulls = (job: CraftJob, done: number[]) => (job.plant ? done[job.puzzles.length + (job.sites?.length ?? 0)] : 0);
export const plantOff = (job: CraftJob, done: number[]) => !!job.plant && plantPulls(job, done) >= job.plant.pulls;

/** How many puzzles of a craft job have to be solved: fewer for younger players when the job says so. */
export function needed(job: CraftJob): number {
  const all = job.puzzles.length;
  return job.need ? Math.min(all, job.need[grade()] ?? all) : all;
}

const solvedOf = (job: CraftJob, done: number[]) => done.slice(0, job.puzzles.length).filter((n) => n >= 1).length;

/** Whether enough puzzles of a craft job are solved (its building places may still wait). */
export function puzzlesDone(job: CraftJob, done: number[]): boolean {
  return solvedOf(job, done) >= needed(job);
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
