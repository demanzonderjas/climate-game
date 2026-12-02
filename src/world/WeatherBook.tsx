import { useEffect, useRef, useState } from 'react';
import { Art, artUrl } from '../components/Art';
import { fmt, useT } from '../i18n';
import { isles as NL } from '../i18n/nl-isles';
import { play } from '../lib/sound';
import { over, useDrag } from './sciDrag';
import { BOOK_PAGES, type BookSpec } from './waterland';

// Opa Koos's weather diary on Waterland. Two pages, each a picture chart you make yourself. On a page are two
// summers: one from when opa was little and this one, with a drawing on every day that counts (a sun on a hot
// day, a dark cloud on a day with a heavy shower). Drag each drawing to the chart below (or tap it): it lands
// in the row of its own summer. When all are in the chart, the two rows show it at a glance, and you say which
// summer had more. That is the difference between weather (one day) and climate (many years).

type Props = { spec: BookSpec; onDone: (pages: number) => void; debug?: boolean };

/** The days of a summer on a page, and for each page which of them carry a drawing, then and now. */
const COLS = 5;
const DAYS = 20;
const PAGES: { art: string; then: number[]; now: number[] }[] = [
  { art: 'sun', then: [2, 9, 13], now: [0, 3, 4, 8, 11, 14, 16] },
  { art: 'wx-rain', then: [7], now: [1, 6, 10, 15] },
];
type Side = 'then' | 'now';
const keyOf = (side: Side, day: number) => `${side}:${day}`;

export function WeatherBook({ spec, onDone, debug }: Props) {
  const t = useT();
  const s = (t.isles.water.water ?? NL.water.water!).book;
  const [page, setPage] = useState(spec.from);
  /** Pages finished in this sitting. */
  const [made, setMade] = useState(0);
  /** The drawings that are in the chart already. */
  const [moved, setMoved] = useState<string[]>([]);
  const [step, setStep] = useState<'move' | 'ask' | 'right'>('move');
  const [say, setSay] = useState(s.charts[spec.from].intro);
  const [bad, setBad] = useState(false);
  const [shake, setShake] = useState<Side | null>(null);
  const chart = useRef<HTMLDivElement>(null);
  const data = PAGES[page];
  const text = s.charts[page];
  const total = data.then.length + data.now.length;
  const vars = { a: data.then.length, b: data.now.length };
  const pagesNow = spec.again ? BOOK_PAGES : spec.from + made;

  const move = (key: string) => {
    if (step !== 'move' || moved.includes(key)) return;
    play('tok');
    const next = [...moved, key];
    setMoved(next);
    if (next.length >= total) {
      setSay(text.ask);
      setStep('ask');
    }
  };
  const { drag, grab, chosen, setChosen } = useDrag<string>((key, x, y) => {
    if (over(chart.current, x, y, 30)) return move(key);
    // Let go somewhere else: say where they go.
    setBad(false);
    setSay(s.other);
  });
  // A tap is as good as a drag: the drawing goes to the chart by itself.
  useEffect(() => {
    if (chosen === null) return;
    move(chosen);
    setChosen(null);
  });

  const answer = (side: Side) => {
    if (step !== 'ask') return;
    if (side !== 'now') {
      play('bad');
      setShake(side);
      setBad(true);
      setSay(s.wrong);
      return;
    }
    play('win');
    setBad(false);
    setSay(fmt(text.right, vars));
    setMade((n) => n + 1);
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
    setMoved([]);
    setSay(s.charts[to].intro);
    setStep('move');
  };

  const calendar = (side: Side) => (
    <div className="wb__page">
      <h3>{s[side]}</h3>
      <div className="wb__cal" style={{ ['--cols' as string]: COLS }}>
        {Array.from({ length: DAYS }, (_, day) => {
          const key = keyOf(side, day);
          const has = data[side].includes(day);
          const gone = moved.includes(key);
          return (
            <div key={day} className={['wb__day', has && 'has-art', gone && 'is-gone'].filter(Boolean).join(' ')}>
              <small>{day + 1}</small>
              {has && !gone && drag?.item !== key && (
                <button className="wb__art" onPointerDown={grab(key)} aria-label={`${text.name} ${day + 1}`}>
                  <Art id={data.art} />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
  const row = (side: Side) => {
    const n = moved.filter((k) => k.startsWith(side)).length;
    return (
      <div className="wb__row">
        <span className="wb__label">{s[side]}</span>
        <div className="wb__bar">
          {Array.from({ length: n }, (_, i) => (
            <Art key={i} id={data.art} className="wb__in" />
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
        <div className="wb__book" key={page}>
          {calendar('then')}
          {calendar('now')}
        </div>

        <div className="wb__side">
          <div className={drag ? 'wb__chart is-ready' : 'wb__chart'} ref={chart}>
            <h3>{text.name}</h3>
            {row('then')}
            {row('now')}
          </div>

          {/* Under the chart, never on top of it: the rows are what you look at to answer. */}
          {step !== 'move' && (
            <div className="wb__foot">
              {step === 'ask' &&
                (['then', 'now'] as const).map((side) => (
                  <button key={side} className={shake === side ? 'btn btn--blue is-shake' : 'btn btn--blue'} onClick={() => answer(side)}>
                    {s[side]}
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
          )}
        </div>
      </div>

      {drag && (
        <div className="cp__ghost wb__ghost" style={{ left: drag.x, top: drag.y }}>
          <Art id={data.art} />
        </div>
      )}
      {debug && step === 'move' && (
        <button
          className="btn btn--ghost cp__debug"
          onClick={() => {
            setMoved([...data.then.map((d) => keyOf('then', d)), ...data.now.map((d) => keyOf('now', d))]);
            setSay(text.ask);
            setStep('ask');
          }}
        >
          Debug: all
        </button>
      )}
    </div>
  );
}
