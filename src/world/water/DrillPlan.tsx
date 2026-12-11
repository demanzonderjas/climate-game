import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent as ReactMouseEvent, type ReactNode } from 'react';
import { Art } from '../../components/Art';
import { fmt, useT } from '../../i18n';
import { waterText } from '../isles/text';
import { play } from '../../lib/sound';
import type { P } from '../geo';
import { over, useDrag, useRun } from '../sciDrag';
import type { DrillPlanSpec } from './drill';
import { BAND, drawDrillMap } from './drillDraw';
import { DRILL_SEA, DRILL_WET } from './drillHeight';
import { DRILL_BAGS, DRILL_BAGS_DOOR } from './drillMap';
import { DRILL_STEPS, drillBagsLeft, drillFaults, drillFlood, drillFresh, drillNextStep, drillRight, drillStepDone, drillWetDoors, type DrillFault, type DrillPlan as Plan, type DrillStep, type DrillSwitch } from './drillRules';
import type { ScreenProps } from './kit';

// The storm plan of Waterland's last job: a height map of the island on Jet's table. The colours show how high
// the land lies (dark green lowest, brown highest), and everything of the plan is set on the map itself: the
// tide gate, the weirs, the pump and the bell are switches (a tap), the sheep are dragged to a high place, and
// the six sandbags are dragged to the doors that lie lowest: the colours tell which. "Test" lets the storm
// come over the map: the water rises from the lowest land upwards, and whatever is wrong in the plan gets wet.
// You change the plan and test again; after a second miss the thing to change is pointed out. Only a plan
// that works can be finished. Nothing moves on by a timer.
//
// The first plan is made step by step: beside the map stands the list of steps, the step to do now says what
// is coming (from Sami's forecast) and what to do about it, and only its thing on the map can be used (it
// glows). A sandbag for a door that lies high is sent back at once, with why. When the plan is made again
// later, it is all free: set it yourself and test it.

/** What the storm leaves: a thin layer, and water that stands. */
const FILM: [number, number, number, number] = [150, 220, 255, 0.62];
const DEEP: [number, number, number, number] = [38, 118, 222, 0.86];
/** How long the storm takes to come over the map (seconds). */
const STORM_T = 2.8;

type Step = 'set' | 'run' | 'bad' | 'good';
/** What can be dragged: a sandbag (from the heap: -1, or from a door) or the flock of sheep. */
type Item = string;
const bagFrom = (item: Item) => (item.startsWith('bag:') ? Number(item.slice(4)) : null);

export function DrillPlan({ engine, debug, onClose }: ScreenProps) {
  const t = useT();
  const s = waterText(t).parts.drill.plan;
  const spec = useMemo<DrillPlanSpec>(() => engine.drill.planSpec(), [engine]);
  const grid = spec.grid;
  const low = useMemo(() => spec.doors.map((d, i) => (d.low ? i : -1)).filter((i) => i >= 0), [spec]);
  const g = s.guide;
  /** The first plan is guided step by step. */
  const guided = !spec.again;
  const [plan, setPlan] = useState<Plan>(() => drillFresh(spec.doors.length));
  const [step, setStep] = useState<Step>('set');
  const [say, setSay] = useState(guided ? g.intro : s.intro);
  /** Sandbags taken to a door that lies high, in the guided plan. */
  const highMiss = useRef(0);
  const [bad, setBad] = useState(false);
  /** The plan as it was tested, what was wrong with it, and (after a second miss) the fault that is pointed out. */
  const [tested, setTested] = useState<Plan | null>(null);
  const [hint, setHint] = useState<DrillFault | null>(null);
  const [pulse, setPulse] = useState<DrillSwitch | null>(null);
  const misses = useRef(0);
  const land = useRef<HTMLCanvasElement>(null);
  const flood = useRef<HTMLCanvasElement>(null);
  const map = useRef<HTMLDivElement>(null);
  const mound = useRef<HTMLDivElement>(null);
  const heap = useRef<HTMLDivElement>(null);
  const doors = useRef<(HTMLDivElement | null)[]>([]);

  /** A place of the island on the map, as a part of its width and height. */
  const at = ([x, y]: P): CSSProperties => ({ left: `${((x - grid.x) / grid.w) * 100}%`, top: `${((y - grid.y) / grid.h) * 100}%` });

  // The map: the island drawn from above, every place in the colour of its band of height (see drillDraw.ts).
  useEffect(() => {
    const canvas = land.current;
    if (!canvas) return;
    let alive = true;
    void drawDrillMap(canvas, grid, { channel: spec.channel, bridges: spec.bridges, sprites: spec.sprites }, () => alive);
    return () => {
      alive = false;
    };
  }, [grid, spec]);

  // The storm over the map: in every part of the island the water rises from its lowest land to where this
  // plan lets it come.
  const q = useRun(step === 'run', STORM_T, () => finish());
  const lowest = useMemo(() => {
    const min: number[] = [];
    for (let i = 0; i < grid.high.length; i++) {
      const h = grid.high[i];
      if (h === DRILL_SEA || h === DRILL_WET) continue;
      const z = grid.zone[i];
      if (min[z] === undefined || h < min[z]) min[z] = h;
    }
    return min;
  }, [grid]);
  useEffect(() => {
    const canvas = flood.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const { cols, rows, high, zone } = grid;
    if (canvas.width !== cols) canvas.width = cols;
    if (canvas.height !== rows) canvas.height = rows;
    ctx.clearRect(0, 0, cols, rows);
    if (step === 'set' || !tested) return;
    const up = step === 'run' ? q : 1;
    const levels = drillFlood(tested);
    const img = ctx.createImageData(cols, rows);
    for (let i = 0; i < high.length; i++) {
      const h = high[i];
      if (h === DRILL_SEA || h === DRILL_WET) continue;
      const z = zone[i];
      const from = lowest[z] ?? 0;
      const film = from + (levels.film[z] - from) * up;
      if (h >= film) continue;
      const deep = from + (levels.deep[z] - from) * up;
      const [red, green, blue, alpha] = h < deep ? DEEP : FILM;
      img.data[i * 4] = red;
      img.data[i * 4 + 1] = green;
      img.data[i * 4 + 2] = blue;
      img.data[i * 4 + 3] = alpha * 255;
    }
    ctx.putImageData(img, 0, 0);
  }, [grid, lowest, q, step, tested]);

  /** Any change to the plan: the last test is wiped off the map. */
  const change = (next: Plan, line: string, vars: Record<string, string | number> = {}) => {
    setPlan(next);
    setBad(false);
    const ready = guided && !drillNextStep(next, low);
    setSay(ready ? `${fmt(line, vars)} ${g.ready}` : fmt(line, vars));
    setHint(null);
    if (step === 'bad') setStep('set');
  };
  const editing = step === 'set' || step === 'bad';
  /** The step of the guided plan to do now (null: free, or all done). */
  const now: DrillStep | null = guided ? drillNextStep(plan, low) : null;
  /** In the guided plan: may this be used now? If not, say what to do first. */
  const allowed = (k: DrillStep) => {
    if (!guided || !now || k === now) return true;
    play('hmm');
    setBad(false);
    setSay(fmt(g.notYet, { do: g.list[now].toLowerCase() }));
    return false;
  };

  const flip = (k: DrillSwitch) => {
    if (!editing || !allowed(k)) return;
    const on = !plan[k];
    if (k === 'bell') play(on ? 'bell' : 'click');
    else if (k === 'pump') play(on ? 'power-up' : 'power-down');
    else play(on ? 'clunk' : 'creak');
    setPulse(k);
    change({ ...plan, [k]: on }, s.set[`${k}${on ? 'On' : 'Off'}`]);
  };
  useEffect(() => {
    if (!pulse) return;
    const id = window.setTimeout(() => setPulse(null), 900);
    return () => window.clearTimeout(id);
  }, [pulse, plan]);

  // A switch that lies under the guided plan's bubble is hidden while the bubble is there: its step is still to
  // come (or done), and a switch half peeking out from behind the bubble only gets in the way.
  useLayoutEffect(() => {
    const el = map.current;
    if (!el) return;
    const tuck = () => {
      const bubbles = [...el.querySelectorAll('.wdrill-callout > span')].map((b) => b.getBoundingClientRect());
      el.querySelectorAll<HTMLElement>('.wdrill-spot').forEach((spot) => {
        const r = spot.getBoundingClientRect();
        const under = !spot.classList.contains('is-now') && bubbles.some((b) => r.left < b.right && r.right > b.left && r.top < b.bottom && r.bottom > b.top);
        if (under) spot.dataset.under = '';
        else delete spot.dataset.under;
      });
    };
    tuck();
    // Once more when the bubble has popped in to its full size.
    const later = window.setTimeout(tuck, 350);
    window.addEventListener('resize', tuck);
    return () => {
      window.clearTimeout(later);
      window.removeEventListener('resize', tuck);
    };
  });

  /** The door at a place on the screen, if any: the nearest one within reach. */
  const doorAt = (x: number, y: number): number => {
    let best = -1;
    let least = Infinity;
    doors.current.forEach((el, i) => {
      const r = el?.getBoundingClientRect();
      if (!r) return;
      const pad = Math.max(10, 26 - r.width / 2);
      if (x < r.left - pad || x > r.right + pad || y < r.top - pad || y > r.bottom + pad + 8) return;
      const far = Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height * 0.7));
      if (far < least) [best, least] = [i, far];
    });
    return best;
  };

  /** A sandbag (from the heap or from another door) is put at a door; or back on the heap. */
  const moveBag = (from: number, to: number) => {
    const bags = [...plan.bags];
    if (to < 0) {
      if (from < 0) return void (setBad(false), setSay(s.set.bagMiss));
      bags[from] -= 1;
      play('thud');
      return change({ ...plan, bags }, s.set.bagBack);
    }
    if (to === from) return;
    if (guided && !low.includes(to)) {
      // A door that lies high: the sandbag goes back, and (after two of these) the low doors blink.
      play('hmm');
      highMiss.current += 1;
      setBad(true);
      if (highMiss.current >= 2) {
        setHint('bagsLeft');
        return void setSay(`${g.bagHigh} ${g.bagHint}`);
      }
      return void setSay(g.bagHigh);
    }
    if (bags[to] >= DRILL_BAGS_DOOR) {
      play('hmm');
      return void (setBad(false), setSay(s.set.bagFull));
    }
    if (from < 0 && drillBagsLeft(plan) <= 0) {
      play('hmm');
      return void (setBad(false), setSay(s.set.bagNone));
    }
    if (from >= 0) bags[from] -= 1;
    bags[to] += 1;
    play('thud');
    const next = { ...plan, bags };
    change(next, bags[to] >= DRILL_BAGS_DOOR ? s.set.bagTwo : s.set.bag, { n: drillBagsLeft(next) });
  };

  const moveSheep = (x: number, y: number) => {
    if (over(mound.current, x, y, 14)) {
      if (plan.sheep) return;
      play('baa');
      return change({ ...plan, sheep: true }, s.set.sheepOn);
    }
    play(plan.sheep ? 'baa' : 'hmm');
    change({ ...plan, sheep: false }, plan.sheep ? s.set.sheepOff : s.set.sheepMiss);
  };

  /** Something is let go (or, after a tap picked it up, a place is tapped) at a place on the screen. */
  const put = (item: Item, x: number, y: number) => {
    if (!editing) return;
    if (!allowed(item === 'sheep' ? 'sheep' : 'bags')) return;
    const from = bagFrom(item);
    if (from === null) return moveSheep(x, y);
    moveBag(from, over(heap.current, x, y, 10) ? -1 : doorAt(x, y));
  };
  const { drag, grab, chosen, setChosen } = useDrag<Item>(put);

  /** A tap on the map: what was picked up goes there; with nothing picked up, a tap on a door adds a sandbag (or takes one away when it has two). */
  const tapMap = (e: ReactMouseEvent) => {
    if (!editing) return;
    if (chosen !== null) {
      put(chosen, e.clientX, e.clientY);
      return setChosen(null);
    }
    const i = doorAt(e.clientX, e.clientY);
    if (i < 0 || !allowed('bags')) return;
    if (plan.bags[i] < DRILL_BAGS_DOOR && drillBagsLeft(plan) > 0) moveBag(-1, i);
    else if (plan.bags[i] > 0) moveBag(i, -1);
    else moveBag(-1, i);
  };

  const test = () => {
    if (!editing || now) return;
    setChosen(null);
    setTested(plan);
    setBad(false);
    setHint(null);
    setSay(s.testing);
    setStep('run');
    play('whoosh');
    play('pour', { at: 0.3, dur: STORM_T - 0.4 });
  };
  /** The storm has come over the map: what went wrong, one thing at a time; or nothing did. */
  const finish = () => {
    const faults = drillFaults(plan, low);
    if (!faults.length) {
      play('win');
      setSay(s.works);
      return setStep('good');
    }
    play('bad');
    play('splash', { at: 0.1 });
    misses.current += 1;
    setBad(true);
    setSay(s.faults[faults[0]]);
    // Wrong again: the thing to change is pointed out.
    if (misses.current >= 2) {
      setHint(faults[0]);
      setSay(`${s.faults[faults[0]]} ${s.hints[faults[0]]}`);
    }
    setStep('bad');
  };

  const shown = step === 'set' ? null : tested;
  const wetDoors = shown && step !== 'run' ? drillWetDoors(shown, low) : [];
  const left = drillBagsLeft(plan);
  const hinted = (...faults: DrillFault[]) => (hint && faults.includes(hint) ? ' is-hint' : '');
  /** How a thing of the plan looks in the guided plan: glowing when it is its step, faded while its step is still to come. */
  const lit = (k: DrillStep) => (!guided || !editing ? '' : k === now ? ' is-now' : drillStepDone(plan, k, low) ? '' : ' is-later');
  const bagsHint = hinted('bagsHigh', 'bagsLeft') || (guided && now === 'bags' && highMiss.current >= 2 ? ' is-hint' : '');
  const state = (k: DrillSwitch) => s.states[k][plan[k] ? 1 : 0];

  const gateSign = (
    <svg viewBox="0 0 40 40" className="wdrill-sign" aria-hidden>
      <path d="M0 13h40v14H0z" fill="#4aa8e8" />
      <g className="wdrill-sign__doors" stroke="#5b3a1e" strokeWidth="5" strokeLinecap="round">
        <line className="wdrill-sign__door wdrill-sign__door--a" x1="20" y1="6" x2="20" y2="20" />
        <line className="wdrill-sign__door wdrill-sign__door--b" x1="20" y1="34" x2="20" y2="20" />
      </g>
      <circle cx="20" cy="6" r="4.5" fill="#8a5a34" stroke="#1f3350" strokeWidth="2" />
      <circle cx="20" cy="34" r="4.5" fill="#8a5a34" stroke="#1f3350" strokeWidth="2" />
    </svg>
  );
  const weirSign = (
    <svg viewBox="0 0 40 40" className="wdrill-sign" aria-hidden>
      <path d="M0 13h40v14H0z" fill="#4aa8e8" />
      <path className="wdrill-sign__flow" d="M8 20h8m4 0h8m4 0h6" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
      <rect className="wdrill-sign__board" x="15" y="9" width="10" height="22" rx="2" fill="#c98d4f" stroke="#1f3350" strokeWidth="2" />
      <rect x="13" y="5" width="14" height="6" rx="2" fill="#8a5a34" stroke="#1f3350" strokeWidth="2" />
      <rect x="13" y="29" width="14" height="6" rx="2" fill="#8a5a34" stroke="#1f3350" strokeWidth="2" />
    </svg>
  );
  const riseSign = (colour: string) => (
    <svg viewBox="0 0 40 40" className="wdrill-rise" aria-hidden>
      <path d="M2 30c4-5 8-5 12 0s8 5 12 0 8-5 12 0v8H2z" fill={colour} stroke="#1f3350" strokeWidth="2" strokeLinejoin="round" />
      <path d="M20 22V5m-7 7 7-8 7 8" fill="none" stroke="#e8483f" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
  const toggle = (k: DrillSwitch, picture: ReactNode) => (
    <button key={k} className={`wdrill-switch${plan[k] ? ' is-on' : ''}${hinted(k)}`} onClick={() => flip(k)} disabled={!editing}>
      <span className="wdrill-switch__pic">{picture}</span>
      <b>{s.things[k]}</b>
      <small key={state(k)}>{state(k)}</small>
    </button>
  );

  /** Where the bubble of the guided plan points: the thing of the step to do now, on the map (the sandbags have theirs on the heap). */
  const pointAt: P | null = !editing || !now ? null : now === 'gate' ? spec.gate : now === 'weirs' ? spec.weirs[0] : now === 'pump' ? spec.pump : now === 'sheep' ? spec.meadow : now === 'bell' ? spec.bell : null;
  const arrow = (
    <svg className="wdrill-callout__arrow" viewBox="0 0 40 44" aria-hidden>
      <path d="M13 3h14v19h9L20 41 4 22h9z" fill="#ffd23f" stroke="#1f3350" strokeWidth="3.5" strokeLinejoin="round" />
    </svg>
  );
  /** A bubble with an arrow pointing down at a place on the map; it stays inside the map at the edges. */
  const callout = (p: P, text: string, kind: string) => {
    const x = (p[0] - grid.x) / grid.w;
    return (
      <div key={`${kind}:${text}`} className={`wdrill-callout wdrill-callout--${kind}`} style={{ ...at(p), ['--px' as string]: Math.min(0.88, Math.max(0.12, x)) }}>
        <span>{text}</span>
        {arrow}
      </div>
    );
  };

  const stepPic: Record<DrillStep, ReactNode> = {
    gate: gateSign,
    weirs: weirSign,
    pump: <Art id="gemaalpomp" />,
    sheep: <Art id="schaap" />,
    bags: <Art id="zandzak" />,
    bell: <Art id="stormbel" />,
  };

  return (
    <div className={`sci sci--town wdrill is-${step}`}>
      <header className="cp__head">
        <h2>{s.title}</h2>
        <button
          className="icon-btn"
          onClick={() => {
            engine.drill.planDone(false);
            onClose();
          }}
          aria-label={s.back}
        >
          ✕
        </button>
      </header>

      <p className={bad ? 'cp__say is-bad' : 'cp__say'} key={say}>
        {say}
      </p>

      <div className="wdrill-main">
        <div className="wdrill-board">
          <div className={`wdrill-map${chosen !== null || drag ? ' is-placing' : ''}${now === 'bags' ? ' is-bags' : ''}`} ref={map} onClick={tapMap} style={{ aspectRatio: `${grid.w} / ${grid.h}`, ['--ratio' as string]: grid.w / grid.h }}>
            <canvas className="wdrill-land" ref={land} />
            <canvas className="wdrill-flood" ref={flood} />

            {(Object.keys(spec.names) as (keyof typeof spec.names)[]).map((k) => (
              <span key={k} className={`wdrill-name wdrill-name--${k}`} style={at(spec.names[k])}>
                {s.names[k]}
              </span>
            ))}

            {/* The mound: where the sheep are dry. Only the colours say that it is high. */}
            <div className={`wdrill-mound${hinted('sheep')}${guided && now === 'sheep' && editing ? ' is-target' : ''}`} ref={mound} style={at(spec.mound)} />

            {/* The switches, where they are on the island. */}
            <button className={`wdrill-spot wdrill-spot--gate${lit('gate')}${plan.gate ? ' is-on' : ''}${pulse === 'gate' ? ' is-pulse' : ''}${hinted('gate')}`} style={at(spec.gate)} onClick={(e) => (e.stopPropagation(), flip('gate'))} aria-label={`${s.things.gate}: ${state('gate')}`}>
              {gateSign}
            </button>
            {spec.weirs.map((w, i) => (
              <button key={i} className={`wdrill-spot wdrill-spot--weir${lit('weirs')}${plan.weirs ? ' is-on' : ''}${pulse === 'weirs' ? ' is-pulse' : ''}${hinted('weirs')}`} style={at(w)} onClick={(e) => (e.stopPropagation(), flip('weirs'))} aria-label={`${s.things.weirs}: ${state('weirs')}`}>
                {weirSign}
              </button>
            ))}
            <Art id="poldermolen" className="wdrill-mill" style={at(spec.mill)} />
            <button className={`wdrill-spot wdrill-spot--pump${lit('pump')}${plan.pump ? ' is-on' : ''}${pulse === 'pump' ? ' is-pulse' : ''}${hinted('pump')}`} style={at(spec.pump)} onClick={(e) => (e.stopPropagation(), flip('pump'))} aria-label={`${s.things.pump}: ${state('pump')}`}>
              <Art id="gemaalpomp" />
            </button>

            {/* The doors of the town, each with room for two sandbags on its step. */}
            {spec.doors.map((door, i) => {
              const wet = wetDoors.includes(i);
              const dry = !!shown && step !== 'run' && door.low && !wet;
              return (
                <div key={door.id} className={`wdrill-door${wet ? ' is-wet' : ''}${dry ? ' is-dry' : ''}${door.low ? bagsHint : ''}`} style={at(door.at)} ref={(el) => void (doors.current[i] = el)}>
                  <Art id={door.art} className="wdrill-house" />
                  {/* Its doorstep: room for two sandbags. */}
                  <span className="wdrill-step">
                    {Array.from({ length: DRILL_BAGS_DOOR }, (_, k) =>
                      k < plan.bags[i] && !(drag?.item === `bag:${i}` && k === plan.bags[i] - 1) ? (
                        <span key={k} className="wdrill-bag" onPointerDown={editing ? grab(`bag:${i}`) : undefined} onClick={(e) => e.stopPropagation()}>
                          <Art id="zandzak" />
                        </span>
                      ) : (
                        <span key={k} className="wdrill-slot" />
                      ),
                    )}
                  </span>
                  {(wet || dry) && <i className="wdrill-mark" />}
                </div>
              );
            })}
            <button className={`wdrill-spot wdrill-spot--bell${lit('bell')}${plan.bell ? ' is-on' : ''}${pulse === 'bell' ? ' is-pulse' : ''}${hinted('bell')}`} style={at(spec.bell)} onClick={(e) => (e.stopPropagation(), flip('bell'))} aria-label={`${s.things.bell}: ${state('bell')}`}>
              <Art id="stormbel" />
            </button>

            {/* The sheep: in the low grass by the river, or where you dragged them. */}
            {drag?.item !== 'sheep' && (
              <button
                className={`wdrill-sheep${lit('sheep')}${chosen === 'sheep' ? ' is-chosen' : ''}${plan.sheep ? ' is-safe' : ''}${shown && step !== 'run' && !shown.sheep ? ' is-wet' : ''}${hinted('sheep')}`}
                style={at(plan.sheep ? spec.mound : spec.meadow)}
                onPointerDown={editing && (!guided || now === 'sheep') ? grab('sheep') : undefined}
                onClick={(e) => (e.stopPropagation(), editing && allowed('sheep'))}
                aria-label={s.things.sheep}
              >
                <Art id="schaap" />
                <Art id="schaap" />
                <Art id="schaap" />
                {shown && step !== 'run' && !shown.sheep && <i className="wdrill-mark" />}
              </button>
            )}

            {/* The guided plan: a bubble with an arrow above the thing to use now (and, for the sheep, above where they go). */}
            {pointAt && !drag && callout(pointAt, g.point[now!], now!)}
            {now === 'sheep' && editing && !drag && callout(spec.mound, g.here, 'here')}
          </div>
        </div>

        <div className={`wdrill-side${guided ? ' is-guided' : ''}`}>
          {guided && (
            /* The checklist of the first plan: picture, a few words, and a tick once it is done. The step to do now is lit. */
            <ol className="wdrill-steps">
              {DRILL_STEPS.map((k) => {
                const done = drillStepDone(plan, k, low);
                return (
                  <li key={k} className={done ? 'is-done' : k === now ? 'is-now' : ''}>
                    <i className="wdrill-steps__box" />
                    <span className="wdrill-steps__pic">{stepPic[k]}</span>
                    <span className="wdrill-steps__name">{g.list[k]}</span>
                  </li>
                );
              })}
            </ol>
          )}
          {/* Sami's forecast, on a note. */}
          {!guided && <div className="wdrill-note">
            <b>{s.forecast.title}</b>
            <span>
              <Art id="wx-storm" />
              {s.forecast.storm}
            </span>
            <span>
              {riseSign('#4aa8e8')}
              {s.forecast.river}
            </span>
            <span>
              {riseSign('#8fd3f7')}
              {s.forecast.sea}
            </span>
          </div>}

          {/* The key of the map. */}
          <div className={`wdrill-key${now === 'bags' ? ' is-now' : ''}`}>
            <span>{s.key.low}</span>
            <i className="wdrill-key__bands">
              {BAND.map((c, k) => (
                <i key={k} style={{ background: `rgb(${c.join(',')})` }} />
              ))}
            </i>
            <span>{s.key.high}</span>
            <i className="wdrill-key__water" />
            <span>{s.key.water}</span>
          </div>

          {!guided && (
            <div className="wdrill-tray">
              {toggle('gate', gateSign)}
              {toggle('weirs', weirSign)}
              {toggle('pump', <Art id="gemaalpomp" />)}
              {toggle('bell', <Art id="stormbel" />)}
            </div>
          )}

          {/* The heap of sandbags: drag them to the doors one by one. */}
          {/* (In the guided plan the heap goes once the sandbags are all laid.) */}
          {!(guided && drillStepDone(plan, 'bags', low)) && <div className={`wdrill-heap${bagsHint}${lit('bags')}`} ref={heap}>
            <b>
              {s.things.bags} <span key={left}>{left}</span>
            </b>
            {/* (It stays while a sandbag is dragged, so the bags do not jump.) */}
            {now === 'bags' && editing && (
              <div className="wdrill-callout wdrill-callout--heap">
                <span>{g.point.bags}</span>
              </div>
            )}
            <div className={`wdrill-heap__bags${now === 'bags' && editing ? ' is-pointed' : ''}`}>
              {Array.from({ length: DRILL_BAGS }, (_, k) => {
                const gone = k >= left || (drag?.item === 'bag:-1' && k === left - 1);
                return (
                  <span key={k} className={`wdrill-bag${gone ? ' is-gone' : ''}${chosen === 'bag:-1' && k === left - 1 ? ' is-chosen' : ''}`} onPointerDown={editing && !gone && (!guided || now === 'bags') ? grab('bag:-1') : undefined} onClick={() => editing && allowed('bags')}>
                    <Art id="zandzak" />
                    {/* The arrow points at the next sandbag to take, and moves along as the heap gets smaller. */}
                    {now === 'bags' && editing && !drag && k === left - 1 && <span className="wdrill-heap__point">{arrow}</span>}
                  </span>
                );
              })}
            </div>
          </div>}

          {step === 'good' ? (
            <button
              className="btn btn--big btn--green btn--pulse wdrill-go"
              onClick={() => {
                engine.drill.planDone(true);
                onClose();
              }}
            >
              {s.done}
            </button>
          ) : (
            <button className={`btn btn--big btn--green wdrill-go${guided && !now && editing ? ' btn--pulse' : ''}`} onClick={test} disabled={!editing || !!now}>
              {s.test}
            </button>
          )}
        </div>
      </div>

      {drag && (
        <div className={`sci__ghost wdrill-ghost${drag.item === 'sheep' ? ' wdrill-ghost--sheep' : ''}`} style={{ left: drag.x, top: drag.y }}>
          <Art id={drag.item === 'sheep' ? 'schaap' : 'zandzak'} />
        </div>
      )}
      {debug && editing && (
        <button className="btn btn--ghost cp__debug" onClick={() => change(drillRight(spec.doors.length, low), s.intro)}>
          Debug: plan
        </button>
      )}
    </div>
  );
}

