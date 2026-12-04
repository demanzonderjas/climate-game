import './css/game.css';
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Art, artUrl } from '../components/Art';
import { fmt, useT } from '../i18n';
import { isles as NL } from '../i18n/nl-isles';
import { play } from '../lib/sound';
import { GhostHand, mid, type Spot } from './GhostHand';
import { over, useDrag, useRun } from './sciDrag';

// The ice core in the freezer (the second half of IceCore): the core lies on the steel table, full of tiny
// air bubbles from long ago, and beside it the air meter, whose screen becomes a chart of the CO₂ in that air.
// Each of the three cores is its own game, and each ends with today's air, far above all the old ice:
//
//   measure  (100 years old) drag each bubble into the meter's glass bell: it counts up the CO₂ and a bar
//            for that year grows. Then guess how tall today's bar will be, and measure today's air too.
//   order    (1000 years old) deeper in the ice is older: drag each bubble onto the bar of its own year,
//            the deepest bubble on the oldest year. Then pull today's bar up as high as you think it is,
//            and see how high it really is.
//   warm     (ice age) the bars are already measured; how warm was it back then? Drag each thermometer
//            onto its bar: little CO₂ is a thin blanket, so cold. Then today's air, and the question what
//            all that CO₂ does to the warmth.
//
// Dragging can always be done by tapping too: tap a bubble (or thermometer), then the meter (or the bar).
// A see-through hand shows each new move until the child does it (GhostHand); the ? button (or two wrong
// tries) shows it again, says what to do, and makes the thing and its place blink.

type Props = { core: number; onDone: (ok: boolean) => void; debug?: boolean };
type Game = 'measure' | 'order' | 'warm';
const GAMES: Game[] = ['measure', 'order', 'warm'];

/** Seconds the meter takes to measure one bubble. */
const MEASURE = 1.4;
/**
 * What the meter reads in each core's five bubbles (CO₂ in ppm, oldest first), after the real ice-core
 * record: 1890-1930, the Middle Ages, and the end of the last ice age (rounded). And today's air.
 */
const PPM = [
  [294, 296, 300, 303, 307],
  [279, 283, 280, 276, 283],
  [189, 205, 232, 248, 265],
];
const NOW = 420;
/** How full each thermometer of the ice-age core is (the coldest first): it goes with the bar of the same number. */
const TEMP = [0.1, 0.28, 0.48, 0.66, 0.84];
/** The order the thermometers lie in, mixed up. */
const THERM_ORDER = [2, 0, 4, 1, 3];
/** Thermometers are dragged as these numbers (bubbles are 0-4, today's air is TODAY). */
const THERM = 10;
const TODAY = 5;
/** The meter's screen: from this much CO₂ at the bottom to this much at the top. */
const LO = 150;
const HI = 450;
/** The blank screen in the picture of the meter (parts of its width and height), and its glass bell. */
const SCREEN = { left: 0.114, top: 0.414, width: 0.676, height: 0.313 };
const BELL = { x: 0.25, y: 0.19 };
/** The screen's drawing: its size, and where the bars stand. */
const SW = 432;
const SH = 200;
const BASE = SH - 34;
const COLS = 6;
const COL_X0 = 44;
const COL_W = (SW - 54) / COLS;
/** The bubbles in the core: where they sit (parts of its width and height) and how big. Left is the top of the ice. */
const BUBBLES: [number, number, number][] = [[0.4, 0.36, 1], [0.5, 0.64, 0.8], [0.61, 0.4, 1.15], [0.71, 0.66, 0.9], [0.81, 0.46, 1]];
/** The bubble at the left of the core is the youngest, at the right (the deep end) the oldest: its bar. */
const barOf = (i: number) => BUBBLES.length - 1 - i;
const barH = (v: number) => ((v - LO) / (HI - LO)) * (BASE - 14);
/** Cold blue to warm orange, for how warm it was. */
const warmth = (q: number) => {
  const [from, to, k] = q < 0.5 ? [[95, 179, 255], [243, 233, 210], q * 2] : [[243, 233, 210], [255, 138, 61], q * 2 - 1];
  return `rgb(${from.map((v, i) => Math.round(v + (to[i] - v) * k)).join(' ')})`;
};
/** The red in a thermometer's tube, the same red as its bulb. */
const RED = '#e8343a';

type Step = 'look' | 'guess' | 'estimate' | 'today' | 'ask' | 'now' | 'done';
/** What a hint points at: the thing to move (it blinks), and where it goes (a bar, or the glass bell). */
type Hint = { item?: number; col?: number; bell?: boolean };
/** After this many wrong tries in a row the hint comes by itself. */
const HINT_AFTER = 2;

export function CoreLab({ core: coreNo, onDone, debug }: Props) {
  const t = useT();
  const c = (t.isles.ijs.ice ?? NL.ijs.ice!).core;
  const core = Math.max(0, Math.min(coreNo, PPM.length - 1));
  const game = GAMES[core];
  const ppm = [...PPM[core], NOW];
  /** This core's own facts: one after each bubble (or thermometer) that is done right. */
  const facts = c.bubbles[Math.min(core, c.bubbles.length - 1)];
  const [step, setStep] = useState<Step>('look');
  const [say, setSay] = useState(c.intro[core]);
  /** The bubbles that went into the meter (in the ice age the meter already did them). */
  const [popped, setPopped] = useState<boolean[]>(() => BUBBLES.map(() => game === 'warm'));
  /** Which bars stand on the meter's screen (oldest first, today last). */
  const [bars, setBars] = useState<boolean[]>(() => Array.from({ length: COLS }, (_, k) => game === 'warm' && k < TODAY));
  /** The ice age: which bars have their thermometer. */
  const [therms, setTherms] = useState<boolean[]>(() => TEMP.map(() => false));
  /** What is in the meter now, and the bar it grows. */
  const [reading, setReading] = useState<{ item: number; col: number } | null>(null);
  /** The 1000-year core: how high you think today's bar is (while you pull it, and after). */
  const [guessed, setGuessed] = useState<number | null>(null);
  const pulling = useRef(false);
  /** A bar just got the wrong thing: it shakes. */
  const [shake, setShake] = useState(-1);
  /** The hint shown now, and the wrong tries since the last thing done right. */
  const [hint, setHint] = useState<Hint | null>(null);
  const misses = useRef(0);
  const meter = useRef<HTMLDivElement>(null);
  const screen = useRef<SVGSVGElement>(null);
  const done = (k: boolean[]) => k.filter(Boolean).length;

  /** The bar under a point on the screen (or -1). */
  const colAt = (x: number, y: number) => {
    const r = screen.current?.getBoundingClientRect();
    if (!r || y < r.top - 60 || y > r.bottom + 30 || x < r.left || x > r.right) return -1;
    const k = (((x - r.left) / r.width) * SW - COL_X0) / COL_W;
    return k >= 0 && k < COLS ? Math.floor(k) : -1;
  };
  const wrong = (col: number, text: string) => {
    play('hmm');
    setShake(col);
    window.setTimeout(() => setShake(-1), 500);
    misses.current += 1;
    if (misses.current >= HINT_AFTER) showHint();
    else setSay(text);
  };
  /** Something went right: the hint is done with. */
  const right = () => {
    misses.current = 0;
    setHint(null);
  };

  // ---------- hints ----------

  /** What to do next: the thing to move and where it goes, and what to say about it. */
  const nextHint = (): { hint: Hint; text: string } | null => {
    const h = c.hints;
    if (step === 'look' && game === 'warm') {
      const k = therms.indexOf(false);
      return k < 0 ? null : { hint: { item: THERM + k, col: k }, text: h.warm };
    }
    if (step === 'look') {
      // The deepest bubble still in the ice: its year is the easiest to see.
      const i = popped.lastIndexOf(false);
      if (i < 0) return null;
      if (game === 'measure') return { hint: { item: i, bell: true }, text: h.measure };
      return { hint: { item: i, col: barOf(i) }, text: fmt(h.order, { year: c.when[core][barOf(i)] }) };
    }
    if (step === 'today' && game !== 'order') return { hint: { item: TODAY, bell: true }, text: h.today };
    if (step === 'estimate') return { hint: { col: TODAY }, text: h.estimate };
    return null;
  };
  /** What to do next, said and shown: what to pick up blinks, where it goes lights up, and the hand shows it. */
  const showHint = () => {
    misses.current = 0;
    play('chime');
    const next = nextHint();
    if (next) {
      setHint(next.hint);
      setSay(next.text);
      setDemo(demoOf(next.hint));
      return;
    }
    if (step === 'guess') setSay(c.hints.guess);
    if (step === 'ask') setSay(c.hints.ask);
  };

  // ---------- the hand that shows how ----------

  const root = useRef<HTMLDivElement>(null);
  const [demo, setDemo] = useState<{ from: Spot; to: Spot; item?: number } | null>(null);
  /** Where on the screen a bar is: `up` 0 is its foot, 1 the top of the screen. */
  const colSpot = (col: number, up: number): Spot | null => {
    const r = screen.current?.getBoundingClientRect();
    if (!r) return null;
    return { x: r.left + ((COL_X0 + COL_W * (col + 0.5)) / SW) * r.width, y: r.top + ((BASE - 8 - up * (BASE - 30)) / SH) * r.height };
  };
  const demoOf = (h: Hint) => {
    const from = h.item !== undefined ? mid(root.current?.querySelector(`[data-demo="${h.item}"]`)) : h.col !== undefined ? colSpot(h.col, 0) : null;
    let to: Spot | null = null;
    if (h.bell) {
      const r = meter.current?.getBoundingClientRect();
      to = r ? { x: r.left + BELL.x * r.width, y: r.top + BELL.y * r.height } : null;
    } else if (h.col !== undefined) to = colSpot(h.col, h.item === undefined ? 0.8 : 0.3);
    return from && to ? { from, to, item: h.item } : null;
  };
  // Each new move is shown once by itself, a moment after it starts, until the child touches the screen.
  useEffect(() => {
    if (reading) return;
    const next = nextHint();
    if (!next) return;
    const id = window.setTimeout(() => setDemo(demoOf(next.hint)), 900);
    const stop = () => {
      window.clearTimeout(id);
      setDemo(null);
    };
    window.addEventListener('pointerdown', stop);
    return () => {
      window.clearTimeout(id);
      window.removeEventListener('pointerdown', stop);
    };
    // Only when a new kind of move begins, not after every bubble.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);
  // While shown, any touch puts the hand away (the ? button brings it back).
  useEffect(() => {
    if (!demo) return;
    const stop = (e: PointerEvent) => {
      if (!(e.target as Element | null)?.closest?.('.ic__hintbtn')) setDemo(null);
    };
    window.addEventListener('pointerdown', stop);
    return () => window.removeEventListener('pointerdown', stop);
  }, [demo]);
  const carryOf = (item?: number) =>
    item === undefined ? null : (
      <span className="ic__ghost">{item >= THERM ? <Therm q={TEMP[item - THERM]} /> : <i className={item === TODAY ? 'ic__bubble ic__bubble--now' : 'ic__bubble'} />}</span>
    );

  const hintable = (step === 'look' || step === 'today' || step === 'estimate' || step === 'guess' || step === 'ask') && reading === null;

  // ---------- into the meter ----------

  const free = reading === null;
  const measure = (item: number, col: number) => {
    right();
    play('plop');
    play('whirr', { at: 0.2, vol: 0.5 });
    if (item < BUBBLES.length) setPopped((p) => p.map((v, k) => v || k === item));
    setReading({ item, col });
  };
  /** Something let go of (or tapped, then the meter tapped) at a point: is it the right place? */
  const put = (item: number, x: number, y: number) => {
    if (!free) return;
    const col = colAt(x, y);
    const onMeter = over(meter.current, x, y, 24);
    if (item >= THERM) {
      const k = item - THERM;
      if (col < 0 || col >= TODAY) return play('tap', { vol: 0.4 });
      if (therms[col]) return wrong(col, c.warmTaken);
      if (col !== k) return wrong(col, c.warmWrong);
      right();
      play('good');
      const next = therms.map((v, j) => v || j === k);
      setTherms(next);
      const n = done(next);
      setSay(facts[(n - 1) % facts.length]);
      if (n >= TEMP.length) {
        play('win', { at: 0.3 });
        setStep('today');
        window.setTimeout(() => setSay(c.warmAll), 2600);
      }
      return;
    }
    if (item === TODAY) {
      if (step === 'today' && (onMeter || col >= 0)) measure(TODAY, TODAY);
      else play('tap', { vol: 0.4 });
      return;
    }
    if (step !== 'look' || popped[item]) return;
    if (game === 'measure') {
      if (onMeter) measure(item, barOf(item));
      else play('tap', { vol: 0.4 });
      return;
    }
    // Deeper is older: only the bar of its own year takes it.
    if (col < 0 || col === TODAY) return play('tap', { vol: 0.4 });
    if (bars[col]) return wrong(col, c.orderTaken);
    if (col !== barOf(item)) return wrong(col, c.orderWrong);
    measure(item, col);
  };
  const { drag, grab, chosen, setChosen } = useDrag<number>(put);
  const tapMeter = (e: React.MouseEvent) => {
    if (chosen === null) return;
    setChosen(null);
    put(chosen, e.clientX, e.clientY);
  };

  /** The meter counts up while it measures; then the bar stays. */
  const run = useRun(reading !== null, MEASURE, () => {
    const { col } = reading!;
    setBars((b) => b.map((v, k) => v || k === col));
    setReading(null);
    play('beep');
    if (col === TODAY) {
      play('win', { at: 0.2 });
      if (game === 'warm') {
        setStep('ask');
        setSay(c.warmQ);
        return;
      }
      setStep('now');
      if (game === 'order' && guessed !== null) {
        const off = guessed - NOW;
        setSay(fmt(Math.abs(off) <= 30 ? c.estClose : off < 0 ? c.estLow : c.estHigh, { g: guessed, n: NOW }));
      } else setSay(fmt(c.now, { n: NOW }));
      return;
    }
    const n = done(popped);
    setSay(facts[(n - 1) % facts.length]);
    if (n >= BUBBLES.length) {
      play('good', { at: 0.2 });
      setStep(game === 'measure' ? 'guess' : 'estimate');
      window.setTimeout(() => setSay(game === 'measure' ? c.guess : c.estimate), 2600);
    }
  });
  const shownCol = reading?.col ?? -1;
  const shown = shownCol < 0 ? 0 : Math.round(LO + (ppm[shownCol] - LO) * Math.min(1, run * 1.15));

  // ---------- the questions ----------

  const guess = (k: number) => {
    if (step !== 'guess') return;
    const ok = k === c.guesses.length - 1;
    right();
    play(ok ? 'good' : 'hmm');
    setSay(ok ? c.right : c.wrong);
    setStep('today');
  };
  /** The 1000-year core: pull today's bar up on the screen, let go, and the meter shows the truth. */
  const pullAt = (y: number) => {
    const r = screen.current!.getBoundingClientRect();
    const fy = ((y - r.top) / r.height) * SH;
    const v = LO + ((BASE - fy) / (BASE - 14)) * (HI - LO);
    setGuessed(Math.round(Math.max(LO + 10, Math.min(HI, v)) / 5) * 5);
  };
  const grabBar = (e: ReactPointerEvent) => {
    if (step !== 'estimate') return;
    try {
      (e.currentTarget as Element).setPointerCapture(e.pointerId);
    } catch {
      // Not a live pointer: the moves still come while it stays on the screen.
    }
    pulling.current = true;
    right();
    play('click');
    pullAt(e.clientY);
  };
  const moveBar = (e: ReactPointerEvent) => pulling.current && pullAt(e.clientY);
  const dropBar = () => {
    if (!pulling.current) return;
    pulling.current = false;
    play('whoosh', { vol: 0.5 });
    setStep('today');
    measure(TODAY, TODAY);
  };
  const ask = (k: number) => {
    if (step !== 'ask') return;
    const ok = k === c.warmA.length - 1;
    right();
    play(ok ? 'good' : 'hmm');
    setSay(ok ? c.warmRight : c.warmNot);
    setStep('now');
  };
  /** Today's air measured: how old this core's air is. */
  const sumUp = () => {
    play('win');
    setStep('done');
    setSay(c.done[Math.min(core, c.done.length - 1)]);
  };

  const canGrab = free && (step === 'look' || step === 'today');
  const lifted = (item: number) => [drag?.item === item && drag.moved && 'is-lifted', chosen === item && 'is-chosen'];
  const aiming = (drag?.moved || chosen !== null) && canGrab;
  const todayOut = step === 'today' && !bars[TODAY] && reading?.col !== TODAY && game !== 'order';

  return (
    <div ref={root} className="sci sci--freezer" style={{ backgroundImage: `url(${artUrl('vriezer-binnen')})` }}>
      <header className="cp__head">
        <h2>{c.title}</h2>
        <span className="ic__btns">
          {hintable && (
            <button className="icon-btn ic__hintbtn" onClick={showHint} aria-label={c.hintBtn}>
              ?
            </button>
          )}
          <button className="icon-btn" onClick={() => onDone(true)} aria-label={c.back}>
            ✕
          </button>
        </span>
      </header>

      <p className="cp__say" key={say}>
        {say}
      </p>

      <div className="ic__look">
        <div className="ic__big">
          <Art id="ijskern" />
          {/* Which end of the core was at the top of the glacier, and which came from deep down. */}
          {game === 'order' && (
            <>
              <span className="ic__end ic__end--top">{c.ends[0]}</span>
              <span className="ic__end ic__end--deep">{c.ends[1]}</span>
            </>
          )}
          {BUBBLES.map(([x, y, sz], i) =>
            popped[i] ? null : (
              <button
                key={i}
                className={['ic__bubble', ...lifted(i), !canGrab && 'is-wait', hint?.item === i && 'is-hint'].filter(Boolean).join(' ')}
                style={{ left: `${x * 100}%`, top: `${y * 100}%`, ['--s' as string]: sz, touchAction: 'none' }}
                data-demo={i}
                onPointerDown={canGrab ? grab(i) : undefined}
                aria-label={String(i + 1)}
              />
            ),
          )}
        </div>

        <div className="ic__lab">
          {/* The ice age: the thermometers, mixed up, each as warm as it was back then. */}
          {game === 'warm' && step === 'look' && (
            <div className="ic__therms">
              {THERM_ORDER.map((k) =>
                therms[k] ? (
                  <span key={k} className="ic__therm is-gone" />
                ) : (
                  <button key={k} className={['ic__therm', ...lifted(THERM + k), hint?.item === THERM + k && 'is-hint'].filter(Boolean).join(' ')} onPointerDown={canGrab ? grab(THERM + k) : undefined} style={{ touchAction: 'none' }} aria-label={String(k + 1)} data-demo={THERM + k}>
                    <Therm q={TEMP[k]} />
                  </button>
                ),
              )}
            </div>
          )}
          {todayOut && (
            <button className={['ic__today', ...lifted(TODAY), hint?.item === TODAY && 'is-hint'].filter(Boolean).join(' ')} onPointerDown={canGrab ? grab(TODAY) : undefined} style={{ touchAction: 'none' }} data-demo={TODAY}>
              <i className="ic__bubble ic__bubble--now" />
              <span>{c.today}</span>
            </button>
          )}
          {/* The air meter: a bubble goes into the glass bell, its CO₂ comes up as a bar on the screen. */}
          <div ref={meter} className={['ic__meter', ((aiming && (game === 'measure' || step === 'today')) || hint?.bell) && 'is-open', reading && 'is-busy'].filter(Boolean).join(' ')} onClick={tapMeter}>
            <Art id="luchtmeter" />
            {reading && <i className="ic__sniff" style={{ left: `${BELL.x * 100}%`, top: `${BELL.y * 100}%`, opacity: 1 - run }} />}
            <svg
              ref={screen}
              className={step === 'estimate' ? 'ic__screen is-pull' : 'ic__screen'}
              viewBox={`0 0 ${SW} ${SH}`}
              style={{ left: `${SCREEN.left * 100}%`, top: `${SCREEN.top * 100}%`, width: `${SCREEN.width * 100}%`, height: `${SCREEN.height * 100}%` }}
              onPointerDown={grabBar}
              onPointerMove={moveBar}
              onPointerUp={dropBar}
              onPointerCancel={dropBar}
            >
              {[200, 300, 400].map((v) => (
                <g key={v} className="ic__grid">
                  <path d={`M${COL_X0} ${BASE - barH(v)} H${SW - 10}`} />
                  <text x="38" y={BASE - barH(v) + 5} textAnchor="end">
                    {v}
                  </text>
                </g>
              ))}
              <text className="ic__unit" x="10" y="20">
                {c.unit}
              </text>
              <text className="ic__axname" x="8" y={SH - 2}>
                {c.axis[core]}
              </text>
              {ppm.map((v, k) => {
                const cx = COL_X0 + COL_W * (k + 0.5);
                const h = bars[k] ? barH(v) : k === shownCol ? barH(shown) : 0;
                const now = k === TODAY;
                /** Where a bubble or a thermometer may go: an empty slot, lit while you aim. */
                const slot = (aiming && !now && (game === 'order' ? !bars[k] : game === 'warm' ? !therms[k] : false)) || hint?.col === k;
                const fill = game === 'warm' && !now ? (therms[k] ? warmth(TEMP[k]) : '#8fa3b8') : undefined;
                return (
                  <g key={k} className={['ic__bar', now && 'is-now', shake === k && 'is-shake'].filter(Boolean).join(' ')}>
                    {slot && <rect className={hint?.col === k ? 'ic__slot is-hint' : 'ic__slot'} x={cx - 24} y="26" width="48" height={BASE - 26} rx="6" />}
                    {h > 0 && <rect x={cx - 20} y={BASE - h} width="40" height={h} rx="4" style={fill ? { fill } : undefined} />}
                    {(bars[k] || k === shownCol) && (
                      <text className="ic__val" x={cx} y={BASE - h - 6} textAnchor="middle">
                        {bars[k] ? v : shown}
                      </text>
                    )}
                    {game === 'warm' && therms[k] && <image href={artUrl('thermometer-leeg')} x={cx - 21} y={BASE - h - 72} width="42" height="42" />}
                    {game === 'warm' && therms[k] && <ThermFill cx={cx} y={BASE - h - 72} q={TEMP[k]} />}
                    <text className="ic__year" x={cx} y={BASE + 18} textAnchor="middle">
                      {now ? c.nowShort : c.when[core][k]}
                    </text>
                  </g>
                );
              })}
              {/* The 1000-year core: today's bar, pulled up to where you think it is. */}
              {guessed !== null && (
                <g className="ic__est">
                  <rect x={COL_X0 + COL_W * 5.5 - 22} y={BASE - barH(guessed)} width="44" height={barH(guessed)} rx="4" />
                  {step !== 'estimate' && <path d={`M${COL_X0 + COL_W * 5.5 - 30} ${BASE - barH(guessed)} h60`} />}
                  {step === 'estimate' && (
                    <text x={COL_X0 + COL_W * 5.5} y={BASE - barH(guessed) - 6} textAnchor="middle">
                      {guessed}
                    </text>
                  )}
                </g>
              )}
              {step === 'estimate' && guessed === null && (
                <path className="ic__up" d={`M${COL_X0 + COL_W * 5.5} ${BASE - 10} v-60 m-12 14 l12 -14 l12 14`} />
              )}
              <path className="ic__axis" d={`M${COL_X0} ${BASE} H${SW - 10}`} />
            </svg>
          </div>
          {step === 'guess' && (
            <div className="ic__guess">
              {c.guesses.map((g, k) => (
                <button key={k} className="btn btn--big" onClick={() => guess(k)}>
                  {g}
                </button>
              ))}
            </div>
          )}
          {step === 'ask' && (
            <div className="ic__guess">
              {c.warmA.map((g, k) => (
                <button key={k} className="btn btn--big" onClick={() => ask(k)}>
                  {g}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {step === 'now' && (
        <button className="btn btn--big btn--green btn--pulse sci__go" onClick={sumUp}>
          {c.next}
        </button>
      )}
      {step === 'done' && (
        <button className="btn btn--big btn--green btn--pulse sci__go" onClick={() => onDone(true)}>
          {c.back}
        </button>
      )}
      {demo && !drag && <GhostHand from={demo.from} to={demo.to} carry={carryOf(demo.item)} />}
      {drag && drag.moved && (
        <div className="sci__ghost ic__ghost" style={{ left: drag.x, top: drag.y }}>
          {drag.item >= THERM ? <Therm q={TEMP[drag.item - THERM]} /> : <i className={drag.item === TODAY ? 'ic__bubble ic__bubble--now' : 'ic__bubble'} />}
        </div>
      )}
      {debug && step === 'look' && free && (
        <button
          className="btn btn--ghost cp__debug"
          onClick={() => {
            if (game === 'warm') {
              const k = therms.indexOf(false);
              const r = screen.current!.getBoundingClientRect();
              put(THERM + k, r.left + ((COL_X0 + COL_W * (k + 0.5)) / SW) * r.width, r.top + r.height / 2);
            } else {
              const i = popped.indexOf(false);
              measure(i, barOf(i));
            }
          }}
        >
          Debug: next
        </button>
      )}
    </div>
  );
}

/** A thermometer, filled as warm as it was: `q` from 0 (empty) to 1 (full). */
function Therm({ q }: { q: number }) {
  return (
    <span className="ic__thermpic">
      <Art id="thermometer-leeg" />
      <i style={{ height: `${q * 45}%`, background: RED }} />
    </span>
  );
}

/** The same fill, drawn on the meter's screen over a thermometer picture `42` wide standing at `y`. */
function ThermFill({ cx, y, q }: { cx: number; y: number; q: number }) {
  // The tube inside the picture: from 48.1% to 54.4% across, and from the bulb (59%) up to 12.8%.
  const left = cx - 21 + 42 * 0.481;
  const w = 42 * 0.063;
  const bottom = y + 42 * 0.59;
  const h = 42 * 0.45 * q;
  return <rect x={left} y={bottom - h} width={w} height={h} rx={w / 2} fill={RED} />;
}
