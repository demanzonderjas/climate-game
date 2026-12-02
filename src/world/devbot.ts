/* eslint-disable @typescript-eslint/no-explicit-any */
import type { Engine } from './engine';

// Only loaded while developing: a robot that plays an island by following the yellow
// arrow, to check that every job can be finished. In the browser console:
//
//   await __bot.play()        plays the island you are on until it is healthy
//   __bot.tick(60)            lets one second of game time pass
//
// It reaches into the engine's insides on purpose; nothing in the game uses it.

/**
 * Gives the screen a moment to catch up. Not a timer: browsers slow timers down in a tab
 * that is not in view, and the robot should not care whether anybody is watching.
 */
const wait = (turns: number) =>
  new Promise<void>((done) => {
    let left = Math.max(1, Math.round(turns / 10));
    const channel = new MessageChannel();
    channel.port1.onmessage = () => (--left <= 0 ? done() : channel.port2.postMessage(0));
    channel.port2.postMessage(0);
  });

export function installBot(engine: () => Engine | null) {
  const e = () => engine() as any;

  /** Lets game time pass without waiting for the screen. */
  const tick = (frames = 1) => {
    const g = e();
    for (let i = 0; i < frames; i++) {
      g.time += 0.016;
      g.update(0.016);
    }
    g.draw();
    g.emit();
  };

  const skipTalk = () => {
    const g = e();
    let said = 0;
    while (g.dialog && said < 40) {
      g.advance();
      said += 1;
    }
    return said;
  };

  /** Stands the player next to (x, y), somewhere they can really stand. */
  const standBy = (x: number, y: number, want?: (near: any) => boolean): boolean => {
    const g = e();
    const spots: [number, number][] = [[0, 30], [0, 44], [34, 22], [-34, 22], [44, 0], [-44, 0], [0, -36], [30, -30], [-30, -30], [0, 60], [60, 20], [-60, 20], [0, 78], [0, 16]];
    for (const [dx, dy] of spots) {
      const px = x + dx;
      const py = y + dy;
      if (!g.walkable(px, py)) continue;
      if (g.solids().some((c: any) => Math.hypot(c.x - px, c.y - py) < c.r + 13)) continue;
      g.p.x = px;
      g.p.y = py;
      g.near = g.findNear();
      if (g.near && (!want || want(g.near))) return true;
    }
    return false;
  };

  const press = (): { label: string | null; hint: string | null } => {
    const g = e();
    g.near = g.findNear();
    const label = g.near ? g.button(g.near).label : null;
    g.toast = null;
    g.action();
    const hint = g.toast && !g.toast.good ? g.toast.text : null;
    return { label, hint };
  };

  /** Waits until something is true on the screen (it gives up after a while). */
  const until = async (ready: () => unknown) => {
    for (let i = 0; i < 400 && !ready(); i++) await wait(50);
    return Boolean(ready());
  };

  /** A puzzle screen is open: solve it with the testing button and walk out. */
  const leaveRoom = async () => {
    const find = () => [...document.querySelectorAll('.ws button')].find((b) => b.textContent?.includes('Debug')) as HTMLButtonElement | undefined;
    if (!(await until(find))) return false;
    find()!.click();
    await until(() => document.querySelector('.ws__take'));
    (document.querySelector('.ws__take') as HTMLButtonElement | null)?.click();
    await until(() => !document.querySelector('.ws'));
    return true;
  };

  /** Plays until the island is healthy, pressing what the arrow points at. Returns what it did. */
  const play = async (maxPresses = 600) => {
    const log: string[] = [];
    const note = (line: string) => {
      const last = log[log.length - 1];
      if (last && last.replace(/ x\d+$/, '') === line) log[log.length - 1] = `${line} x${(Number(last.match(/ x(\d+)$/)?.[1]) || 1) + 1}`;
      else log.push(line);
    };
    let stuck = 0;
    let presses = 0;
    skipTalk();
    while (presses < maxPresses) {
      const g = e();
      if (g.health() >= 100) break;
      if (g.finished) g.closeFinish();
      const goal = g.target();
      if (!goal) {
        // Something is still going on (a windmill going up): let time pass.
        tick(60);
        skipTalk();
        if (++stuck > 8) {
          note('STUCK: no arrow');
          break;
        }
        continue;
      }
      let did: { label: string | null; hint: string | null } = { label: null, hint: 'could not get there' };
      // A group of bins: try them one by one, like a child would.
      const bins: { x: number; y: number }[] = goal.wide ? binsOf(g) : [goal];
      for (const bin of bins) {
        const skip = (near: any) => !['shop', 'boat', 'greet', 'lift', 'sow'].includes(near.kind) && (!goal.wide || near.kind === 'throw' || near.isle?.op === 'drop');
        if (!standBy(bin.x, bin.y, skip)) continue;
        did = press();
        presses += 1;
        if (!did.hint) break;
      }
      note(`${did.label ?? '?'}${did.hint ? ` !! ${did.hint}` : ''}`);
      // A building may have opened its puzzle: the screen needs a moment to show it.
      if (did.label && /binnen/i.test(did.label) && !did.hint) await until(() => document.querySelector('.ws'));
      if (document.querySelector('.ws')) await leaveRoom();
      const said = skipTalk();
      tick(130);
      skipTalk();
      stuck = did.hint && !said ? stuck + 1 : 0;
      if (stuck > 8) {
        note('STUCK');
        break;
      }
    }
    const g = e();
    tick(120);
    skipTalk();
    return { presses, health: g.health(), finished: g.finished, carry: g.s.carry, log };
  };

  const binsOf = (g: any): { x: number; y: number }[] => {
    if (!g.def) return kanjerBins(g);
    const job = g.def.jobs[g.active()];
    return job?.kind === 'sort' ? job.bins : [];
  };
  const kanjerBins = (g: any): { x: number; y: number }[] => {
    // The bins of Kanjereiland are not in the engine's own data: read them off the offers.
    const found: { x: number; y: number }[] = [];
    const keep = { x: g.p.x, y: g.p.y };
    for (let x = 480; x <= 900; x += 10) {
      g.p.x = x;
      g.p.y = 1080;
      const near = g.findNear();
      if (near?.kind === 'throw' && !found.some((b) => b.x === near.x)) found.push({ x: near.x, y: near.y });
    }
    g.p.x = keep.x;
    g.p.y = keep.y;
    return found;
  };

  (window as any).__bot = { tick, play, press, standBy, skipTalk, wait };
}
