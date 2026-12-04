import { useEffect, useMemo, useRef, useState } from 'react';
import { Art } from '../../components/Art';
import { play } from '../../lib/sound';
import type { TrailText } from './plastic';
import './plastic.css';

// Follow the bottle back (job 3): a maze read from its end to its start. The island seen from above, the streams
// drawn over it. The bottle lies where the creek runs into the sea; drag it up the stream, and at every fork
// choose the way. Little bits of plastic lie along the way it came, nothing along the others: a stream that
// starts at a spring, a well or the rocks brings clean water, and the bottle goes back to the fork. The right
// way ends at the drain, and the drain's pipe goes to the overflowing bin in the village: there it started.
// Then the bottle's whole trip plays forwards, from the bin to the sea.
//
// Older children get more forks, and fewer bits of plastic to read the way by.

type Props = { grade: number; text: TrailText; onDone: (ok: boolean) => void };

type End = 'palms' | 'rocks' | 'well';
/** A place on the map (in the picture's units, 100 × 75): where the streams meet, or where one starts. */
type Node = { id: string; x: number; y: number; parent?: string; end?: End | 'drain' | 'bin'; right?: boolean; from?: number };

/** The streams, from the sea up. `right`: on the bottle's way. `from`: only from this grade on. */
const NODES: Node[] = [
  { id: 'sea', x: 50, y: 63 },
  { id: 'mouth', x: 50, y: 56, parent: 'sea', right: true },
  { id: 'a', x: 49, y: 46, parent: 'mouth', right: true },
  { id: 'b', x: 33, y: 39, parent: 'a' },
  { id: 'b1', x: 17, y: 30, parent: 'b', end: 'palms' },
  { id: 'b2', x: 30, y: 24, parent: 'b', from: 2 },
  { id: 'b2a', x: 20, y: 13, parent: 'b2', end: 'rocks' },
  { id: 'b2b', x: 38, y: 13, parent: 'b2', end: 'well' },
  { id: 'c', x: 64, y: 38, parent: 'a', right: true },
  { id: 'c1', x: 84, y: 31, parent: 'c', end: 'rocks' },
  { id: 'd', x: 60, y: 25, parent: 'c', right: true },
  { id: 'd1', x: 50, y: 12, parent: 'd', end: 'palms', from: 2 },
  { id: 'drain', x: 69, y: 15, parent: 'd', end: 'drain', right: true },
  { id: 'bin', x: 82, y: 9, parent: 'drain', end: 'bin', right: true },
];
const END_ART: Record<End, string> = { palms: 'palm', rocks: 'steen', well: 'waterput' };
const BITS = ['rietje', 'zak', 'kwal-dop', 'bottle', 'slipper'];

const byId = (list: Node[], id: string) => list.find((n) => n.id === id)!;

export function BottleTrail({ grade, text, onDone }: Props) {
  const nodes = useMemo(() => NODES.filter((n) => (n.from ?? 0) <= grade), [grade]);
  const kids = (id: string) => nodes.filter((n) => n.parent === id);
  const [at, setAt] = useState('mouth');
  const [moving, setMoving] = useState(false);
  const [seen, setSeen] = useState<string[]>([]);
  const seenNow = useRef<string[]>([]);
  const [way, setWay] = useState<string[]>(['sea', 'mouth']);
  // The same, for what runs later (a timer sees the state of the moment it was set).
  const wayNow = useRef<string[]>(['sea', 'mouth']);
  const walk = (id: string) => {
    wayNow.current = [...wayNow.current, id];
    setWay(wayNow.current);
  };
  const [say, setSay] = useState(`${text.how} ${text.clue}`);
  const [bad, setBad] = useState(false);
  const [phase, setPhase] = useState<'go' | 'replay' | 'done'>('go');
  const [pos, setPos] = useState(() => byId(NODES, 'mouth'));
  const [dur, setDur] = useState(0.9);
  const frame = useRef<HTMLDivElement>(null);
  const grab = useRef<{ x: number; y: number } | null>(null);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);
  const later = (ms: number, f: () => void) => timers.current.push(window.setTimeout(f, ms));

  /** The bottle goes along a row of nodes, one leg after the other. */
  const travel = (path: Node[], legMs: number, then: () => void) => {
    setMoving(true);
    setDur(legMs / 1000);
    path.forEach((n, k) => later(k * legMs, () => setPos(n)));
    later(path.length * legMs, () => {
      setMoving(false);
      then();
    });
  };

  const go = (to: Node) => {
    if (moving || phase !== 'go') return;
    play('slosh', { vol: 0.6 });
    setBad(false);
    travel([to], 800, () => {
      if (to.end && to.end !== 'drain' && to.end !== 'bin') {
        // A clean stream: back to the fork.
        play('hmm');
        setBad(true);
        setSay(`${text.ends[to.end]} ${text.wrong}`);
        // Back down to the nearest fork that still has a way to try: a stream whose every way was clean is done too.
        const gone = [...seenNow.current, to.id];
        const back: Node[] = [];
        let node = byId(nodes, to.parent!);
        back.push(node);
        while (node.parent && node.id !== 'mouth' && kids(node.id).every((k) => gone.includes(k.id))) {
          gone.push(node.id);
          node = byId(nodes, node.parent);
          back.push(node);
        }
        seenNow.current = gone;
        setSeen(gone);
        const stop = node.id;
        wayNow.current = wayNow.current.slice(0, wayNow.current.indexOf(stop) + 1);
        setWay(wayNow.current);
        later(1600, () => travel(back, 700, () => setAt(stop)));
        return;
      }
      walk(to.id);
      setAt(to.id);
      if (to.end === 'drain') {
        play('gurgle');
        setSay(text.drain);
        // The drain's pipe runs under the street to the bin.
        later(2200, () => {
          const bin = byId(nodes, 'bin');
          travel([bin], 1100, () => {
            play('clunk');
            play('good', { at: 0.2 });
            walk('bin');
            setAt('bin');
            setSay(text.bin);
            later(2600, replay);
          });
        });
        return;
      }
      play('pop', { vol: 0.5 });
      const next = kids(to.id);
      // A bend with one way on: on it goes by itself.
      if (next.length === 1) later(250, () => go(next[0]));
    });
  };

  /** The whole trip forwards: from the bin, down the drain, the creek to the sea. */
  const replay = () => {
    setPhase('replay');
    setBad(false);
    setSay(text.replay);
    play('whoosh');
    const path = [...wayNow.current, 'bin'].filter((id, k, all) => all.indexOf(id) === k).reverse().map((id) => byId(nodes, id));
    travel(path.slice(1), 650, () => {
      play('splash', { vol: 0.7 });
      play('win', { at: 0.3 });
      setSay(text.done);
      setPhase('done');
    });
  };

  // Dragging the bottle: the fork's stream that points the way the finger went.
  const local = (e: React.PointerEvent) => {
    const r = frame.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 75 };
  };
  const options = phase === 'go' && !moving ? kids(at).filter((n) => !seen.includes(n.id)) : [];
  const onDown = (e: React.PointerEvent) => {
    if (!options.length) return;
    e.stopPropagation();
    try {
      (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
    } catch {
      // A pointer the browser no longer knows: nothing to hold on to.
    }
    grab.current = local(e);
    play('flip');
  };
  const onMove = (e: React.PointerEvent) => {
    const g = grab.current;
    if (!g) return;
    const p = local(e);
    const dx = p.x - g.x;
    const dy = p.y - g.y;
    if (Math.hypot(dx, dy) < 4) return;
    grab.current = null;
    const here = byId(nodes, at);
    let best: Node | null = null;
    let score = -2;
    for (const n of options) {
      const ax = n.x - here.x;
      const ay = n.y - here.y;
      const c = (ax * dx + ay * dy) / (Math.hypot(ax, ay) * Math.hypot(dx, dy));
      if (c > score) {
        score = c;
        best = n;
      }
    }
    if (best && score > 0.3) go(best);
  };
  const onUp = () => {
    grab.current = null;
  };

  /** A stream from a node to its parent, a little curved. */
  const stream = (n: Node) => {
    const p = byId(nodes, n.parent!);
    const mx = (n.x + p.x) / 2 + (n.y - p.y) * 0.08;
    const my = (n.y + p.y) / 2 - (n.x - p.x) * 0.08;
    return `M${p.x} ${p.y} Q${mx} ${my} ${n.x} ${n.y}`;
  };
  // The bits of plastic along the bottle's way: two on a leg for the youngest, one for older children.
  const bits = nodes
    .filter((n) => n.right && n.parent && n.end !== 'bin' && n.id !== 'mouth')
    .flatMap((n, k) => {
      const p = byId(nodes, n.parent!);
      const ts = grade <= 1 ? [0.35, 0.7] : [0.55];
      return ts.map((t, j) => ({ key: `${n.id}${j}`, art: BITS[(k * 2 + j) % BITS.length], x: p.x + (n.x - p.x) * t + 1.6, y: p.y + (n.y - p.y) * t - 0.6, rot: ((k + j) % 3) * 40 - 40 }));
    });
  const there = (n: Node) => ({ left: `${n.x}%`, top: `${(n.y / 75) * 100}%` });

  return (
    <div className="sci pt">
      <header className="cp__head">
        <h2>{text.title}</h2>
        <button className="icon-btn" onClick={() => onDone(phase === 'done')} aria-label={text.back}>
          ✕
        </button>
      </header>
      <p className={bad ? 'cp__say is-bad' : 'cp__say'} key={say}>
        {say}
      </p>
      <div className="pt__frame" ref={frame}>
        <Art id="kreek-boven" className="pt__map" />
        <svg className="pt__streams" viewBox="0 0 100 75">
          {nodes
            .filter((n) => n.parent && n.end !== 'bin')
            .map((n) => (
              <path key={`e${n.id}`} d={stream(n)} className="pt__bank" />
            ))}
          {nodes
            .filter((n) => n.parent && n.end !== 'bin')
            .map((n) => (
              <path key={`w${n.id}`} d={stream(n)} className={seen.includes(n.id) ? 'pt__water is-seen' : 'pt__water'} />
            ))}
          {/* The drain's pipe, under the street to the bin. */}
          <path d={stream(byId(nodes, 'bin'))} className={way.includes('bin') ? 'pt__pipe is-on' : 'pt__pipe'} />
          {options.map((n) => (
            <circle key={`o${n.id}`} cx={(n.x + byId(nodes, at).x) / 2} cy={(n.y + byId(nodes, at).y) / 2} r={1.6} className="pt__way" onClick={() => go(n)} />
          ))}
        </svg>
        {bits.map((b) => (
          <Art key={b.key} id={b.art} className="pt__bit" style={{ left: `${b.x}%`, top: `${(b.y / 75) * 100}%`, transform: `translate(-50%, -50%) rotate(${b.rot}deg)` }} />
        ))}
        {nodes
          .filter((n) => n.end)
          .map((n) => (
            <div key={`p${n.id}`} className={`pt__end pt__end--${n.end}`} style={there(n)} onClick={() => options.includes(n) && go(n)}>
              <Art id={n.end === 'drain' ? 'regenput' : n.end === 'bin' ? 'vuilbak-vol' : END_ART[n.end as End]} />
            </div>
          ))}
        <div className="pt__houses" style={there({ id: 'v', x: 90, y: 14 })}>
          <Art id="dorphuis" />
        </div>
        <div
          className={['pt__bottle', options.length && 'is-ready', phase === 'replay' && 'is-replay'].filter(Boolean).join(' ')}
          style={{ ...there(pos), transitionDuration: `${dur}s` }}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
        >
          <Art id="bottle" />
        </div>
      </div>
      {phase === 'done' && (
        <button className="btn btn--big btn--green btn--pulse sci__go" onClick={() => onDone(true)}>
          {text.back}
        </button>
      )}
    </div>
  );
}
