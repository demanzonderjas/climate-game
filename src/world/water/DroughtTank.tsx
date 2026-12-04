import './DroughtTank.css';
import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { Art } from '../../components/Art';
import { fmt, useT } from '../../i18n';
import nl from '../../i18n/water/nl-drought';
import { play } from '../../lib/sound';
import type { ScreenProps } from './kit';
import { budgetChoices, budgetDay, budgetThrifty, budgetTotal, budgetUse, type BudgetUse } from './droughtLitres';
import { DROUGHT_DAYS } from './droughtMap';

// The water tank sums of Waterland's dry summer: a tank of drinking water for one day at home.
//  1. What does it cost? "You shower for 5 minutes, every minute takes 8 litres": a picture for every minute,
//     and the sum under it. You drag the right number onto the question mark (or tap it).
//  2. What fits? Every need of the day (washing, the toilet, brushing teeth, the garden...) has a thrifty way
//     and a wasteful one. You drag one way of each row into the tank: it takes its share out of the water, so
//     you see the tank get emptier. A day that takes more than the tank holds does not fit. Then you open the tap.
//  3. What is left? The tank minus what you used.
// Two days; the second is a day in the dry spell, with a smaller tank and more to do. How big the numbers are
// comes with the player's age (droughtLitres.ts). After a second wrong answer the screen shows the way.

type Step = 'ask' | 'choose' | 'left' | 'end';
type Drag<T> = { item: T; x: number; y: number; sx: number; sy: number; moved: boolean };

/**
 * Dragging something onto a place (`target`), or tapping it: both call `done(item)`. A drag that ends
 * somewhere else does nothing. On touch the thing floats above the finger, so you see it.
 */
function useDrop<T>(target: React.RefObject<HTMLElement | null>, done: (item: T) => void) {
  const [drag, setDragState] = useState<Drag<T> | null>(null);
  const ref = useRef<Drag<T> | null>(null);
  const doneRef = useRef(done);
  doneRef.current = done;
  const setDrag = (d: Drag<T> | null) => {
    ref.current = d;
    setDragState(d);
  };
  const over = (x: number, y: number) => {
    const r = target.current?.getBoundingClientRect();
    return !!r && x > r.left - 14 && x < r.right + 14 && y > r.top - 14 && y < r.bottom + 14;
  };
  const grab = (item: T) => (e: ReactPointerEvent) => {
    const lift = e.pointerType === 'touch' ? 40 : 0;
    setDrag({ item, x: e.clientX, y: e.clientY - lift, sx: e.clientX, sy: e.clientY, moved: false });
    const move = (ev: PointerEvent) => {
      const d = ref.current;
      if (d) setDrag({ ...d, x: ev.clientX, y: ev.clientY - lift, moved: d.moved || Math.hypot(ev.clientX - d.sx, ev.clientY - d.sy) > 8 });
    };
    const up = (ev: PointerEvent) => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      const d = ref.current;
      setDrag(null);
      if (!d || ev.type === 'pointercancel') return;
      if (!d.moved || over(ev.clientX, ev.clientY - lift)) doneRef.current(d.item);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };
  return { drag: drag?.moved ? drag : null, grab, over: !!drag?.moved && over(drag.x, drag.y) };
}

/** A sum with its answer to find: the line with the question mark, and three numbers to drag onto it. */
function Answer({ line, answer, choices, help, onRight, onWrong }: { line: ReactNode; answer: number; choices: number[]; help: boolean; onRight: () => void; onWrong: () => void }) {
  const slot = useRef<HTMLDivElement>(null);
  const [given, setGiven] = useState<number | null>(null);
  const [right, setRight] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const give = (n: number) => {
    if (right) return;
    setGiven(n);
    if (n === answer) {
      play('good');
      setRight(true);
      onRight();
      return;
    }
    play('bad');
    onWrong();
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setGiven(null), 700);
  };
  const { drag, grab, over } = useDrop<number>(slot, give);
  return (
    <>
      <div className="wdr-b__line">
        {line}
        <span>=</span>
        <div ref={slot} className={['wdr-b__slot', over && 'is-over', right && 'is-right', given !== null && !right && 'is-wrong'].filter(Boolean).join(' ')}>
          {given ?? '?'}
        </div>
      </div>
      {!right && (
        <div className="wdr-b__choices">
          {choices.map((n) => (
            <button key={n} className={['wdr-b__choice', drag?.item === n && 'is-lifted', help && n === answer && 'is-hint'].filter(Boolean).join(' ')} onPointerDown={grab(n)}>
              {n}
            </button>
          ))}
        </div>
      )}
      {drag && (
        <div className="wdr-b__choice sci__ghost" style={{ left: drag.x, top: drag.y }}>
          {drag.item}
        </div>
      )}
    </>
  );
}

export function DroughtBudget({ engine, debug, onClose }: ScreenProps) {
  const t = useT();
  const s = (t.isles.water.water?.parts.drought ?? nl).budget;
  const spec = useMemo(() => engine.drought.budgetSpec(), [engine]);
  const [dayAt, setDayAt] = useState(spec.day);
  const [daysDone, setDaysDone] = useState(spec.again ? DROUGHT_DAYS : spec.day);
  const day = useMemo(() => budgetDay(spec.grade, dayAt), [spec.grade, dayAt]);
  const [step, setStep] = useState<Step>('ask');
  const [askAt, setAskAt] = useState(0);
  /** Wrong answers in the step at hand, and whether its sum is solved. */
  const [wrong, setWrong] = useState(0);
  const [solved, setSolved] = useState(false);
  /** For each need the way that was chosen (its place among the need's ways), or -1. */
  const [chosen, setChosen] = useState<number[]>(() => day.needs.map(() => -1));
  /** What the last press on the tap found: a need without a way, or more than the tank holds. */
  const [fail, setFail] = useState<'missing' | 'over' | null>(null);
  const tank = useRef<HTMLDivElement>(null);

  const unit = (n: number) => s.units[day.unit][n === 1 ? 0 : 1];
  const total = budgetTotal(day, chosen);
  const left = day.tank - total;
  const thrifty = useMemo(() => budgetThrifty(day), [day]);
  const asked: BudgetUse | undefined = budgetUse(day, day.ask[askAt]);

  const begin = (next: Step) => {
    setStep(next);
    setWrong(0);
    setSolved(false);
    setFail(null);
  };
  const choose = ([need, way]: [number, number]) => {
    if (step !== 'choose') return;
    // The same way again takes it back out of the tank.
    const back = chosen[need] === way;
    play(back ? 'plop' : 'pour', back ? {} : { dur: 0.35, vol: 0.6 });
    setFail(null);
    setChosen((list) => list.map((v, i) => (i === need ? (back ? -1 : way) : v)));
  };
  const { drag, grab, over } = useDrop<[number, number]>(tank, choose);

  const openTap = () => {
    if (chosen.some((c) => c < 0)) {
      play('hmm');
      return setFail('missing');
    }
    if (total > day.tank) {
      // The tap splutters: the tank is empty before the day is over.
      play('bad');
      play('drip', { at: 0.2 });
      setWrong((n) => n + 1);
      return setFail('over');
    }
    play('gurgle');
    play('good', { at: 0.3 });
    begin(day.left ? 'left' : 'end');
    if (!day.left) finishDay();
  };
  const finishDay = () => {
    play('win');
    setDaysDone((n) => Math.max(n, dayAt + 1));
    setStep('end');
  };
  const nextDay = () => {
    const to = dayAt + 1;
    setDayAt(to);
    setChosen(budgetDay(spec.grade, to).needs.map(() => -1));
    setAskAt(0);
    begin('ask');
  };
  const close = () => {
    engine.drought.budgetDone(daysDone);
    onClose();
  };

  // What is said.
  let say: string;
  if (step === 'ask' && asked) {
    const [a, b] = [asked.times ?? 1, asked.each ?? asked.cost];
    const sum = `${b === 1 && a <= 6 ? Array.from({ length: a }, () => 1).join(' + ') : `${a} × ${b}`} = ${asked.cost}`;
    say = solved ? fmt(s.askRight, { n: asked.cost, unit: unit(asked.cost) }) : wrong >= 2 ? fmt(s.askHelp, { sum }) : wrong === 1 ? s.askWrong : fmt(s.asks[day.ask[askAt]], { a, b, unit: unit(b) });
  } else if (step === 'choose') {
    const vars = { tank: day.tank, unit: unit(day.tank), n: -left };
    say = fail === 'missing' ? s.missing : fail === 'over' ? fmt(wrong >= 2 ? s.overHelp : s.over, { n: -left, unit: unit(-left) }) : fmt(dayAt > 0 ? s.chooseDry : s.choose, vars);
  } else if (step === 'left') {
    say = wrong >= 2 ? fmt(s.leftHelp, { sum: `${day.tank} − ${total} = ${left}` }) : wrong === 1 ? s.leftWrong : fmt(s.fits, { tank: day.tank, used: total, unit: unit(day.tank) });
  } else {
    say = `${left > 0 ? fmt(s.left, { n: left, unit: unit(left) }) : s.leftNone} ${s.lessons[Math.min(dayAt, s.lessons.length - 1)]}`;
  }
  const bad = (step === 'choose' && fail !== null) || ((step === 'ask' || step === 'left') && wrong > 0 && !solved);

  const cost = (n: number) => (n === 0 ? s.nothing : `${n} ${unit(n)}`);
  /** The marks on the tank: every bucket, or every ten litres. */
  const markStep = day.unit === 'bucket' ? 1 : 10;
  const marks = Array.from({ length: Math.floor(day.tank / markStep) + 1 }, (_, i) => i * markStep);
  /** A day that does not fit makes the tank look as small as it is: everything you chose stays in view. */
  const scale = day.tank / Math.max(day.tank, total);
  const used = day.needs.map((need, i) => ({ need: i, way: chosen[i], use: need.uses[chosen[i]] })).filter((u) => u.use);
  const numbers = step === 'left' && wrong >= 2;

  const tankView = (
    <div className={['wdr-b__tank', over && 'is-over', fail === 'over' && 'is-short'].filter(Boolean).join(' ')} ref={tank}>
      <span className="wdr-b__cap">
        {day.tank} {unit(day.tank)}
      </span>
      <div className="wdr-b__glass" style={{ height: `${scale * 100}%` }}>
        <i className="wdr-b__blue" style={{ height: `${(Math.max(0, left) / day.tank) * 100}%` }} />
        {marks.map((m) => (
          <i key={m} className={m % (markStep * 5) === 0 ? 'wdr-b__mark is-big' : 'wdr-b__mark'} style={{ bottom: `${(m / day.tank) * 100}%` }}>
            {numbers && m > 0 && m < day.tank && (day.unit === 'bucket' || m % 20 === 0) && <b>{m}</b>}
          </i>
        ))}
        {/* What the day takes, from the top down: the water sinks as far. */}
        <div className="wdr-b__used">
          {used.map(({ need, way, use }) =>
            use.cost > 0 ? (
              <button
                key={need}
                className="wdr-b__block"
                style={{ height: `${(use.cost / day.tank) * 100}%` }}
                onClick={() => choose([need, way])}
                disabled={step !== 'choose'}
                aria-label={s.uses[use.id]}
              >
                <Art id={use.art} />
                <b>{use.cost}</b>
              </button>
            ) : null,
          )}
        </div>
        {left < 0 && <span className="wdr-b__short">{s.short}</span>}
      </div>
      {/* What takes nothing out of the tank stands beside it. */}
      <div className="wdr-b__free">
        {used.map(({ need, way, use }) =>
          use.cost === 0 ? (
            <button key={need} onClick={() => choose([need, way])} disabled={step !== 'choose'} aria-label={s.uses[use.id]}>
              <Art id={use.art} />
            </button>
          ) : null,
        )}
      </div>
    </div>
  );

  return (
    <div className={`sci wdr wdr--budget is-${step}`}>
      <header className="cp__head">
        <h2>
          {s.title} <small>{fmt(s.day, { n: dayAt + 1 })}</small>
        </h2>
        <button className="icon-btn" onClick={close} aria-label={s.back}>
          ✕
        </button>
      </header>

      <p className={bad ? 'cp__say is-bad' : 'cp__say'} key={say}>
        {say}
      </p>

      {step === 'ask' && asked && (
        <div className="wdr-b__ask" key={`${dayAt}:${askAt}`}>
          <div className="wdr-b__what">
            <Art id={asked.art} />
            <b>{s.uses[asked.id]}</b>
          </div>
          {/* A picture for every minute or every time, with what it takes on it; after a second wrong answer they are counted. */}
          <div className="wdr-b__times">
            {Array.from({ length: asked.times ?? 1 }, (_, k) => (
              <span key={k} className="wdr-b__time">
                <Art id={day.unit === 'bucket' ? 'liter-emmer' : asked.art} />
                {day.unit === 'litre' && <b>{asked.each}</b>}
                {(wrong >= 2 || solved) && <em>{(k + 1) * (asked.each ?? 1)}</em>}
              </span>
            ))}
          </div>
          <Answer
            line={
              asked.each === 1 ? (
                <span>{Array.from({ length: asked.times ?? 1 }, () => 1).join(' + ')}</span>
              ) : (
                <>
                  <span>{asked.times}</span>
                  <span>×</span>
                  <span>{asked.each}</span>
                </>
              )
            }
            answer={asked.cost}
            choices={budgetChoices(asked.cost, asked.each ?? 1, asked.cost + dayAt + askAt)}
            help={wrong >= 2}
            onRight={() => setSolved(true)}
            onWrong={() => setWrong((n) => n + 1)}
          />
          {day.unit === 'bucket' && <p className="wdr-b__note">{s.bucketIs}</p>}
        </div>
      )}

      {step !== 'ask' && (
        <div className="wdr-b__main">
          {tankView}
          {step === 'choose' ? (
            <div className="wdr-b__rows" style={{ ['--n' as string]: day.needs.length }}>
              {day.needs.map((need, i) => (
                <div key={need.id} className={fail === 'missing' && chosen[i] < 0 ? 'wdr-b__row is-missing' : 'wdr-b__row'}>
                  <span className="wdr-b__need">{s.needs[need.id]}</span>
                  <div className={need.uses.length > 2 ? 'wdr-b__uses is-many' : 'wdr-b__uses'}>
                    {need.uses.map((u, k) => (
                      <button
                        key={u.id}
                        className={[
                          'wdr-b__use',
                          chosen[i] === k && 'is-taken',
                          drag && drag.item[0] === i && drag.item[1] === k && 'is-lifted',
                          fail === 'over' && wrong >= 2 && thrifty[i] === k && chosen[i] !== k && 'is-hint',
                        ].filter(Boolean).join(' ')}
                        onPointerDown={grab([i, k])}
                      >
                        <Art id={u.art} />
                        <span>{s.uses[u.id]}</span>
                        <b className={u.cost === 0 ? 'is-free' : undefined}>{cost(u.cost)}</b>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="wdr-b__after">
              {step === 'left' && (
                <Answer
                  key={dayAt}
                  line={
                    <>
                      <span>{day.tank}</span>
                      <span>−</span>
                      <span>{total}</span>
                    </>
                  }
                  answer={left}
                  choices={budgetChoices(left, day.unit === 'bucket' ? 1 : 10, total + dayAt)}
                  help={wrong >= 2}
                  onRight={finishDay}
                  onWrong={() => setWrong((n) => n + 1)}
                />
              )}
              {step === 'end' && (
                <div className="wdr-b__line">
                  <span>{day.tank}</span>
                  <span>−</span>
                  <span>{total}</span>
                  <span>=</span>
                  <div className="wdr-b__slot is-right">{left}</div>
                </div>
              )}
              {day.unit === 'bucket' && <p className="wdr-b__note">{s.bucketIs}</p>}
            </div>
          )}
        </div>
      )}

      {step === 'ask' && solved && (
        <button
          className="btn btn--big btn--green btn--pulse sci__go"
          onClick={() => {
            play('tap');
            if (askAt + 1 < day.ask.length) {
              setAskAt(askAt + 1);
              begin('ask');
            } else begin('choose');
          }}
        >
          {s.go}
        </button>
      )}
      {step === 'choose' && (
        <button className={chosen.every((c) => c >= 0) ? 'btn btn--big btn--green btn--pulse sci__go' : 'btn btn--big btn--green sci__go'} onClick={openTap} data-use={chosen.every((c) => c >= 0) && !fail ? 'tap' : undefined}>
          {s.test}
        </button>
      )}
      {step === 'end' && (
        <button className="btn btn--big btn--green btn--pulse sci__go" onClick={dayAt + 1 < DROUGHT_DAYS ? nextDay : close}>
          {dayAt + 1 < DROUGHT_DAYS ? s.next : s.done}
        </button>
      )}
      {drag && (
        <div className="wdr-b__use sci__ghost" style={{ left: drag.x, top: drag.y }}>
          <Art id={day.needs[drag.item[0]].uses[drag.item[1]].art} />
        </div>
      )}
      {debug && step === 'choose' && (
        <button className="btn btn--ghost cp__debug" onClick={() => setChosen(thrifty)}>
          Debug: zuinig
        </button>
      )}
    </div>
  );
}
