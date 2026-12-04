import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Art } from '../components/Art';
import { fmt, useT } from '../i18n';
import { isles as NL } from '../i18n/nl-isles';
import { play } from '../lib/sound';
import { mid } from './GhostHand';
import { HintButton, carryPic, move, spot, useDemo } from './useDemo';

// Inside the compost heap on Boereneiland. You dive into the heap from the farm and do two things:
//
//   sort   things from the kitchen come one at a time. What rots goes in the heap (drag it onto it, or tap
//          the heap), what never rots (a can, plastic, a battery) goes in the crate. Each one says why.
//   worms  the worms wake up and pop out of their holes: tap one to give it a bite. Now and then a bit of
//          plastic pops up instead; worms don't eat that. Every bite makes the heap darker, until it is compost.
//          Nothing to read while you tap: one thing about worms comes at the end, with the compost.

type Props = { onDone: (fed: boolean) => void; debug?: boolean };

/** What may go in, and what may not: by picture. */
const ROTS = ['banana', 'apple', 'eggshell', 'leaves', 'carrot', 'theezakje', 'koffiedik'];
const NEVER = ['can', 'bottle', 'bag', 'batterij'];
/** How many of each come in one visit. */
const SORT = { yes: 6, no: 3 };
/** Bites to give before the compost is ready. */
const BITES = 12;
/** After this many wrong tries in a row the hand shows where it goes. */
const HINT_AFTER = 2;
/** The holes in the heap, as parts of the heap's box (2 wide, 1 tall; see `.cp__heap`). On a phone held upright the heap is wider than the screen, so they stay away from its ends. */
const HOLES: [number, number][] = [[0.5, 0.36], [0.3, 0.6], [0.7, 0.56], [0.23, 0.8], [0.42, 0.8], [0.62, 0.84], [0.78, 0.78]];

type Drag = { x: number; y: number; sx: number; sy: number; moved: boolean; over: 'heap' | 'crate' | null };
/** Something up out of a hole: a worm, or a bit of plastic. `hit` once tapped. */
type Pop = { hole: number; what: 'worm' | string; until: number; hit: boolean; id: number };

const shuffle = <T,>(list: T[]) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

export function Compost({ onDone, debug }: Props) {
  const t = useT();
  const c = (t.isles.boer.farm ?? NL.boer.farm!).compost;
  const queue = useMemo(() => shuffle([...shuffle(ROTS).slice(0, SORT.yes), ...shuffle(NEVER).slice(0, SORT.no)]), []);
  /** Which thing about worms you learn this visit (picked by chance): told at the end, when there is time to read. */
  const wormFact = useMemo(() => Math.floor(Math.random() * 1000), []);
  const [step, setStep] = useState<'sort' | 'worms' | 'done'>('sort');
  const [at, setAt] = useState(0);
  const [say, setSay] = useState(c.feed);
  const [sayBad, setSayBad] = useState(false);
  /** Things in the heap, so it fills up as you sort; and things in the crate. */
  const [inHeap, setInHeap] = useState<string[]>([]);
  const [inCrate, setInCrate] = useState<string[]>([]);
  const [bounce, setBounce] = useState<'heap' | 'crate' | null>(null);
  const [drag, setDragState] = useState<Drag | null>(null);
  const dragRef = useRef<Drag | null>(null);
  const setDrag = (d: Drag | null) => {
    dragRef.current = d;
    setDragState(d);
  };
  const dragged = useRef(false);
  const heapRef = useRef<HTMLDivElement>(null);
  const crateRef = useRef<HTMLDivElement>(null);
  const [fed, setFed] = useState(0);
  const [pops, setPops] = useState<Pop[]>([]);
  const nextId = useRef(0);
  const fedRef = useRef(0);
  fedRef.current = fed;
  const item = step === 'sort' ? queue[at] : undefined;

  const talk = (text: string, bad = false) => {
    setSay(text);
    setSayBad(bad);
  };

  // ---------- the hand that shows how ----------

  // Sorting: the thing from the kitchen onto the heap or into the crate, where it belongs.
  const sortDemo = () => (item ? move(spot('.cp__item'), mid(ROTS.includes(item) ? heapRef.current : crateRef.current), carryPic(item)) : null);
  const { show, ghost } = useDemo(step === 'sort' ? 'sort' : null, sortDemo);
  const misses = useRef(0);
  const hint = () => {
    play('chime');
    misses.current = 0;
    if (step === 'sort') {
      talk(c.feed);
      show();
    } else talk(c.worms);
  };

  // ---------- sorting ----------

  const drop = (where: 'heap' | 'crate') => {
    if (!item) return;
    const rots = ROTS.includes(item);
    const fact = c.facts[item] ?? '';
    if ((where === 'heap' && !rots) || (where === 'crate' && rots)) {
      play('bad');
      setBounce(where);
      talk(where === 'heap' ? `${fact} ${c.notIn}` : c.keep, true);
      misses.current += 1;
      if (misses.current >= HINT_AFTER) {
        misses.current = 0;
        show();
      }
      return;
    }
    misses.current = 0;
    // Onto the soft heap, or into the crate; then that it was right.
    play(where === 'heap' ? 'squish' : 'thud', { vol: where === 'heap' ? 1 : 0.6 });
    play('good', { at: 0.15 });
    talk(fact);
    if (where === 'heap') setInHeap((h) => [...h, item]);
    else setInCrate((k) => [...k, item]);
    const next = at + 1;
    setAt(next);
    if (next >= queue.length) {
      window.setTimeout(() => {
        setStep('worms');
        talk(c.worms);
      }, 1800);
    }
  };
  useEffect(() => {
    if (!bounce) return;
    const id = window.setTimeout(() => setBounce(null), 450);
    return () => window.clearTimeout(id);
  }, [bounce]);

  const overOf = (x: number, y: number): Drag['over'] => {
    const inside = (el: HTMLElement | null, pad: number) => {
      const r = el?.getBoundingClientRect();
      return !!r && x > r.left - pad && x < r.right + pad && y > r.top - pad && y < r.bottom + pad;
    };
    if (inside(crateRef.current, 16)) return 'crate';
    if (inside(heapRef.current, 0)) return 'heap';
    return null;
  };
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

  // ---------- the worms ----------

  // Something pops up every so often, a little faster the more worms you fed; it ducks away again by itself.
  useEffect(() => {
    if (step !== 'worms') return;
    let alive = true;
    let timer = 0;
    const tick = () => {
      if (!alive) return;
      const now = performance.now();
      setPops((ps) => {
        const live = ps.filter((p) => p.until > now);
        if (live.length >= 4) return live;
        const free = HOLES.map((_, i) => i).filter((i) => !live.some((p) => p.hole === i));
        const hole = free[Math.floor(Math.random() * free.length)];
        const trash = Math.random() < 0.18 ? NEVER[Math.floor(Math.random() * 2) + 1] : null;
        // Never shorter than a second: a six-year-old has to see it, aim and tap.
        const stay = Math.max(1000, 1400 - fedRef.current * 55);
        return [...live, { hole, what: trash ?? 'worm', until: now + stay, hit: false, id: nextId.current++ }];
      });
      timer = window.setTimeout(tick, Math.max(280, 600 - fedRef.current * 28) + Math.random() * 200);
    };
    timer = window.setTimeout(tick, 500);
    // Clears away what ducked down, so the holes free up.
    const sweep = window.setInterval(() => setPops((ps) => ps.filter((p) => p.until > performance.now() - 400)), 300);
    return () => {
      alive = false;
      window.clearTimeout(timer);
      window.clearInterval(sweep);
    };
  }, [step]);
  const tap = (p: Pop) => {
    if (p.hit || step !== 'worms') return;
    const now = performance.now();
    // A fed worm dives straight back into its hole with its bite; plastic stays up a moment longer (nobody wants it).
    const worm = p.what === 'worm';
    setPops((ps) => ps.map((o) => (o.id === p.id ? { ...o, hit: true, until: worm ? now : Math.min(o.until, now + 650) } : o)));
    if (p.what !== 'worm') {
      play('bad');
      talk(c.trash, true);
      return;
    }
    play('pop');
    const n = fed + 1;
    setFed(n);
    // Fed a worm right after the plastic: the warning goes, the task comes back.
    if (sayBad) talk(c.worms);
    if (n >= BITES) {
      play('win');
      setStep('done');
      talk([...c.done, c.wormFacts[wormFact % Math.max(1, c.wormFacts.length)] ?? ''].join(' ').trim());
      setPops([]);
    }
  };

  // How far the heap is: raw scraps on top at first, darker and finer as the worms eat.
  const ripe = step === 'done' ? 1 : fed / BITES;
  const now = performance.now();

  return (
    <div className="cp">
      <header className="cp__head">
        <h2>{c.title}</h2>
        <span className="ic__btns">
          {step !== 'done' && <HintButton onClick={hint} label={t.common.hint} />}
          <button className="icon-btn" onClick={() => onDone(step === 'done')} aria-label={c.back}>
            ✕
          </button>
        </span>
      </header>

      <p className={sayBad ? 'cp__say is-bad' : 'cp__say'} key={say}>
        {say}
      </p>

      <div className="cp__top">
        {step === 'sort' && item && (
          <div className="cp__dock">
            <button
              key={item}
              className={drag?.moved ? 'cp__item is-lifted' : 'cp__item'}
              onPointerDown={grab}
              onClick={() => !dragged.current && talk(c.feed)}
              style={{ touchAction: 'none' }}
            >
              <Art id={item} />
            </button>
            <span className="cp__left">
              {at + 1} / {queue.length}
            </span>
          </div>
        )}
        {step === 'sort' && (
          <div
            ref={crateRef}
            className={['cp__crate', drag?.over === 'crate' && 'is-over', bounce === 'crate' && 'is-shake'].filter(Boolean).join(' ')}
            onClick={() => item && !dragged.current && drop('crate')}
            style={{ cursor: 'pointer' }}
          >
            <Art id="kist" />
            <div className="cp__crate-in">
              {inCrate.map((a, i) => (
                <Art key={i} id={a} />
              ))}
            </div>
            <span className="cp__crate-label">✕ {c.crate}</span>
          </div>
        )}
        {step !== 'sort' && (
          <div className="cp__meter">
            <div className="cp__bar">
              <i style={{ width: `${Math.min(100, (fed / BITES) * 100)}%` }} />
            </div>
            <span>{fmt(c.count, { n: Math.min(fed, BITES), of: BITES })}</span>
          </div>
        )}
      </div>

      <div
        ref={heapRef}
        className={['cp__heap', drag?.over === 'heap' && 'is-over', bounce === 'heap' && 'is-shake', step === 'done' && 'is-done'].filter(Boolean).join(' ')}
        // Tapping the heap (or the crate) puts the thing there too, for who cannot drag.
        onClick={() => step === 'sort' && item && !dragged.current && drop('heap')}
      >
        <img className="cp__soil" src={`${import.meta.env.BASE_URL}art/hoop-binnen.webp`} alt="" draggable={false} style={{ filter: `brightness(${1 - ripe * 0.35}) saturate(${1 - ripe * 0.3})` }} />
        {/* What you put in lies on top, and sinks in while the worms eat. */}
        <div className="cp__scraps" style={{ opacity: 1 - ripe, transform: `translateY(${ripe * 30}%)` }}>
          {inHeap.map((a, i) => (
            <Art key={i} id={a} className={`cp__scrap cp__scrap--${i % 6}`} />
          ))}
        </div>
        {step !== 'sort' &&
          HOLES.map(([x, y], i) => {
            // At the end every worm comes up to say thanks.
            const p = step === 'done' ? { hole: i, what: 'worm', until: Infinity, hit: false, id: -1 - i } : pops.find((o) => o.hole === i);
            const up = !!p && p.until > now;
            return (
              <div className="cp__hole" key={i} style={{ left: `${x * 100}%`, top: `${y * 100}%` }}>
                <div className="cp__pit" />
                <div className="cp__win">
                  {p && (
                    <button
                      key={p.id}
                      className={['cp__pop', up && 'is-up', p.hit && 'is-hit', p.what !== 'worm' && 'is-trash'].filter(Boolean).join(' ')}
                      onPointerDown={() => tap(p)}
                      aria-label={p.what}
                    >
                      <Art id={p.what} />
                    </button>
                  )}
                </div>
                <div className="cp__lip" />
                {p?.hit && p.what === 'worm' && <span className="cp__yum">+1</span>}
              </div>
            );
          })}
      </div>

      {step === 'done' && (
        <button className="btn btn--big btn--green btn--pulse cp__back" onClick={() => onDone(true)}>
          {c.back}
        </button>
      )}
      {debug && step === 'sort' && item && (
        <button className="btn btn--ghost cp__debug" onClick={() => drop(ROTS.includes(item) ? 'heap' : 'crate')}>
          Debug: {ROTS.includes(item) ? 'heap' : 'crate'}
        </button>
      )}
      {debug && step === 'worms' && (
        <button className="btn btn--ghost cp__debug" onClick={() => setFed(BITES - 1)}>
          Debug: almost
        </button>
      )}

      {!drag && ghost}
      {drag && drag.moved && item && (
        <div className="cp__ghost" style={{ left: drag.x, top: drag.y }}>
          <Art id={item} />
        </div>
      )}
    </div>
  );
}
