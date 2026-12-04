import './css/ws.css';
import './css/pz.css';
import './Market.css';
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Art } from '../components/Art';
import { fmt, useT } from '../i18n';
import { isles as NL } from '../i18n/nl-isles';
import { play } from '../lib/sound';
import { useWindowSize } from '../lib/useWindowSize';
import { playerFace, useDollReady } from './doll';
import { picOf, type Deal } from './farm';

// Market day on Boereneiland: a customer at your stall wants a few things. You work out what it costs and
// put that many coins on the counter (drag them there, or tap). Later on they pay with a big coin and you
// give back the change. How hard it is comes with the deal (see FarmEngine.makeDeal).
// After a wrong check the counter shows how much lies on it, and you hear whether that is too much or too little.
//
// Supply and demand are real: you can only sell what lies in your stall. Sometimes a customer asks for
// something that isn't there (enough). You look in the stall and say so; the wish goes on the order board,
// and once you grew it (or baked it, or picked it) and put it in the stall, they come back for it.
// Milk and cheese are different: few ask for them, and when the stall has none you can tell them to try
// vegetables instead (better for the earth), and they buy those.

export type MarketResult = 'paid' | 'order' | 'later' | 'swap';
type Props = { deal: Deal; onDone: (result: MarketResult) => void; debug?: boolean };
type Drag = { from: 'tray' | number; value: number; x: number; y: number; sx: number; sy: number; moved: boolean; over: boolean };

function Coin({ value, small }: { value: number; small?: boolean }) {
  return (
    <span className={['mk__coin', value >= 10 && 'mk__coin--big', small && 'mk__coin--small'].filter(Boolean).join(' ')}>
      <Art id="munt-leeg" />
      <b>{value}</b>
    </span>
  );
}

export function Market({ deal, onDone, debug }: Props) {
  useDollReady();
  const t = useT();
  const m = (t.isles.boer.farm ?? NL.boer.farm!).market;
  const { vw, vh } = useWindowSize();
  const total = deal.items.reduce((s, it) => s + it.n * it.price, 0);
  const answer = deal.pays ? deal.pays - total : total;
  const [counter, setCounter] = useState<number[]>([]);
  const [wrong, setWrong] = useState(0);
  /** What lay on the counter at the last wrong check: too much or too little (until the coins change). */
  const [off, setOff] = useState<'many' | 'few' | null>(null);
  const [right, setRight] = useState(false);
  const [drag, setDragState] = useState<Drag | null>(null);
  const dragRef = useRef<Drag | null>(null);
  const setDrag = (d: Drag | null) => {
    dragRef.current = d;
    setDragState(d);
  };
  const dragged = useRef(false);
  const counterRef = useRef<HTMLDivElement>(null);
  const placed = counter.reduce((a, b) => a + b, 0);

  const name = (art: string, n: number) => m.names[art]?.[n === 1 ? 0 : 1] ?? art;
  const want = deal.items.map((it) => fmt(m.want, { n: it.n, thing: name(it.art, it.n) }));
  const ask = want.length > 1 ? `${want.slice(0, -1).join(', ')} ${m.and} ${want[want.length - 1]}` : want[0];
  // What they ask about, by name: all of it ("carrots and apples").
  const names = deal.items.map((it) => name(it.art, 2));
  const thing = names.length > 1 ? `${names.slice(0, -1).join(', ')} ${m.and} ${names[names.length - 1]}` : names[0];
  const question = deal.pays ? fmt(m.change, { name: deal.name, pays: deal.pays }) : fmt(m.pay, { name: deal.name });
  // How to add it up, for after a wrong answer.
  const parts = deal.items.flatMap((it) => Array.from({ length: it.n }, () => it.price));
  const sum = deal.pays ? `${deal.pays} − ${total} = ?` : `${parts.join(' + ')} = ?`;

  const add = (v: number) => {
    if (right) return;
    play('coins');
    setOff(null);
    setCounter((c) => [...c, v].sort((a, b) => b - a));
  };
  const remove = (i: number) => {
    if (right) return;
    play('coins', { rate: 0.8 });
    setOff(null);
    setCounter((c) => c.filter((_, k) => k !== i));
  };
  const check = () => {
    if (placed === answer) {
      // Ka-ching: into the till, and then the cheer.
      play('till');
      play('win', { at: 0.35 });
      setRight(true);
    } else {
      play('bad');
      setWrong((n) => n + 1);
      setOff(placed > answer ? 'many' : 'few');
    }
  };

  // Dragging a coin: from the tray onto the counter, or off the counter to take it back.
  const grab = (from: Drag['from'], value: number, e: ReactPointerEvent) => {
    if (right) return;
    setDrag({ from, value, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false, over: from !== 'tray' });
  };
  useEffect(() => {
    if (!drag) return;
    const overCounter = (x: number, y: number) => {
      const r = counterRef.current?.getBoundingClientRect();
      return !!r && x > r.left - 10 && x < r.right + 10 && y > r.top - 10 && y < r.bottom + 10;
    };
    const move = (ev: PointerEvent) => {
      const d = dragRef.current;
      if (d) setDrag({ ...d, x: ev.clientX, y: ev.clientY, moved: d.moved || Math.hypot(ev.clientX - d.sx, ev.clientY - d.sy) > 8, over: overCounter(ev.clientX, ev.clientY) });
    };
    const up = (ev: PointerEvent) => {
      const d = dragRef.current;
      setDrag(null);
      if (!d || !(d.moved || Math.hypot(ev.clientX - d.sx, ev.clientY - d.sy) > 8)) return;
      dragged.current = true;
      window.setTimeout(() => (dragged.current = false), 50);
      const over = overCounter(ev.clientX, ev.clientY);
      if (d.from === 'tray' && over) add(d.value);
      if (typeof d.from === 'number' && !over) remove(d.from);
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
  }, [drag !== null]);

  if (deal.missing) return <Missing deal={deal} ask={ask} thing={thing} onDone={onDone} />;

  // After a wrong check: too much or too little (while those coins still lie there), and how to add it up; the second time with the answer.
  // Once the coins change the verdict is gone (it is not about these coins any more); how to add it up stays.
  const hint = off ? `${m.wrong} ${off === 'many' ? m.tooMany : m.tooFew} ` : '';
  const say = right ? m.right[(total + answer) % m.right.length] : wrong >= 2 ? `${hint}${fmt(m.sum, { sum: sum.replace('?', String(answer)) })}` : wrong === 1 ? `${hint}${fmt(m.sum, { sum })}` : question;

  return (
    <div className="ws ws--market">
      <div className="ws__room pz mk" style={{ minWidth: Math.min(vw - 20, 380), fontSize: Math.round(Math.max(16, Math.min(22, Math.min(vw, vh) / 42))) }}>
        <header className="ws__head">
          <h2>{m.title}</h2>
          <button className="icon-btn" onClick={() => onDone('later')} aria-label={m.later}>
            ✕
          </button>
        </header>

        <div className="mk__customer">
          <img className="mk__face" src={playerFace(deal.look)} alt="" draggable={false} />
          <p className="mk__ask">
            <b>{deal.name}:</b> {deal.back ? fmt(m.back, { ask }) : ask}
          </p>
        </div>

        <div className="mk__items">
          {deal.items.map((it) => (
            <div className="mk__item" key={it.art}>
              <div className="mk__pics">
                {Array.from({ length: it.n }, (_, k) => (
                  <Art key={k} id={picOf(it.art)} />
                ))}
              </div>
              <div className="mk__price">
                {it.n > 1 ? `${it.n} × ` : ''}
                <Coin value={it.price} small />
              </div>
            </div>
          ))}
        </div>

        {deal.pays && (
          <div className="mk__pays">
            {fmt(m.gives, { name: deal.name })} <Coin value={deal.pays} />
          </div>
        )}

        <p className={off && !right ? 'ws__say ws__say--wrong pz__say' : 'ws__say pz__say'} key={say}>
          {say}
        </p>

        {/* `key`: a new wrong check shakes the counter again. */}
        <div
          ref={counterRef}
          key={`counter${wrong}`}
          className={['mk__counter', drag?.over && drag.from === 'tray' && 'is-over', right && 'is-right', wrong > 0 && !right && 'is-shake'].filter(Boolean).join(' ')}
        >
          {counter.length === 0 && <span className="mk__empty">{m.drop}</span>}
          {counter.map((v, i) => (
            <button
              key={i}
              className={drag?.from === i && drag.moved ? 'mk__placed is-lifted' : 'mk__placed'}
              onPointerDown={(e) => grab(i, v, e)}
              onClick={() => !dragged.current && remove(i)}
              style={{ touchAction: 'none' }}
            >
              <Coin value={v} />
            </button>
          ))}
          {/* Once a check was wrong: how much lies here now, so you can see where you are. */}
          {wrong > 0 && !right && counter.length > 0 && (
            <b className="mk__sum" key={placed}>
              = {placed}
            </b>
          )}
        </div>

        {!right && (
          <div className="mk__tray">
            {deal.coins.map((v) => (
              <button key={v} className="mk__source" onPointerDown={(e) => grab('tray', v, e)} onClick={() => !dragged.current && add(v)} style={{ touchAction: 'none' }}>
                <Coin value={v} />
              </button>
            ))}
          </div>
        )}

        {!right ? (
          <button className="btn btn--big btn--green" disabled={counter.length === 0} onClick={check}>
            {m.check}
          </button>
        ) : (
          <button className="btn btn--big btn--green btn--pulse" onClick={() => onDone('paid')}>
            {m.thanks[(deal.name.length + deal.items.length) % m.thanks.length]}
          </button>
        )}
        {debug && !right && (
          <button className="btn btn--ghost" onClick={() => setCounter([answer])}>
            Debug: {answer}
          </button>
        )}
      </div>
      {drag && drag.moved && (
        <div className={drag.from !== 'tray' && !drag.over ? 'mk__ghost is-away' : 'mk__ghost'} style={{ left: drag.x, top: drag.y }}>
          <Coin value={drag.value} />
        </div>
      )}
    </div>
  );
}

/**
 * The customer wants something the stall does not have (enough of). Look at what lies in it and answer:
 * saying yes gets a 'look again'; saying no and they ask you to arrange it, and it goes on the order board.
 */
function Missing({ deal, ask, thing, onDone }: { deal: Deal; ask: string; thing: string; onDone: (result: MarketResult) => void }) {
  const t = useT();
  const m = (t.isles.boer.farm ?? NL.boer.farm!).market;
  const { vw, vh } = useWindowSize();
  const [answer, setAnswer] = useState<'yes' | 'no' | 'veg' | null>(null);
  const [tries, setTries] = useState(0);
  const stock = Object.entries(deal.stock ?? {});
  const say = deal.back
    ? fmt(m.stillShort, { thing })
    : answer === 'yes'
      ? fmt(m.notThere, { name: deal.name, thing })
      : answer === 'no'
        ? m.sorry
        : answer === 'veg'
          ? m.vegSay
          : fmt(m.ask, { ask });

  return (
    <div className="ws ws--market">
      <div className="ws__room pz mk" style={{ minWidth: Math.min(vw - 20, 380), fontSize: Math.round(Math.max(16, Math.min(22, Math.min(vw, vh) / 42))) }}>
        <header className="ws__head">
          <h2>{m.title}</h2>
          <button className="icon-btn" onClick={() => onDone('later')} aria-label={m.later}>
            ✕
          </button>
        </header>

        <div className="mk__customer">
          <img className="mk__face" src={playerFace(deal.look)} alt="" draggable={false} />
          <p className="mk__ask">
            <b>{deal.name}:</b> {say}
          </p>
        </div>

        <div className="mk__items">
          {deal.items.map((want) => (
            <div className="mk__item mk__item--wish" key={want.art}>
              <div className="mk__pics">
                {Array.from({ length: want.n }, (_, k) => (
                  <Art key={k} id={picOf(want.art)} />
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className={answer === 'yes' ? 'mk__stall is-shake' : 'mk__stall'} key={tries}>
          <span className="mk__stallHead">{m.inStall}</span>
          <div className="mk__stock">
            {stock.map(([art, n]) => (
              <span className="mk__have" key={art}>
                <Art id={picOf(art)} />
                <b>{n}</b>
              </span>
            ))}
          </div>
        </div>

        {deal.back ? (
          <button className="btn btn--big btn--green" onClick={() => onDone('order')}>
            {m.later}
          </button>
        ) : answer === 'veg' ? (
          <button className="btn btn--big btn--green btn--pulse" onClick={() => onDone('swap')}>
            {m.vegOk}
          </button>
        ) : answer === 'no' ? (
          <button className="btn btn--big btn--green btn--pulse" onClick={() => { play('good'); onDone('order'); }}>
            {m.promise}
          </button>
        ) : (
          <div className="mk__choice">
            <button className="btn btn--big" onClick={() => { play('bad'); setAnswer('yes'); setTries((n) => n + 1); }}>
              {m.yes}
            </button>
            {deal.swap ? (
              <button className="btn btn--big" onClick={() => { play('good'); setAnswer('veg'); }}>
                {m.veg}
              </button>
            ) : (
              <button className="btn btn--big" onClick={() => { play('tap'); setAnswer('no'); }}>
                {m.no}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
