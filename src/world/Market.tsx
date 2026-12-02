import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Art } from '../components/Art';
import { fmt, useT } from '../i18n';
import { isles as NL } from '../i18n/nl-isles';
import { play } from '../lib/sound';
import { useWindowSize } from '../lib/useWindowSize';
import { faceUrl } from './draw';
import type { Deal } from './farm';

// Market day on Boereneiland: a customer at your stall wants a few things. You work out what it costs and
// put that many coins on the counter (drag them there, or tap). Later on they pay with a big coin and you
// give back the change. How hard it is comes with the deal (see FarmEngine.makeDeal).

type Props = { deal: Deal; onDone: (paid: boolean) => void; debug?: boolean };
type Drag = { from: 'tray' | number; value: number; x: number; y: number; sx: number; sy: number; moved: boolean; over: boolean };

function Coin({ value, small }: { value: number; small?: boolean }) {
  return (
    <span className={['mk__coin', value >= 10 && 'mk__coin--big', small && 'mk__coin--small'].filter(Boolean).join(' ')}>
      <Art id="munt" />
      <b>{value}</b>
    </span>
  );
}

export function Market({ deal, onDone, debug }: Props) {
  const t = useT();
  const m = (t.isles.boer.farm ?? NL.boer.farm!).market;
  const { vw, vh } = useWindowSize();
  const total = deal.items.reduce((s, it) => s + it.n * it.price, 0);
  const answer = deal.pays ? deal.pays - total : total;
  const [counter, setCounter] = useState<number[]>([]);
  const [wrong, setWrong] = useState(0);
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
  const question = deal.pays ? fmt(m.change, { name: deal.name, pays: deal.pays }) : fmt(m.pay, { name: deal.name });
  // How to add it up, for after a wrong answer.
  const parts = deal.items.flatMap((it) => Array.from({ length: it.n }, () => it.price));
  const sum = deal.pays ? `${deal.pays} − ${total} = ?` : `${parts.join(' + ')} = ?`;

  const add = (v: number) => {
    if (right) return;
    play('tap');
    setCounter((c) => [...c, v].sort((a, b) => b - a));
  };
  const remove = (i: number) => {
    if (right) return;
    play('flip');
    setCounter((c) => c.filter((_, k) => k !== i));
  };
  const check = () => {
    if (placed === answer) {
      play('win');
      setRight(true);
    } else {
      play('bad');
      setWrong((n) => n + 1);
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

  const say = right ? m.right[(total + answer) % m.right.length] : wrong >= 2 ? `${fmt(m.wrong, {})} ${fmt(m.sum, { sum: sum.replace('?', String(answer)) })}` : wrong === 1 ? `${m.wrong} ${fmt(m.sum, { sum })}` : question;

  return (
    <div className="ws ws--market">
      <div className="ws__room pz mk" style={{ minWidth: Math.min(vw - 20, 380), fontSize: Math.round(Math.max(16, Math.min(22, Math.min(vw, vh) / 42))) }}>
        <header className="ws__head">
          <h2>{m.title}</h2>
          <button className="icon-btn" onClick={() => onDone(false)} aria-label={m.later}>
            ✕
          </button>
        </header>

        <div className="mk__customer">
          <img className="mk__face" src={faceUrl(deal.look)} alt="" draggable={false} />
          <p className="mk__ask">
            <b>{deal.name}:</b> {ask}
          </p>
        </div>

        <div className="mk__items">
          {deal.items.map((it) => (
            <div className="mk__item" key={it.art}>
              <div className="mk__pics">
                {Array.from({ length: it.n }, (_, k) => (
                  <Art key={k} id={it.art} />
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

        <p className={wrong && !right ? 'ws__say ws__say--wrong pz__say' : 'ws__say pz__say'} key={say}>
          {say}
        </p>

        <div ref={counterRef} className={['mk__counter', drag?.over && drag.from === 'tray' && 'is-over', right && 'is-right'].filter(Boolean).join(' ')}>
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
          <button className="btn btn--big btn--green btn--pulse" onClick={() => onDone(true)}>
            {m.thanks[0]}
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
