import { useMemo, useRef, useState } from 'react';
import { Art, artUrl } from '../../components/Art';
import { fmt } from '../../i18n';
import { play } from '../../lib/sound';
import type { SieveText } from './plastic';
import { usePlasticDrag } from './plasticDrag';
import './plastic.css';

// Sieving a scoop of beach sand in Lani's lab (job 4). Shake the sieve by dragging it to and fro: the fine sand
// falls through. What is left is too small to tell apart by eye, so it goes under the magnifier one by one: a
// grain of sand, a bit of shell, a tiny sea creature, or a crumb of plastic? Drag it into its dish. Last: how
// many plastic crumbs were in one scoop of sand? Plastic does not go away; it breaks into smaller and smaller bits.
//
// Older children get a bigger scoop with more in it.

type Props = { grade: number; text: SieveText; onDone: (ok: boolean) => void };
type Kind = 'sand' | 'shell' | 'animal' | 'plastic';
type Bit = { id: string; kind: Kind; art: string; x: number; y: number; rot: number };

const KINDS: Kind[] = ['sand', 'shell', 'animal', 'plastic'];
const ART: Record<Kind, string> = { sand: 'kruimel-zand', shell: 'kruimel-schelp', animal: 'kruimel-diertje', plastic: 'kruimel-plastic' };
const PLASTIC = ['kruimel-plastic', 'kruimel-plastic-blauw', 'kruimel-plastic-groen'];
/** The middle of the sieve's mesh on its picture (zeef), in parts of a hundred. */
const MESH = { x: 42, y: 43 };

function seeded(n: number) {
  let a = n * 9301 + 49297;
  return () => {
    a = (a * 9301 + 49297) % 233280;
    return a / 233280;
  };
}

function scoop(grade: number): Bit[] {
  const rnd = seeded(7 + grade);
  const count: Record<Kind, number> = grade <= 1 ? { sand: 2, shell: 1, animal: 1, plastic: 2 } : grade <= 2 ? { sand: 2, shell: 2, animal: 1, plastic: 3 } : { sand: 3, shell: 2, animal: 1, plastic: 4 };
  const list: Bit[] = [];
  let p = 0;
  for (const kind of KINDS) {
    for (let k = 0; k < count[kind]; k++) {
      const art = kind === 'plastic' ? PLASTIC[p++ % PLASTIC.length] : ART[kind];
      list.push({ id: `${kind}${k}`, kind, art, x: 0, y: 0, rot: 0 });
    }
  }
  // Mixed up, and spread over the sieve.
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list.map((b, i) => {
    const a = (i / list.length) * Math.PI * 2 + rnd();
    const r = 0.12 + rnd() * 0.16;
    return { ...b, x: MESH.x + Math.cos(a) * r * 90, y: MESH.y + Math.sin(a) * r * 50, rot: rnd() * 360 };
  });
}

/** Grains of fine sand over the mesh, as dots. */
const GRAINS = Array.from({ length: 90 }, (_, i) => {
  const rnd = seeded(i + 3);
  const a = rnd() * Math.PI * 2;
  const r = Math.sqrt(rnd()) * 0.36;
  return { x: MESH.x + Math.cos(a) * r * 85, y: MESH.y + Math.sin(a) * r * 45, r: 0.9 + rnd() * 1.1, c: rnd() < 0.15 ? '#e8d8a8' : rnd() < 0.5 ? '#f3deaa' : '#d9c08a' };
});

export function Sieve({ grade, text, onDone }: Props) {
  const bits = useMemo(() => scoop(grade), [grade]);
  const shakes = grade <= 1 ? 6 : 9;
  const [shook, setShook] = useState(0);
  const [phase, setPhase] = useState<'shake' | 'sort' | 'count' | 'done'>('shake');
  const [sorted, setSorted] = useState<Record<string, Kind>>({});
  const [say, setSay] = useState(text.shake);
  const [bad, setBad] = useState(false);
  const [shake, setShake] = useState<string | null>(null);
  const [x, setX] = useState(0);
  const [falls, setFalls] = useState<{ id: number; x: number }[]>([]);
  const drag = useRef<{ x: number; dir: number; turn: number } | null>(null);
  const plastic = bits.filter((b) => b.kind === 'plastic').length;
  const current = bits.find((b) => !sorted[b.id]);
  const choices = useMemo(() => {
    const step = grade <= 1 ? 1 : 2;
    const set = new Set([plastic, plastic + step, Math.max(1, plastic - step)]);
    if (set.size < 3) set.add(plastic + step * 2);
    return [...set].sort((a, b) => a - b);
  }, [plastic, grade]);

  // Shaking: every time the sieve turns round, more sand falls through.
  const onDown = (e: React.PointerEvent) => {
    if (phase !== 'shake') return;
    try {
      (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
    } catch {
      // Nothing to hold on to.
    }
    drag.current = { x: e.clientX, dir: 0, turn: e.clientX };
  };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || phase !== 'shake') return;
    const w = (e.currentTarget as Element).getBoundingClientRect().width;
    const dx = e.clientX - d.x;
    setX(Math.max(-12, Math.min(12, (dx / w) * 60)));
    // `turn`: the furthest point in the way it goes now; going back far enough from there is one shake.
    const back = e.clientX - d.turn;
    const far = Math.abs(back) > w * 0.06;
    if (d.dir === 0) {
      if (far) {
        d.dir = Math.sign(back);
        d.turn = e.clientX;
      }
    } else if (Math.sign(back) === d.dir) d.turn = e.clientX;
    else if (far) {
      shakeOnce();
      d.dir = -d.dir;
      d.turn = e.clientX;
    }
  };
  const onUp = () => {
    drag.current = null;
    setX(0);
  };
  const shakeOnce = () => {
    play('rattle', { vol: 0.5, dur: 0.25 });
    setFalls((f) => [...f.slice(-8), { id: Date.now() + Math.random(), x: 30 + Math.random() * 40 }]);
    const next = Math.min(shook + 1, shakes);
    setShook(next);
    if (next >= shakes) {
      play('good');
      setSay(`${text.shook} ${text.sort}`);
      setPhase('sort');
      drag.current = null;
      setX(0);
    }
  };

  const sort = (id: string, kind: Kind) => {
    const b = bits.find((n) => n.id === id);
    if (!b || phase !== 'sort' || sorted[id]) return;
    if (b.kind !== kind) {
      play('hmm');
      setBad(true);
      setShake(kind);
      setSay(text.wrong);
      window.setTimeout(() => setShake(null), 400);
      return;
    }
    play(kind === 'plastic' ? 'clink' : 'plop');
    setBad(false);
    const next = { ...sorted, [id]: kind };
    setSorted(next);
    if (bits.every((n) => next[n.id])) {
      setSay(`${text.right[kind]} ${text.count}`);
      setPhase('count');
    } else setSay(text.right[kind]);
  };
  const { ghost, over, grab } = usePlasticDrag({
    onDrop: (id, to) => KINDS.includes(to as Kind) && sort(id, to as Kind),
  });

  const count = (n: number) => {
    if (n !== plastic) {
      play('hmm');
      setBad(true);
      setShake(`n${n}`);
      setSay(text.countWrong);
      window.setTimeout(() => setShake(null), 400);
      return;
    }
    play('win');
    setBad(false);
    setSay(`${fmt(text.done, { n })}`);
    setPhase('done');
  };

  const left = 1 - shook / shakes;
  return (
    <div className="sci pk" style={{ backgroundImage: `url(${artUrl('kruimel-lab')})` }}>
      <header className="cp__head">
        <h2>{text.title}</h2>
        <button className="icon-btn" onClick={() => onDone(phase === 'done')} aria-label={text.back}>
          ✕
        </button>
      </header>
      <p className={bad ? 'cp__say is-bad' : 'cp__say'} key={say}>
        {say}
      </p>
      <div className={`pk__table pk__table--${phase}`}>
        <div
          className={phase === 'shake' ? 'pk__sieve is-shake' : 'pk__sieve'}
          style={{ transform: `translateX(${x}%)` }}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
        >
          <Art id="zeef" />
          <svg className="pk__sand" viewBox="0 0 100 100" preserveAspectRatio="none">
            {GRAINS.slice(0, Math.round(GRAINS.length * left)).map((g, i) => (
              <circle key={i} cx={g.x} cy={g.y} r={g.r} fill={g.c} />
            ))}
          </svg>
          {bits
            .filter((b) => !sorted[b.id] && b !== (phase === 'sort' ? current : undefined))
            .map((b) => (
              <Art key={b.id} id={b.art} className="pk__bit" style={{ left: `${b.x}%`, top: `${b.y}%`, transform: `translate(-50%, -50%) rotate(${b.rot}deg)` }} />
            ))}
          {falls.map((f) => (
            <span key={f.id} className="pk__fall" style={{ left: `${f.x}%` }} />
          ))}
        </div>
        {phase !== 'shake' && (
          <div className="pk__loupe">
            <Art id="loep" className="pk__glass" />
            {current && phase === 'sort' && (
              <div className={ghost ? 'pk__big is-away' : 'pk__big'} onPointerDown={grab(current.id)}>
                <Art id={current.art} />
              </div>
            )}
          </div>
        )}
        {phase !== 'shake' && (
          <div className="pk__dishes">
            {KINDS.map((k) => (
              <button
                key={k}
                data-drop={k}
                className={['pk__dish', over === k && 'is-over', shake === k && 'is-shake'].filter(Boolean).join(' ')}
                onClick={() => current && sort(current.id, k)}
              >
                <span className="pk__in">
                  {bits
                    .filter((b) => sorted[b.id] === k)
                    .map((b) => (
                      <Art key={b.id} id={b.art} />
                    ))}
                </span>
                <span className="pk__name">{text.kinds[k]}</span>
              </button>
            ))}
          </div>
        )}
      </div>
      {phase === 'count' && (
        <div className="sr__choices">
          {choices.map((n) => (
            <button key={n} className={shake === `n${n}` ? 'sr__choice is-shake' : 'sr__choice'} onClick={() => count(n)}>
              {n}
            </button>
          ))}
        </div>
      )}
      {ghost && current && (
        <div className="pk__ghost" style={{ left: ghost.x, top: ghost.y }}>
          <Art id={current.art} />
        </div>
      )}
      {phase === 'done' && (
        <button className="btn btn--big btn--green btn--pulse sci__go" onClick={() => onDone(true)}>
          {text.back}
        </button>
      )}
    </div>
  );
}
