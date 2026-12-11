import './WeatherBook.css';
import { useEffect, useState } from 'react';
import { Art, artUrl } from '../components/Art';
import { fmt, useT } from '../i18n';
import { waterText } from './isles/text';
import { play } from '../lib/sound';
import { BOOK_PAGES, type BookSpec } from './waterland';

// Opa Koos's weather diary on Waterland. Two pages, each a picture chart you make yourself. On a page are two
// summers: one from when opa was little and this one, with a drawing on every day that counts (a sun on a hot
// day, a dark cloud on a day with a heavy shower). You count the drawings of each summer (tap one to tick it
// off while you count) and make that summer's row in the chart as long: tap the place where the row ends.
// When both rows are right, you say which summer had more, and how many more. That is the difference between
// weather (one day) and climate (many years).

type Props = { spec: BookSpec; onDone: (pages: number) => void; debug?: boolean };

/** The days of a summer on a page, and for each page how many of them carry a drawing, then and now. The days
 *  and the numbers are new every time, so the sum (how many more now?) is never one you know by heart. */
const COLS = 5;
const DAYS = 20;
const PAGES: { art: string; then: [number, number]; more: [number, number] }[] = [
  { art: 'sun', then: [3, 6], more: [4, 8] },
  { art: 'wx-rain', then: [1, 3], more: [3, 5] },
];
const between = ([lo, hi]: [number, number]) => lo + Math.floor(Math.random() * (hi - lo + 1));
const shuffle = <T,>(xs: T[]) => {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const days = (n: number) => shuffle(Array.from({ length: DAYS }, (_, d) => d)).slice(0, n).sort((x, y) => x - y);
/** One page's summers: which days have a drawing, and four answers to "how many more?". The wrong ones are the
 *  near misses and the two easy mistakes: adding up, or giving the bigger number. */
const deal = (page: number) => {
  const p = PAGES[page];
  const a = between(p.then);
  const b = a + between(p.more);
  const c = b - a;
  const wrong = shuffle([c - 1, c + 1, c + 2, a + b, b].filter((n, i, all) => n > 0 && n !== c && all.indexOf(n) === i)).slice(0, 3);
  return { art: p.art, then: days(a), now: days(b), choices: [c, ...wrong].sort((x, y) => x - y) };
};
/** How many places a row of the chart has on a page: room for the most there can be. */
const slots = (page: number) => PAGES[page].then[1] + PAGES[page].more[1];
type Side = 'then' | 'now';
const SIDES = ['then', 'now'] as const;
const keyOf = (side: Side, day: number) => `${side}:${day}`;

export function WeatherBook({ spec, onDone, debug }: Props) {
  const t = useT();
  const s = waterText(t).book;
  const [page, setPage] = useState(spec.from);
  const [data, setData] = useState(() => deal(spec.from));
  /** Pages finished in this sitting. */
  const [made, setMade] = useState(0);
  /** How long you made each row of the chart. */
  const [rows, setRows] = useState<Record<Side, number>>({ then: 0, now: 0 });
  /** The rows that were checked and are right: those stay as they are. */
  const [ok, setOk] = useState<Side[]>([]);
  /** The drawings in the book you ticked off while counting. */
  const [ticks, setTicks] = useState<string[]>([]);
  const [step, setStep] = useState<'count' | 'ask' | 'more' | 'right'>('count');
  const [say, setSay] = useState(s.charts[spec.from].intro);
  const [bad, setBad] = useState(false);
  const [shake, setShake] = useState<Side | number | null>(null);
  const text = s.charts[page];
  const vars = { a: data.then.length, b: data.now.length, c: data.now.length - data.then.length };
  const pagesNow = spec.again ? BOOK_PAGES : spec.from + made;

  const tick = (key: string) => {
    if (step !== 'count') return;
    play('tok');
    setTicks((ts) => (ts.includes(key) ? ts.filter((k) => k !== key) : [...ts, key]));
  };
  /** Make a row so long. Tap a place in a row and the row ends there (tap its last one again: one shorter), or
   *  slide along it and the row follows your finger. */
  const setRow = (side: Side, n: number) => {
    if (step !== 'count' || ok.includes(side)) return;
    const to = Math.max(0, Math.min(slots(page), n));
    if (to === rows[side]) return;
    play('tok');
    setRows((r) => ({ ...r, [side]: to }));
  };
  /** Which place of a row is under the finger: the last one that starts left of it. */
  const placeAt = (bar: HTMLElement, x: number) => {
    const places = [...bar.children] as HTMLElement[];
    let i = 0;
    places.forEach((el, k) => {
      if (el.getBoundingClientRect().left <= x) i = k;
    });
    return i;
  };
  const press = (side: Side) => (e: React.PointerEvent<HTMLDivElement>) => {
    if (step !== 'count' || ok.includes(side)) return;
    const bar = e.currentTarget;
    bar.setPointerCapture(e.pointerId);
    const i = placeAt(bar, e.clientX);
    setRow(side, rows[side] === i + 1 ? i : i + 1);
  };
  const slide = (side: Side) => (e: React.PointerEvent<HTMLDivElement>) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    setRow(side, placeAt(e.currentTarget, e.clientX) + 1);
  };
  const check = () => {
    if (step !== 'count') return;
    const right = SIDES.filter((side) => rows[side] === data[side].length);
    setOk(right);
    const wrong = SIDES.find((side) => !right.includes(side));
    if (wrong) {
      play('bad');
      setShake(wrong);
      setBad(true);
      setSay(fmt(s.recount, { row: s[wrong] }));
      return;
    }
    play('good');
    setBad(false);
    setSay(text.ask);
    setStep('ask');
  };

  const answer = (side: Side) => {
    if (step !== 'ask') return;
    if (side !== 'now') {
      play('bad');
      setShake(side);
      setBad(true);
      setSay(s.wrong);
      return;
    }
    play('good');
    setBad(false);
    setSay(text.more);
    setStep('more');
  };
  const count = (n: number) => {
    if (step !== 'more') return;
    if (n !== vars.c) {
      play('bad');
      setShake(n);
      setBad(true);
      setSay(s.moreWrong);
      return;
    }
    play('win');
    setBad(false);
    setSay(fmt(text.right, vars));
    setMade((k) => k + 1);
    setStep('right');
  };
  useEffect(() => {
    if (shake === null) return;
    const id = window.setTimeout(() => setShake(null), 450);
    return () => window.clearTimeout(id);
  }, [shake]);
  const turn = () => {
    const to = page + 1;
    play('page');
    setPage(to);
    setData(deal(to));
    setRows({ then: 0, now: 0 });
    setOk([]);
    setTicks([]);
    setSay(s.charts[to].intro);
    setStep('count');
  };

  const calendar = (side: Side) => (
    <div className="wb__page">
      <h3>{s[side]}</h3>
      <div className="wb__cal" style={{ ['--cols' as string]: COLS }}>
        {Array.from({ length: DAYS }, (_, day) => {
          const key = keyOf(side, day);
          const has = data[side].includes(day);
          const ticked = ticks.includes(key);
          return (
            <div key={day} className={['wb__day', has && 'has-art', ticked && 'is-ticked'].filter(Boolean).join(' ')}>
              {/* A day with a drawing is one button, number and all: the whole square can be tapped. */}
              {has ? (
                <button className="wb__art" onClick={() => tick(key)} aria-label={`${text.name} ${day + 1}`} aria-pressed={ticked} data-use={step === 'count' && ticks.length === 0 && side === 'then' && day === data.then[0] ? 'tick' : undefined}>
                  <small>{day + 1}</small>
                  <Art id={data.art} />
                </button>
              ) : (
                <small>{day + 1}</small>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
  const row = (side: Side) => {
    const n = rows[side];
    const done = ok.includes(side) || step !== 'count';
    return (
      <div className={['wb__row', done && 'is-ok', shake === side && step === 'count' && 'is-shake'].filter(Boolean).join(' ')}>
        <span className="wb__label">{s[side]}</span>
        <div
          className={done ? 'wb__bar' : 'wb__bar is-open'}
          role="slider"
          tabIndex={done ? -1 : 0}
          aria-label={`${text.name}: ${s[side]}`}
          aria-valuemin={0}
          aria-valuemax={slots(page)}
          aria-valuenow={n}
          aria-readonly={done}
          onPointerDown={press(side)}
          onPointerMove={slide(side)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight' || e.key === 'ArrowUp') setRow(side, n + 1);
            if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') setRow(side, n - 1);
          }}
        >
          {Array.from({ length: done ? n : slots(page) }, (_, i) => (
            <span key={i} className={i < n ? 'wb__in is-on' : 'wb__in'}>
              <Art id={data.art} />
            </span>
          ))}
        </div>
        <b className="wb__n" key={n}>
          {n}
        </b>
      </div>
    );
  };

  return (
    <div className="sci sci--diary" style={{ ['--book' as string]: `url(${artUrl('dagboek-open')})` }}>
      <header className="cp__head">
        <h2>{s.title}</h2>
        <button className="icon-btn" onClick={() => onDone(pagesNow)} aria-label={s.back}>
          ✕
        </button>
      </header>

      <p className={bad ? 'cp__say is-bad' : 'cp__say'} key={say}>
        {say}
      </p>

      <div className="wb__main">
        <div className="wb__desk">
          <div className="wb__book" key={page}>
            {calendar('then')}
            {calendar('now')}
          </div>
        </div>

        <div className="wb__side">
          <div className="wb__chart">
            <h3>{text.name}</h3>
            {row('then')}
            {row('now')}
          </div>

          {/* Under the chart, never on top of it: the rows are what you look at to answer. */}
          <div className="wb__foot">
            {step === 'count' && rows.then > 0 && rows.now > 0 && (
              <button className="btn btn--green" onClick={check}>
                {s.check}
              </button>
            )}
            {step === 'ask' &&
              SIDES.map((side) => (
                <button key={side} className={shake === side ? 'btn btn--blue is-shake' : 'btn btn--blue'} onClick={() => answer(side)}>
                  {s[side]}
                </button>
              ))}
            {step === 'more' &&
              data.choices.map((n) => (
                <button key={n} className={shake === n ? 'btn btn--blue wb__num is-shake' : 'btn btn--blue wb__num'} onClick={() => count(n)}>
                  {n}
                </button>
              ))}
            {step === 'right' && page + 1 < BOOK_PAGES && (
              <button className="btn btn--green btn--pulse" onClick={turn}>
                {s.next}
              </button>
            )}
            {step === 'right' && page + 1 >= BOOK_PAGES && (
              <button className="btn btn--green btn--pulse" onClick={() => onDone(pagesNow)}>
                {s.done}
              </button>
            )}
          </div>
        </div>
      </div>

      {debug && step === 'count' && (
        <button
          className="btn btn--ghost cp__debug"
          onClick={() => setRows({ then: data.then.length, now: data.now.length })}
        >
          Debug: count
        </button>
      )}
    </div>
  );
}
