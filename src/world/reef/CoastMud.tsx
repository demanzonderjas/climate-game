import { useMemo, useRef, useState } from 'react';
import { Art } from '../../components/Art';
import { play } from '../../lib/sound';
import { over, useDrag } from '../sciDrag';
import type { CoastMudSpec, CoastText } from './coast';
import './coast.css';

// The mud sample (job 8): the spade brought up a core of mud from under the mangroves, in a clear tube. In it lie
// old leaves, layer under layer: a green one on top, brown ones below, black crumbs deeper down, and at the
// bottom mud that is almost black. Put the right age beside each layer: the deeper, the older. On land a fallen
// leaf rots away within a year; in the wet mud it stays, and so does the carbon in it, for a very long time.
//
// Drag an age onto the slot beside its layer (or tap the age, then the slot).

type Props = { spec: CoastMudSpec; text: CoastText['mud']; onDone: (ok: boolean) => void };

/** The middle of each layer in the picture (modderkern, 195 × 520), as a part of its height, from the top down. */
const LAYER = [0.22, 0.39, 0.61, 0.84];

export function CoastMud({ spec, text, onDone }: Props) {
  const ages = spec.young ? text.agesYoung : text.ages;
  /** The ages to place, one per layer of the spec, in a mixed-up order. */
  const pool = useMemo(() => spec.layers.map((layer, k) => ({ layer, label: ages[k] ?? '' })).sort(() => Math.random() - 0.5), [spec, ages]);
  const [placed, setPlaced] = useState<number[]>([]);
  const [say, setSay] = useState(text.how);
  const [bad, setBad] = useState(false);
  const [shake, setShake] = useState<number | null>(null);
  const slots = useRef<(HTMLDivElement | null)[]>([]);
  const all = placed.length >= spec.layers.length;

  const put = (layer: number, at: number) => {
    if (placed.includes(layer)) return;
    if (at !== layer) {
      play('hmm');
      setBad(true);
      setSay(text.wrong);
      setShake(layer);
      window.setTimeout(() => setShake(null), 400);
      return;
    }
    const next = [...placed, layer];
    setPlaced(next);
    setBad(false);
    play('squish');
    play('good', { at: 0.1 });
    if (next.length >= spec.layers.length) {
      play('win', { at: 0.3 });
      setSay(text.done);
    } else setSay(text.right);
  };

  const { drag, grab, chosen, setChosen } = useDrag<number>((layer, x, y) => {
    const k = spec.layers.findIndex((l, i) => !placed.includes(l) && over(slots.current[i], x, y, 10));
    if (k >= 0) put(layer, spec.layers[k]);
  });
  const near = drag?.moved ? spec.layers.findIndex((_, i) => over(slots.current[i], drag.x, drag.y, 10)) : -1;

  return (
    <div className="sci sci--creek">
      <header className="cp__head">
        <h2>{text.title}</h2>
        <button className="icon-btn" onClick={() => onDone(all)} aria-label={text.back}>
          ✕
        </button>
      </header>
      <p className={bad ? 'cp__say is-bad' : 'cp__say'} key={say}>
        {say}
      </p>
      <div className="coast__mud">
        <div className="coast__core">
          <Art id="modderkern" />
        </div>
        <div className="coast__slots">
          {spec.layers.map((layer, i) => {
            const done = placed.includes(layer);
            return (
              <div
                key={layer}
                ref={(el) => {
                  slots.current[i] = el;
                }}
                className={`coast__slot${done ? ' is-full' : near === i ? ' is-over' : ''}`}
                style={{ top: `${LAYER[layer] * 100}%` }}
                onClick={() => {
                  if (chosen === null || done) return;
                  setChosen(null);
                  put(chosen, layer);
                }}
              >
                {done && <span className="coast__age">{pool.find((p) => p.layer === layer)?.label}</span>}
              </div>
            );
          })}
        </div>
      </div>
      {!all && (
        <div className="coast__ages">
          {pool
            .filter((p) => !placed.includes(p.layer))
            .map((p) => (
              <button
                key={p.layer}
                className={`coast__age${chosen === p.layer ? ' is-chosen' : ''}${drag?.moved && drag.item === p.layer ? ' is-lifted' : ''}${shake === p.layer ? ' is-shake' : ''}`}
                onPointerDown={grab(p.layer)}
              >
                {p.label}
              </button>
            ))}
        </div>
      )}
      {drag?.moved && (
        <span className="coast__age is-ghost" style={{ left: drag.x, top: drag.y }}>
          {pool.find((p) => p.layer === drag.item)?.label}
        </span>
      )}
      {all && (
        <button className="btn btn--big btn--green btn--pulse sci__go" onClick={() => onDone(true)}>
          {text.back}
        </button>
      )}
    </div>
  );
}
