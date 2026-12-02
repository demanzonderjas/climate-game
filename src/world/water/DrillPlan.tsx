import { useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent as ReactMouseEvent, type ReactNode } from 'react';
import { Art } from '../../components/Art';
import { fmt, useT } from '../../i18n';
import { isles as NL } from '../../i18n/nl-isles';
import { play } from '../../lib/sound';
import type { P } from '../geo';
import { over, useDrag, useRun } from '../sciDrag';
import type { DrillPlanSpec } from './drill';
import { DRILL_SEA, DRILL_WET, drillBand } from './drillHeight';
import { DRILL_BAGS, DRILL_BAGS_DOOR } from './drillMap';
import { drillBagsLeft, drillFaults, drillFlood, drillFresh, drillRight, drillWetDoors, type DrillFault, type DrillPlan as Plan, type DrillSwitch } from './drillRules';
import type { ScreenProps } from './kit';

// The storm plan of Waterland's last job: a height map of the island on Jet's table. The colours show how high
// the land lies (dark green lowest, brown highest), and everything of the plan is set on the map itself: the
// tide gate, the weirs, the pump and the bell are switches (a tap), the sheep are dragged to a high place, and
// the six sandbags are dragged to the doors that lie lowest: the colours tell which. "Test" lets the storm
// come over the map: the water rises from the lowest land upwards, and whatever is wrong in the plan gets wet.
// You change the plan and test again; after a second miss the thing to change is pointed out. Only a plan
// that works can be finished. Nothing moves on by a timer.

/** The colours of the five bands of height, from very low to very high; water on the island, and the sea. */
const BAND: [number, number, number][] = [[47, 143, 98], [134, 207, 106], [244, 230, 138], [240, 176, 92], [196, 110, 62]];
const WATER: [number, number, number] = [74, 168, 232];
const SEA: [number, number, number] = [150, 214, 247];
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
  const s = (t.isles.water.water ?? NL.water.water!).parts.drill.plan;
  const spec = useMemo<DrillPlanSpec>(() => engine.drillPlanSpec(), [engine]);
  const grid = spec.grid;
  const low = useMemo(() => spec.doors.map((d, i) => (d.low ? i : -1)).filter((i) => i >= 0), [spec]);
  const [plan, setPlan] = useState<Plan>(() => drillFresh(spec.doors.length));
  const [step, setStep] = useState<Step>('set');
  const [say, setSay] = useState(s.intro);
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

  // The height map: every little square in the colour of its band, a darker line where one band meets the
  // next (and around the coast), the water in blue.
  useEffect(() => {
    const canvas = land.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const { cols, rows, high } = grid;
    canvas.width = cols;
    canvas.height = rows;
    const img = ctx.createImageData(cols, rows);
    const kind = (i: number) => (high[i] === DRILL_SEA ? -2 : high[i] === DRILL_WET ? -1 : drillBand(high[i]));
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const i = r * cols + c;
        const k = kind(i);
        let [red, green, blue] = k === -2 ? SEA : k === -1 ? WATER : BAND[k];
        if (k === -2) {
          // Little waves on the sea.
          const wave = Math.sin(c * 0.16 + Math.sin(r * 0.21) * 2) * Math.sin(r * 0.55);
          if (wave > 0.86) [red, green, blue] = [205, 236, 252];
        }
        const right = c + 1 < cols ? kind(i + 1) : k;
        const below = r + 1 < rows ? kind(i + cols) : k;
        if (right !== k || below !== k) {
          // The coast and the banks get a dark line, a step in height a soft one.
          const edge = k < 0 || right < 0 || below < 0 ? 0.55 : 0.8;
          red *= edge;
          green *= edge;
          blue *= edge;
        }
        img.data[i * 4] = red;
        img.data[i * 4 + 1] = green;
        img.data[i * 4 + 2] = blue;
        img.data[i * 4 + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    // The side channel of the river, if it has been dug: more room for the water.
    if (spec.channel) {
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.beginPath();
      spec.channel.line.forEach(([x, y], i) => {
        const [cx, cy] = [((x - grid.x) / grid.w) * cols, ((y - grid.y) / grid.h) * rows];
        if (i) ctx.lineTo(cx, cy);
        else ctx.moveTo(cx, cy);
      });
      const wide = ((spec.channel.half * 2) / grid.w) * cols;
      ctx.strokeStyle = `rgb(${WATER.map((v) => Math.round(v * 0.55)).join(',')})`;
      ctx.lineWidth = wide + 2;
      ctx.stroke();
      ctx.strokeStyle = `rgb(${WATER.join(',')})`;
      ctx.lineWidth = wide;
      ctx.stroke();
    }
    // The bridges and planks over the water.
    ctx.fillStyle = '#b98352';
    ctx.strokeStyle = '#5b3a1e';
    ctx.lineWidth = 1;
    for (const b of spec.bridges) {
      const [x, y, w, h] = [(b.x - grid.x) / grid.w * cols, (b.y - grid.y) / grid.h * rows, (b.w / grid.w) * cols, (b.h / grid.h) * rows];
      ctx.fillRect(x, y, w, h);
      ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    }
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
    setSay(fmt(line, vars));
    setHint(null);
    if (step === 'bad') setStep('set');
  };
  const editing = step === 'set' || step === 'bad';

  const flip = (k: DrillSwitch) => {
    if (!editing) return;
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
    if (i < 0) return;
    if (plan.bags[i] < DRILL_BAGS_DOOR && drillBagsLeft(plan) > 0) moveBag(-1, i);
    else if (plan.bags[i] > 0) moveBag(i, -1);
    else moveBag(-1, i);
  };

  const test = () => {
    if (!editing) return;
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
  const bagsHint = hinted('bagsHigh', 'bagsLeft');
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

  return (
    <div className={`sci sci--town wdrill is-${step}`}>
      <header className="cp__head">
        <h2>{s.title}</h2>
        <button
          className="icon-btn"
          onClick={() => {
            engine.drillPlanDone(false);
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
          <div className={`wdrill-map${chosen !== null || drag ? ' is-placing' : ''}`} ref={map} onClick={tapMap} style={{ aspectRatio: `${grid.w} / ${grid.h}`, ['--ratio' as string]: grid.w / grid.h }}>
            <canvas className="wdrill-land" ref={land} />
            <canvas className="wdrill-flood" ref={flood} />

            {(Object.keys(spec.names) as (keyof typeof spec.names)[]).map((k) => (
              <span key={k} className={`wdrill-name wdrill-name--${k}`} style={at(spec.names[k])}>
                {s.names[k]}
              </span>
            ))}

            {/* The mound: where the sheep are dry. Only the colours say that it is high. */}
            <div className={`wdrill-mound${hinted('sheep')}`} ref={mound} style={at(spec.mound)} />

            {/* The switches, where they are on the island. */}
            <button className={`wdrill-spot wdrill-spot--gate${plan.gate ? ' is-on' : ''}${pulse === 'gate' ? ' is-pulse' : ''}${hinted('gate')}`} style={at(spec.gate)} onClick={(e) => (e.stopPropagation(), flip('gate'))} aria-label={`${s.things.gate}: ${state('gate')}`}>
              {gateSign}
            </button>
            {spec.weirs.map((w, i) => (
              <button key={i} className={`wdrill-spot wdrill-spot--weir${plan.weirs ? ' is-on' : ''}${pulse === 'weirs' ? ' is-pulse' : ''}${hinted('weirs')}`} style={at(w)} onClick={(e) => (e.stopPropagation(), flip('weirs'))} aria-label={`${s.things.weirs}: ${state('weirs')}`}>
                {weirSign}
              </button>
            ))}
            <Art id="poldermolen" className="wdrill-mill" style={at(spec.mill)} />
            <button className={`wdrill-spot wdrill-spot--pump${plan.pump ? ' is-on' : ''}${pulse === 'pump' ? ' is-pulse' : ''}${hinted('pump')}`} style={at(spec.pump)} onClick={(e) => (e.stopPropagation(), flip('pump'))} aria-label={`${s.things.pump}: ${state('pump')}`}>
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
            <button className={`wdrill-spot wdrill-spot--bell${plan.bell ? ' is-on' : ''}${pulse === 'bell' ? ' is-pulse' : ''}${hinted('bell')}`} style={at(spec.bell)} onClick={(e) => (e.stopPropagation(), flip('bell'))} aria-label={`${s.things.bell}: ${state('bell')}`}>
              <Art id="stormbel" />
            </button>

            {/* The sheep: in the low grass by the river, or where you dragged them. */}
            {drag?.item !== 'sheep' && (
              <button
                className={`wdrill-sheep${chosen === 'sheep' ? ' is-chosen' : ''}${plan.sheep ? ' is-safe' : ''}${shown && step !== 'run' && !shown.sheep ? ' is-wet' : ''}${hinted('sheep')}`}
                style={at(plan.sheep ? spec.mound : spec.meadow)}
                onPointerDown={editing ? grab('sheep') : undefined}
                onClick={(e) => e.stopPropagation()}
                aria-label={s.things.sheep}
              >
                <Art id="schaap" />
                <Art id="schaap" />
                <Art id="schaap" />
                {shown && step !== 'run' && !shown.sheep && <i className="wdrill-mark" />}
              </button>
            )}
          </div>
        </div>

        <div className="wdrill-side">
          {/* Sami's forecast, on a note. */}
          <div className="wdrill-note">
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
          </div>

          {/* The key of the map. */}
          <div className="wdrill-key">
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

          <div className="wdrill-tray">
            {toggle('gate', gateSign)}
            {toggle('weirs', weirSign)}
            {toggle('pump', <Art id="gemaalpomp" />)}
            {toggle('bell', <Art id="stormbel" />)}
          </div>

          {/* The heap of sandbags: drag them to the doors one by one. */}
          <div className={`wdrill-heap${bagsHint}`} ref={heap}>
            <b>
              {s.things.bags} <span key={left}>{left}</span>
            </b>
            <div className="wdrill-heap__bags">
              {Array.from({ length: DRILL_BAGS }, (_, k) => {
                const gone = k >= left || (drag?.item === 'bag:-1' && k === left - 1);
                return (
                  <span key={k} className={`wdrill-bag${gone ? ' is-gone' : ''}${chosen === 'bag:-1' && k === left - 1 ? ' is-chosen' : ''}`} onPointerDown={editing && !gone ? grab('bag:-1') : undefined}>
                    <Art id="zandzak" />
                  </span>
                );
              })}
            </div>
          </div>

          {step === 'good' ? (
            <button
              className="btn btn--big btn--green btn--pulse wdrill-go"
              onClick={() => {
                engine.drillPlanDone(true);
                onClose();
              }}
            >
              {s.done}
            </button>
          ) : (
            <button className="btn btn--big btn--green wdrill-go" onClick={test} disabled={!editing}>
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

