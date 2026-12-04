import { useMemo, useRef, useState } from 'react';
import { Art, artUrl } from '../../components/Art';
import { play } from '../../lib/sound';
import { over, useDrag } from '../sciDrag';
import type { FitSpec, WarmText } from './warm';
import './warm.css';

// Fit the shape (job 7, kweek): the coral from the nursery goes back onto the reef, a jigsaw on the reef. Where
// coral broke off there are gaps, each of one shape: a branch, a brain, a fan, a table. Drag each piece into the
// gap of its shape (or tap it, then the gap). Older children get the pieces turned: tap a piece to turn it
// until it stands the right way up.

type Props = { spec: FitSpec; text: WarmText['fit']; onDone: (ok: boolean) => void; debug?: boolean };

/** Where the gaps are along the reef (percent), and the white rubble between them. */
const GAPS = [14, 39, 63, 87];
const RUBBLE = [3, 27, 51, 75, 97];

export function WarmFit({ spec, text, onDone, debug }: Props) {
  const n = spec.pieces.length;
  // Which piece's shape each gap has: mixed up, so the first piece does not go in the first gap.
  const gapOf = useMemo(() => {
    const order = spec.pieces.map((_, i) => i);
    return order.map((_, k) => order[(k * 3 + 1) % n]);
  }, [spec.pieces, n]);
  const [turn, setTurn] = useState<number[]>(() => spec.pieces.map((_, i) => (spec.turn ? [90, 180, 270, 90][i % 4] : 0)));
  const [set, setSet] = useState<boolean[]>(() => spec.pieces.map(() => false));
  const [shake, setShake] = useState<number | null>(null);
  const [say, setSay] = useState(spec.turn ? `${text.how} ${text.turn}` : text.how);
  const gaps = useRef<(HTMLDivElement | null)[]>([]);
  const done = set.every(Boolean);

  const put = (i: number, x: number, y: number) => {
    const k = gaps.current.findIndex((el, g) => !set[gapOf[g]] && over(el, x, y, 20));
    if (k < 0) return play('hmm', { vol: 0.5 });
    const fits = spec.pieces[gapOf[k]] === spec.pieces[i];
    if (!fits || turn[i] % 360 !== 0) {
      play('hmm');
      setShake(i);
      setSay(fits ? text.turn : text.wrong);
      window.setTimeout(() => setShake(null), 450);
      return;
    }
    play('click');
    play('grow', { at: 0.1 });
    const next = set.map((s, g) => s || g === i);
    setSet(next);
    if (next.every(Boolean)) play('win', { at: 0.3 });
    setSay(text.right);
  };
  const { drag, grab, chosen, setChosen } = useDrag<number>((i, x, y) => put(i, x, y), { tap: false });
  const aim = drag?.moved ? gaps.current.findIndex((el, g) => !set[gapOf[g]] && over(el, drag.x, drag.y, 20)) : -1;

  return (
    <div className="sci wm wm-fit" style={{ backgroundImage: `url(${artUrl('duik-rif')})` }}>
      <header className="cp__head">
        <h2>{text.title}</h2>
        <button className="icon-btn" onClick={() => onDone(done)} aria-label={text.back}>
          ✕
        </button>
      </header>
      <p className={shake !== null ? 'cp__say is-bad' : 'cp__say'} key={say}>
        {say}
      </p>
      <div className="wm__stage">
        <div className="wm-fit__reef">
          {RUBBLE.map((x, k) => (
            <div key={`r${k}`} className="wm-fit__decor" style={{ left: `${x}%` }}>
              <Art id="koraal-wit" />
            </div>
          ))}
          {GAPS.slice(0, n).map((x, k) => {
            const p = gapOf[k];
            const isSet = set[p];
            return (
              <div
                key={k}
                ref={(el) => {
                  gaps.current[k] = el;
                }}
                className={['wm-fit__gap', isSet ? 'is-set' : 'is-open', aim === k && 'is-aim'].filter(Boolean).join(' ')}
                style={{ left: `${x}%`, height: `${[70, 62, 66, 58][k % 4]}%` }}
                onClick={() => {
                  if (chosen === null) return;
                  const r = gaps.current[k]!.getBoundingClientRect();
                  setChosen(null);
                  put(chosen, r.left + r.width / 2, r.top + r.height / 2);
                }}
              >
                <Art id={spec.pieces[p]} />
              </div>
            );
          })}
        </div>
      </div>
      <div className="wm-fit__tray">
        {spec.pieces.map((art, i) =>
          set[i] ? null : (
            <button
              key={i}
              className={[drag?.item === i && drag.moved && 'is-lifted', chosen === i && 'is-chosen', shake === i && 'is-shake'].filter(Boolean).join(' ')}
              onPointerDown={grab(i)}
              onClick={() => {
                if (spec.turn) {
                  play('flip');
                  setTurn((t) => t.map((v, k) => (k === i ? (v + 90) % 360 : v)));
                } else play('tap');
                setChosen(i);
              }}
            >
              <Art id={art} style={{ transform: `rotate(${turn[i]}deg)` }} />
            </button>
          ),
        )}
      </div>
      {drag?.moved && <Art id={spec.pieces[drag.item]} className="sci__ghost wm__ghost" style={{ left: drag.x, top: drag.y, transform: `translate(-50%, -50%) rotate(${turn[drag.item]}deg)` }} />}
      {done && (
        <button className="btn btn--big btn--green btn--pulse sci__go" onClick={() => onDone(true)}>
          {text.done}
        </button>
      )}
      {debug && !done && (
        <button className="btn btn--ghost cp__debug" onClick={() => setSet(spec.pieces.map(() => true))}>
          Debug: done
        </button>
      )}
    </div>
  );
}
