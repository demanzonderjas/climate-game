import { useRef, useState } from 'react';
import { Art } from '../../components/Art';
import { fmt } from '../../i18n';
import { play } from '../../lib/sound';
import { useDrag, useRun } from '../sciDrag';
import type { CoastPlantSpec, CoastText } from './coast';
import './coast.css';

// Planting mangroves (job 8): a stretch of the creek at low tide, seen from the side, its two banks facing each
// other (one picture, the second mirrored) with the low water in the middle. Drag the young mangroves from the
// tray onto the banks. Only the wet mud works: up on the dry sand the sea never reaches the roots and the
// seedling dries out; down in the water it washes away. Mangroves grow where the tide comes and goes.
// When every seedling stands, the tide comes in over the mud and round the young trees.

type Props = { spec: CoastPlantSpec; text: CoastText['plant']; onDone: (ok: boolean) => void };

/** The wet mud of one bank (kreek-oever, 1080 × 806), as parts of the picture's width and height. */
const MUD: [number, number][] = [
  [0.19, 0.62], [0.27, 0.47], [0.41, 0.4], [0.55, 0.44], [0.74, 0.51], [0.87, 0.57],
  [0.8, 0.63], [0.7, 0.7], [0.65, 0.78], [0.42, 0.72], [0.25, 0.66],
];
/** How near two seedlings on one bank may stand (part of the bank's width). */
const ROOM = 0.1;

function inside(poly: [number, number][], u: number, v: number): boolean {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > v !== yj > v && u < ((xj - xi) * (v - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

/** What lies at (u, v) on a bank: the mud, the creek's water or the dry land. */
function zone(u: number, v: number): 'mud' | 'deep' | 'dry' {
  if (inside(MUD, u, v)) return 'mud';
  if ((u > 0.66 && v > 0.7) || (u > 0.78 && v > 0.6) || (u > 0.88 && v > 0.52)) return 'deep';
  return 'dry';
}

/** A seedling put down: on which bank (0 left, 1 right), where (parts of the bank), and how it fares. */
type Seedling = { id: number; bank: 0 | 1; u: number; v: number; how: 'ok' | 'dry' | 'deep' };

export function CoastPlant({ spec, text, onDone }: Props) {
  const all = spec.perBank * 2;
  const stage = useRef<HTMLDivElement>(null);
  const [plants, setPlants] = useState<Seedling[]>([]);
  const [say, setSay] = useState(text.how);
  const [bad, setBad] = useState(false);
  const next = useRef(0);
  const good = plants.filter((p) => p.how === 'ok');
  const left = all - good.length;
  const full = left === 0;
  const tide = useRun(full, 3.5, () => {
    setSay(text.why);
    play('good');
  });

  const put = (x: number, y: number) => {
    const r = stage.current?.getBoundingClientRect();
    if (!r || x < r.left || x > r.right || y < r.top || y > r.bottom) return;
    const half = r.width / 2;
    const bank: 0 | 1 = x - r.left < half ? 0 : 1;
    const u = bank === 0 ? (x - r.left) / half : (r.right - x) / half;
    const v = (y - r.top) / r.height;
    const how = zone(u, v);
    const id = next.current++;
    if (how !== 'mud') {
      // It does not take: it dries out or washes away, and goes back into the tray.
      setPlants((list) => [...list, { id, bank, u, v, how }]);
      window.setTimeout(() => setPlants((list) => list.filter((p) => p.id !== id)), 1100);
      play(how === 'dry' ? 'crunch' : 'splash', { vol: 0.6 });
      play('hmm', { at: 0.3 });
      setBad(true);
      setSay(how === 'dry' ? text.dry : text.deep);
      return;
    }
    const mine = good.filter((p) => p.bank === bank);
    if (mine.length >= spec.perBank) {
      play('hmm');
      setBad(true);
      setSay(text.full);
      return;
    }
    if (mine.some((p) => Math.hypot(p.u - u, (p.v - v) * 0.75) < ROOM)) {
      play('hmm');
      setBad(true);
      setSay(text.close);
      return;
    }
    setPlants((list) => [...list, { id, bank, u, v, how: 'ok' }]);
    play('squish');
    play('pluck', { at: 0.12, vol: 0.5 });
    setBad(false);
    if (left - 1 <= 0) {
      setSay(text.tide);
      play('slosh', { at: 0.3 });
      play('lap', { at: 1.2 });
      play('lap', { at: 2.4 });
    } else setSay(fmt(text.good, { n: left - 1 }));
  };

  const { drag, grab, chosen, setChosen } = useDrag<number>((_, x, y) => put(x, y));
  const tapStage = (e: React.MouseEvent) => {
    if (chosen === null) return;
    setChosen(null);
    put(e.clientX, e.clientY);
  };

  return (
    <div className="sci sci--creek">
      <header className="cp__head">
        <h2>{text.title}</h2>
        <button className="icon-btn" onClick={() => onDone(full && tide >= 1)} aria-label={text.back}>
          ✕
        </button>
      </header>
      <p className={bad ? 'cp__say is-bad' : 'cp__say'} key={say}>
        {say}
      </p>
      <div className="coast__stage coast__stage--bank" ref={stage} onClick={tapStage}>
        <Art id="kreek-oever" className="coast__bank" />
        <Art id="kreek-oever" className="coast__bank is-right" />
        {plants.map((p) => (
          <Art
            key={p.id}
            id="mangrove-kiem"
            className={`coast__plant${p.how === 'dry' ? ' is-dry' : p.how === 'deep' ? ' is-deep' : ''}`}
            style={{ left: `${p.bank === 0 ? p.u * 50 : 100 - p.u * 50}%`, top: `${p.v * 100}%` }}
          />
        ))}
        {full && <div className="coast__tide" style={{ height: `${22 + tide * 32}%` }} />}
      </div>
      {!full && (
        <div className="coast__tray">
          {Array.from({ length: left }, (_, i) => (
            <button
              key={i}
              className={`coast__seed${chosen === i ? ' is-chosen' : ''}${drag?.moved && drag.item === i ? ' is-lifted' : ''}`}
              onPointerDown={grab(i)}
              aria-label={text.how}
            >
              <Art id="mangrove-kiem" />
            </button>
          ))}
        </div>
      )}
      {drag?.moved && <Art id="mangrove-kiem" className="sci__ghost coast__ghost" style={{ left: drag.x, top: drag.y }} />}
      {full && tide >= 1 && (
        <button className="btn btn--big btn--green btn--pulse sci__go" onClick={() => onDone(true)}>
          {text.back}
        </button>
      )}
    </div>
  );
}
