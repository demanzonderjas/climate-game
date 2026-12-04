import { useEffect, useMemo, useRef, useState } from 'react';
import { Art, artUrl } from '../../components/Art';
import { fmt, useT } from '../../i18n';
import { isles as NL } from '../../i18n/nl-isles';
import { play } from '../../lib/sound';
import { shuffle } from '../../lib/util';
import { over, useDrag } from '../sciDrag';
import type { ScreenProps, Screens } from './kit';
import type { RiverModel } from './riverText';
import { TABLE_BEST, TABLE_LAND, TABLE_MODELS, TABLE_STRIPE, TABLE_STRIPES, TABLE_VIEW, tableWater, tableWet, tableY } from './riverTable';
import './river.css';

// The learning screens of room for the river: the sand table, the side channel, the sheep to the mound, the inlet.
// Each one is a component that gets { engine, debug, onClose } (see ./kit.ts) and is opened by the engine with
// `openScreen('river.<name>')`.
//
// The sand table ("predict, then test"): three rivers of sand, each cut through from bank to bank, with a little
// town behind the dike and a striped gauge at the dike's foot. One is narrow between high dikes, one has land
// beside it, one has land and a second channel. First you put your flag by the river you think keeps its town
// driest. Then you pour the same flood into each (drag the watering can onto a river, or tap the river) and
// watch how high the water comes: the narrow river climbs to the top of its high dikes and runs over. Then you
// read the gauges: where did the water stay lowest? After a second wrong answer the right one is shown. Nothing
// moves on by a timer: every step waits for a press.

type Step = 'guess' | 'pour' | 'ask' | 'right' | 'why';
type Thing = 'flag' | 'can';
/** How long the flood takes to come in (seconds). */
const POUR_T = 3.6;
const KINDS: RiverModel[] = ['narrow', 'plain', 'channel'];
const WATER = '#4fb3ea';

/** One river of sand, cut through: the water in it as high as it stands now. */
function Tray({ kind, p, pouring, mark }: { kind: RiverModel; p: number; pouring: boolean; mark: boolean }) {
  const m = TABLE_MODELS[kind];
  const { level, spill } = tableWater(kind, p);
  const { w, h } = TABLE_VIEW;
  const y = tableY;
  const sand = `M0,${h} L${m.ground.map(([x, g]) => `${x},${y(g)}`).join(' L')} L${w},${h} Z`;
  const top = y(level);
  // The dike on the town's side, from its top down to the town: where the water runs when it comes over.
  const slope = m.ground.filter(([x]) => x >= m.foot && x <= m.span[0]);
  const stripes = Array.from({ length: TABLE_STRIPES }, (_, k) => k);
  return (
    <svg className="wriver__svg" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="xMidYMid meet" aria-hidden>
      <image href={artUrl('rivier-dorpje')} x={5} y={y(TABLE_LAND) - 27} width={66} height={28} preserveAspectRatio="xMidYMax meet" />
      {/* Over the dike: a puddle in the street, up to the ankles. */}
      {spill > 0 && <rect x={0} y={y(TABLE_LAND + 5 * spill)} width={m.foot + 4} height={5 * spill + 1} fill={WATER} opacity={0.85} />}
      {/* The water between the dikes: the sand in front of it hides what lies under the ground. */}
      <rect x={m.span[0]} y={top} width={m.span[1] - m.span[0]} height={h - top} fill={WATER} />
      <rect x={m.span[0]} y={top} width={m.span[1] - m.span[0]} height={2.2} fill="#c9ecff" />
      <path d={sand} fill="#f2d688" stroke="#b98f45" strokeWidth={2} strokeLinejoin="round" />
      {spill > 0 && (
        <polyline points={slope.map(([x, g]) => `${x},${y(g) - 1.5}`).join(' ')} fill="none" stroke={WATER} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" opacity={0.5 + 0.5 * spill} />
      )}
      {/* The gauge at the foot of the dike: every stripe the water reaches turns blue. */}
      <g>
        {stripes.map((k) => {
          const wet = level >= TABLE_LAND + TABLE_STRIPE * (k + 0.5);
          return (
            <rect
              key={k}
              x={m.gauge - 3.5}
              y={y(TABLE_LAND + TABLE_STRIPE * (k + 1))}
              width={7}
              height={TABLE_STRIPE}
              fill={wet ? '#2f7fd0' : k % 2 === 0 ? '#e8483f' : '#ffffff'}
            />
          );
        })}
        <rect x={m.gauge - 3.5} y={y(TABLE_LAND + TABLE_STRIPE * TABLE_STRIPES)} width={7} height={TABLE_STRIPE * TABLE_STRIPES} fill="none" stroke="#1f3350" strokeWidth={1.6} rx={1.5} />
        {stripes.slice(1).map((k) => (
          <line key={k} x1={m.gauge - 3.5} x2={m.gauge + 3.5} y1={y(TABLE_LAND + TABLE_STRIPE * k)} y2={y(TABLE_LAND + TABLE_STRIPE * k)} stroke="#1f3350" strokeWidth={1} />
        ))}
        {/* Where the water came: a little pointer that stays. */}
        {mark && <path d={`M${m.gauge + 5},${top} l9,-5 v10 z`} fill="#1f3350" />}
      </g>
      {/* The watering can, tipped over the river while the flood comes. */}
      {pouring && (
        <g>
          <rect x={212} y={36} width={5} height={Math.max(0, top - 36)} fill={WATER} rx={2.5} />
          <image href={artUrl('rivier-gieter')} x={204} y={-4} width={62} height={62} transform="rotate(-24 235 27)" />
        </g>
      )}
    </svg>
  );
}

export function SandTable({ engine, debug, onClose }: ScreenProps) {
  const t = useT();
  const s = (t.isles.water.water ?? NL.water.water!).parts.river.table;
  const spec = useMemo(() => engine.river.tableSpec(), [engine]);
  /** The three rivers stand in another order every time. */
  const order = useMemo(() => shuffle(KINDS), []);
  const [step, setStep] = useState<Step>('guess');
  const [guess, setGuess] = useState<RiverModel | null>(null);
  const [prog, setProg] = useState<Record<RiverModel, number>>({ narrow: 0, plain: 0, channel: 0 });
  const [busy, setBusy] = useState<RiverModel | null>(null);
  const [say, setSay] = useState(s.guess);
  const [bad, setBad] = useState(false);
  const [shake, setShake] = useState<RiverModel | null>(null);
  const [hint, setHint] = useState(false);
  const misses = useRef(0);
  const cells = useRef<Partial<Record<RiverModel, HTMLButtonElement | null>>>({});
  const timer = useRef(0);
  useEffect(() => () => window.clearInterval(timer.current), []);
  useEffect(() => {
    if (!shake) return;
    const id = window.setTimeout(() => setShake(null), 450);
    return () => window.clearTimeout(id);
  }, [shake]);

  const poured = (k: RiverModel) => prog[k] >= 1;
  const allPoured = KINDS.every(poured);

  const place = (k: RiverModel) => {
    play('pop');
    setGuess(k);
    setBad(false);
    setSay(fmt(s.guessed, { name: s.names[k] }));
  };

  const pour = (k: RiverModel) => {
    if (busy || poured(k)) return;
    setBusy(k);
    setBad(false);
    setSay(s.pouring);
    play('pour', { dur: POUR_T });
    play('gurgle', { at: POUR_T * 0.5 });
    const t0 = performance.now();
    window.clearInterval(timer.current);
    // A timer rather than animation frames: it keeps going in a tab that is not in front.
    timer.current = window.setInterval(() => {
      const q = Math.min(1, (performance.now() - t0) / (POUR_T * 1000));
      setProg((was) => ({ ...was, [k]: q }));
      if (q < 1) return;
      window.clearInterval(timer.current);
      setBusy(null);
      // The narrow river comes over its dike.
      play(k === 'narrow' ? 'splash' : 'lap');
      setBad(k === 'narrow');
      setSay(s.seen[k]);
    }, 33);
  };

  const answer = (k: RiverModel) => {
    if (k !== TABLE_BEST) {
      play('bad');
      setShake(k);
      setBad(true);
      misses.current += 1;
      // Wrong again: the right one is shown.
      if (misses.current >= 2) {
        setHint(true);
        return setSay(fmt(s.show, { n: tableWet(TABLE_BEST) }));
      }
      return setSay(s.wrong);
    }
    play('good');
    setBad(false);
    setHint(false);
    setSay(guess === TABLE_BEST ? s.rightGuess : fmt(s.otherGuess, { name: s.names[guess ?? 'narrow'] }));
    setStep('right');
  };

  /** A tap on a river does what the step asks: the flag there, the flood in it, or this one as the answer. */
  const tap = (k: RiverModel) => {
    if (step === 'guess') place(k);
    else if (step === 'pour') pour(k);
    else if (step === 'ask') answer(k);
    setChosen(null);
  };

  const { drag, grab, chosen, setChosen } = useDrag<Thing>((item, x, y) => {
    const k = KINDS.find((kind) => over(cells.current[kind], x, y, 4));
    if (!k) return;
    if (item === 'flag' && step === 'guess') place(k);
    if (item === 'can' && step === 'pour') pour(k);
  });

  const toPour = () => {
    play('tap');
    setSay(s.pour);
    setStep('pour');
  };
  const toAsk = () => {
    play('tap');
    setBad(false);
    setSay(s.ask);
    setStep('ask');
  };
  const toWhy = () => {
    play('win');
    setSay(s.why);
    setStep('why');
  };
  const close = (ok: boolean) => {
    engine.river.tableDone(ok);
    onClose();
  };

  const lifted = (item: Thing) => (drag?.item === item && drag.moved ? ' is-lifted' : '') + (chosen === item ? ' is-chosen' : '');

  return (
    <div className="sci sci--town wriver">
      <header className="cp__head">
        <h2>{s.title}</h2>
        <button className="icon-btn" onClick={() => close(step === 'right' || step === 'why')} aria-label={s.back}>
          ✕
        </button>
      </header>

      <p className={bad ? 'cp__say is-bad' : 'cp__say'} key={say}>
        {say}
      </p>

      <div className="wriver__models">
        {order.map((k) => {
          const done = poured(k);
          const pick = step === 'guess' || (step === 'pour' && !done && !busy) || step === 'ask';
          const cls = [
            'wriver__model',
            `is-${k}`,
            pick && 'is-pick',
            shake === k && 'is-shake',
            hint && k === TABLE_BEST && 'is-hint',
            (step === 'right' || step === 'why') && k === TABLE_BEST && 'is-best',
            step === 'why' && k === 'narrow' && 'is-worst',
          ]
            .filter(Boolean)
            .join(' ');
          return (
            <div className="wriver__cell" key={k}>
              <button
                className={cls}
                ref={(el) => {
                  cells.current[k] = el;
                }}
                onClick={() => tap(k)}
                disabled={!pick}
                data-to={step === 'pour' && !busy && k === order.find((o) => !poured(o)) ? '' : undefined}
                aria-label={s.names[k]}
              >
                <Tray kind={k} p={prog[k]} pouring={busy === k} mark={done} />
                <span className="wriver__name">
                  {guess === k && <Art id="rivier-vlag" className="wriver__flag" label={s.flag} />}
                  {s.names[k]}
                </span>
                {done && <span className="wriver__high">{fmt(s.high, { n: tableWet(k) })}</span>}
              </button>
            </div>
          );
        })}
      </div>

      <div className="wriver__bar">
        {step === 'guess' && (
          <button className={`wriver__thing${lifted('flag')}`} onPointerDown={grab('flag')} aria-label={s.flag} data-use={guess ? undefined : 'flag'} data-use-art="rivier-vlag">
            <Art id="rivier-vlag" />
          </button>
        )}
        {step === 'guess' && guess && (
          <button className="btn btn--big btn--green btn--pulse" onClick={toPour}>
            {s.test}
          </button>
        )}
        {step === 'pour' && !allPoured && (
          <button className={`wriver__thing${busy ? ' is-gone' : lifted('can')}`} onPointerDown={grab('can')} aria-label={s.can} disabled={!!busy} data-use={busy ? undefined : 'can'} data-use-art="rivier-gieter">
            <Art id="rivier-gieter" />
          </button>
        )}
        {step === 'pour' && allPoured && (
          <button className="btn btn--big btn--green btn--pulse" onClick={toAsk}>
            {s.next}
          </button>
        )}
        {step === 'right' && (
          <button className="btn btn--big btn--green btn--pulse" onClick={toWhy}>
            {s.next}
          </button>
        )}
        {step === 'why' && (
          <button className="btn btn--big btn--green btn--pulse" onClick={() => close(true)}>
            {s.done}
          </button>
        )}
      </div>

      {drag?.moved && <Art id={drag.item === 'flag' ? 'rivier-vlag' : 'rivier-gieter'} className="sci__ghost wriver__ghost" style={{ left: drag.x, top: drag.y }} />}
      {debug && step !== 'why' && (
        <button className="btn btn--ghost cp__debug" onClick={() => close(true)}>
          Debug: {spec.again ? 'again' : 'done'}
        </button>
      )}
    </div>
  );
}

export const RIVER_SCREENS: Screens = { 'river.table': SandTable };
