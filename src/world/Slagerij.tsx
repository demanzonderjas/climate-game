import './css/sum.css';
import './css/kz.css';
import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Art } from '../components/Art';
import { fmt, useT } from '../i18n';
import { isles as NL } from '../i18n/nl-isles';
import { play } from '../lib/sound';
import { young } from '../state/age';
import './slagerij.css';

// Behind Ruud's counter at the butcher's on Boereneiland, with the crate from the slaughterhouse (see
// butcher.ts and farm.ts). Three short things, each a little lesson:
//
//   sort   every piece of meat goes on the tray of the animal it comes from (drag it; tapping a tray also
//          works). A few pieces from Ruud's cold room are mixed in. Each one says where on the animal it is from.
//   sum    how much feed did this meat cost? Every kilo of meat ate a few kilos of feed. The youngest (six and
//          seven) count it in rows of sacks; older players get the rule and the question, and multiply.
//   think  how often do you eat meat? Less meat, not never.
//
// The shop stays open: come in without a crate (`animal` is null) and you play only the sorting, with a new
// mix of cuts each round, as often as you like. At the end it says how many you had right at the first try.

type Animal = 'varken' | 'kip' | 'koe';
type Props = { animal: Animal | null; onDone: (done: boolean) => void; debug?: boolean };

/** The trays on the counter, left to right, by the picture of their animal. */
const TRAYS = ['varken', 'kip', 'koe'] as const;
type Tray = (typeof TRAYS)[number];
/** Which animal each piece of meat comes from. */
const FROM: Record<string, Tray> = {
  worst: 'varken', ham: 'varken', karbonade: 'varken', spek: 'varken',
  kippenpoot: 'kip', kipfilet: 'kip',
  biefstuk: 'koe', burger: 'koe', gehakt: 'koe',
};
/** What is in the crate, and what Ruud adds from his cold room. */
const CRATE: Record<Animal, string[]> = { varken: ['worst', 'ham', 'karbonade', 'spek'], kip: ['kippenpoot', 'kipfilet'], koe: ['biefstuk', 'gehakt', 'burger'] };
const EXTRA: Record<Animal, string[]> = { varken: ['kippenpoot', 'biefstuk'], kip: ['worst', 'burger', 'biefstuk'], koe: ['ham', 'kipfilet'] };
/** The picture of one kilo of this animal's meat, in the sum. */
const KILO: Record<Animal, string> = { varken: 'ham', kip: 'kippenpoot', koe: 'biefstuk' };
/** The sum: this many kilos of meat, each kilo ate this many kilos of feed; and the answers to pick from. */
const SUM: Record<Animal, { kg: number; per: number; options: number[] }> = {
  varken: { kg: 3, per: 4, options: [7, 12, 16] },
  kip: { kg: 3, per: 2, options: [5, 6, 9] },
  // A cow eats mostly grass and hay, and a lot of it: the most of all for each kilo of meat.
  koe: { kg: 2, per: 10, options: [12, 20, 30] },
};

/** On the plate of each answer to 'how often meat?': every day, a few times a week, never. */
const PLATES = [['burger', 'worst', 'kippenpoot'], ['worst', 'bonen', 'carrot'], ['bonen', 'ei', 'aardappel']];

type Drag = { x: number; y: number; sx: number; sy: number; moved: boolean; over: Tray | null };

const shuffle = <T,>(list: T[]) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/** A round without a crate: six cuts, at least one of each animal, different every time. */
const FREE = 6;
const freeRound = (): string[] => {
  const picked = TRAYS.map((tray) => shuffle(CRATE[tray])[0]);
  const rest = shuffle(Object.keys(FROM).filter((a) => !picked.includes(a)));
  return shuffle([...picked, ...rest.slice(0, FREE - picked.length)]);
};

/** Every round is a fresh counter ('once more' in a round without a crate starts the next one). */
export function Slagerij(props: Props) {
  const [round, setRound] = useState(0);
  return <Counter key={round} {...props} onAgain={() => setRound((r) => r + 1)} />;
}

function Counter({ animal, onDone, onAgain, debug }: Props & { onAgain: () => void }) {
  const t = useT();
  const c = (t.isles.boer.farm ?? NL.boer.farm!).slagerij ?? NL.boer.farm!.slagerij!;
  const queue = useMemo(() => (animal ? shuffle([...CRATE[animal], ...EXTRA[animal]]) : freeRound()), [animal]);
  // Without a crate there is no sum (it is never shown): the pig's stands in.
  const sum = SUM[animal ?? 'varken'];
  /** The youngest count the sacks in rows; older players see no rows and multiply. */
  const counting = useMemo(() => young(), []);
  const options = useMemo(() => shuffle(sum.options), [sum]);
  const [step, setStep] = useState<'sort' | 'sum' | 'think' | 'done'>('sort');
  const [at, setAt] = useState(0);
  /** Pieces put on the right tray at the first try. */
  const [clean, setClean] = useState(0);
  const [say, setSay] = useState(fmt(c.sort, { animal: animal ? c.animals[animal] : '' }));
  const [sayBad, setSayBad] = useState(false);
  const [onTray, setOnTray] = useState<Record<Tray, string[]>>({ varken: [], kip: [], koe: [] });
  const [bounce, setBounce] = useState<Tray | 'sum' | null>(null);
  const [solved, setSolved] = useState(false);
  /** The trays this piece does not belong on (tried already): they go dim until the piece is placed. */
  const [missed, setMissed] = useState<Tray[]>([]);
  /** The answers to the sum that were tried and are wrong: they turn red and cannot be picked again. */
  const [wrongSums, setWrongSums] = useState<number[]>([]);
  const [drag, setDragState] = useState<Drag | null>(null);
  const dragRef = useRef<Drag | null>(null);
  const setDrag = (d: Drag | null) => {
    dragRef.current = d;
    setDragState(d);
  };
  const dragged = useRef(false);
  const trayRefs = useRef<Partial<Record<Tray, HTMLButtonElement | null>>>({});
  const item = step === 'sort' ? queue[at] : undefined;

  const talk = (text: string, bad = false) => {
    setSay(text);
    setSayBad(bad);
  };

  // ---------- sorting ----------

  const drop = (tray: Tray) => {
    if (!item || missed.includes(tray)) return;
    const name = c.names[item] ?? item;
    // It lands on the tray first; then you hear whether it belongs there.
    play('thud', { vol: 0.5 });
    if (FROM[item] !== tray) {
      play('bad', { at: 0.12 });
      setBounce(tray);
      // Not this one: it goes dim, so the next try is between fewer trays (after two misses only the right one is left).
      setMissed((m) => [...m, tray]);
      talk(fmt(c.wrong, { thing: name, animal: c.animals[tray] }), true);
      return;
    }
    play('good', { at: 0.12 });
    const right = clean + (missed.length === 0 ? 1 : 0);
    setClean(right);
    setMissed([]);
    talk(c.facts[item] ?? '');
    setOnTray((o) => ({ ...o, [tray]: [...o[tray], item] }));
    const next = at + 1;
    setAt(next);
    if (next >= queue.length) {
      window.setTimeout(() => {
        if (!animal) {
          // No crate: the round ends here, with how many were right at the first try.
          play('win');
          setStep('done');
          talk(fmt(right >= queue.length ? c.replay.all : c.replay.done, { n: right, of: queue.length }));
          return;
        }
        setStep('sum');
        talk(fmt(c.sum[animal], { kg: sum.kg, per: sum.per }));
      }, 2600);
    }
  };
  useEffect(() => {
    if (!bounce) return;
    const id = window.setTimeout(() => setBounce(null), 450);
    return () => window.clearTimeout(id);
  }, [bounce]);

  const overOf = (x: number, y: number): Tray | null =>
    TRAYS.find((tray) => {
      if (missed.includes(tray)) return false;
      const r = trayRefs.current[tray]?.getBoundingClientRect();
      return !!r && x > r.left - 10 && x < r.right + 10 && y > r.top - 30 && y < r.bottom + 30;
    }) ?? null;
  const grab = (e: ReactPointerEvent) => {
    if (!item) return;
    setDrag({ x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false, over: null });
  };
  useEffect(() => {
    if (!drag) return;
    const move = (ev: PointerEvent) => {
      const d = dragRef.current;
      if (d) setDrag({ ...d, x: ev.clientX, y: ev.clientY, moved: d.moved || Math.hypot(ev.clientX - d.sx, ev.clientY - d.sy) > 8, over: overOf(ev.clientX, ev.clientY) });
    };
    const up = (ev: PointerEvent) => {
      const d = dragRef.current;
      setDrag(null);
      if (!d || !(d.moved || Math.hypot(ev.clientX - d.sx, ev.clientY - d.sy) > 8)) return;
      dragged.current = true;
      window.setTimeout(() => (dragged.current = false), 50);
      const over = overOf(ev.clientX, ev.clientY);
      if (over) drop(over);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drag !== null, at]);

  // ---------- the sum ----------

  const answer = (n: number) => {
    if (solved) return;
    if (n !== sum.kg * sum.per) {
      play('bad');
      setBounce('sum');
      setWrongSums((w) => (w.includes(n) ? w : [...w, n]));
      // 'Almost' only when it is: one or two off. Otherwise 'not yet', with the same tip.
      const close = Math.abs(n - sum.kg * sum.per) <= 2;
      const tip = counting ? (close ? c.again : c.far) : close ? c.againCalc : c.farCalc;
      talk(fmt(tip, { kg: sum.kg, per: sum.per }), true);
      return;
    }
    play('win');
    setSolved(true);
    talk(`${fmt(c.right, { kg: sum.kg, per: sum.per, n: sum.kg * sum.per })} ${c.beans}`);
  };

  // ---------- how often? ----------

  const choose = (i: number) => {
    // Every day is a lot; a few times a week is good, and never is fine too.
    if (i === 0) {
      play('bad');
      talk(c.replies[0], true);
      return;
    }
    play('win');
    setStep('done');
    talk(`${c.replies[i]} ${((animal && c.done[animal]) || []).join(' ')}`);
  };

  const sacks = (n: number, key: string) => Array.from({ length: n }, (_, k) => <Art key={`${key}${k}`} id="voerzak" className="sl__sack" />);

  return (
    <div className="sl">
      <header className="sl__head">
        <h2>{c.title}</h2>
        <button className="icon-btn" onClick={() => onDone(step === 'done')} aria-label={c.back}>
          ✕
        </button>
      </header>

      <p className={sayBad ? 'sl__say is-bad' : 'sl__say'} key={say}>
        {say}
      </p>

      {step === 'sort' && (
        <>
          <div className="sl__top">
            {item && (
              <div className="sl__dock">
                <button
                  key={item}
                  className={drag?.moved ? 'sl__item is-lifted' : 'sl__item'}
                  onPointerDown={grab}
                  onClick={() => !dragged.current && talk(fmt(c.sort, { animal: animal ? c.animals[animal] : '' }))}
                  style={{ touchAction: 'none' }}
                  aria-label={c.names[item] ?? item}
                >
                  <Art id={item} />
                </button>
                <span className="sl__left">
                  {c.names[item]} · {at + 1} / {queue.length}
                </span>
              </div>
            )}
          </div>
          <div className="sl__counter">
            <Art id="toonbank" className="sl__bank" />
            <div className="sl__trays">
              {TRAYS.map((tray) => (
                <button
                  key={tray}
                  ref={(el) => {
                    trayRefs.current[tray] = el;
                  }}
                  className={['sl__tray', drag?.over === tray && 'is-over', bounce === tray && 'is-shake', missed.includes(tray) && 'is-out'].filter(Boolean).join(' ')}
                  onClick={() => item && !dragged.current && drop(tray)}
                  disabled={missed.includes(tray)}
                  aria-label={c.animals[tray]}
                >
                  <span className="sl__who">
                    <Art id={tray} />
                    <b>{c.animals[tray]}</b>
                  </span>
                  <span className="sl__on">
                    {onTray[tray].map((a, i) => (
                      <Art key={i} id={a} />
                    ))}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      {step === 'sum' && animal && (
        <div className={counting && sum.per > 5 ? 'sl__sum sl__sum--many' : 'sl__sum'}>
          <div className="sl__rule">
            <span className="sl__kg">1 kg</span>
            <Art id={KILO[animal]} className="sl__meat" />
            <span className="sl__eq">=</span>
            {counting ? sacks(sum.per, 'r') : <Art id="voerzak" className="sl__sack" />}
            <span className="sl__kg">{sum.per} kg</span>
          </div>
          {counting ? (
            <div className={bounce === 'sum' ? 'sl__rows is-shake' : 'sl__rows'}>
              {Array.from({ length: sum.kg }, (_, r) => (
                <div className="sl__row" key={r}>
                  <Art id={KILO[animal]} className="sl__meat sl__meat--small" />
                  {sacks(sum.per, `q${r}`)}
                </div>
              ))}
            </div>
          ) : (
            <div className={bounce === 'sum' ? 'sl__rule sl__ask is-shake' : 'sl__rule sl__ask'}>
              <span className="sl__kg">{sum.kg} kg</span>
              <Art id={KILO[animal]} className="sl__meat" />
              <span className="sl__eq">=</span>
              <Art id="voerzak" className="sl__sack" />
              <span className={solved ? 'sl__kg sl__answer is-solved' : 'sl__kg sl__answer'}>{solved ? sum.kg * sum.per : '?'} kg</span>
            </div>
          )}
          {!solved ? (
            <div className="sl__options">
              {options.map((n) => (
                <button
                  key={n}
                  className={['btn btn--big sl__option kz__choice', wrongSums.includes(n) && 'is-wrong'].filter(Boolean).join(' ')}
                  disabled={wrongSums.includes(n)}
                  onClick={() => answer(n)}
                >
                  {n} kg
                </button>
              ))}
            </div>
          ) : (
            <button
              className="btn btn--big btn--green btn--pulse"
              onClick={() => {
                setStep('think');
                talk(c.ask);
              }}
            >
              {c.count}
            </button>
          )}
        </div>
      )}

      {step === 'think' && (
        <div className="sl__think">
          {c.choices.map((label, i) => (
            <button key={i} className="sl__choice" onClick={() => choose(i)}>
              <span className="sl__plate">
                {PLATES[i].map((a, k) => (
                  <Art key={k} id={a} />
                ))}
              </span>
              <b>{label}</b>
            </button>
          ))}
        </div>
      )}

      {step === 'done' && (
        <div className="sl__end">
          <div className="sl__shelf">
            {(animal ? CRATE[animal] : queue).map((a) => (
              <Art key={a} id={a} />
            ))}
          </div>
          {animal ? (
            <button className="btn btn--big btn--green btn--pulse" onClick={() => onDone(true)}>
              {c.back}
            </button>
          ) : (
            <div className="sl__ends">
              <button className="btn btn--big btn--green btn--pulse" onClick={onAgain}>
                {t.common.again}
              </button>
              <button className="btn btn--big" onClick={() => onDone(true)}>
                {c.back}
              </button>
            </div>
          )}
        </div>
      )}

      {debug && step === 'sort' && item && (
        <button className="btn btn--ghost sl__debug" onClick={() => drop(FROM[item])}>
          Debug: {FROM[item]}
        </button>
      )}
      {debug && step === 'sum' && !solved && (
        <button className="btn btn--ghost sl__debug" onClick={() => answer(sum.kg * sum.per)}>
          Debug: {sum.kg * sum.per}
        </button>
      )}

      {drag && drag.moved && item && (
        <div className="sl__ghost" style={{ left: drag.x, top: drag.y }}>
          <Art id={item} />
        </div>
      )}
    </div>
  );
}
