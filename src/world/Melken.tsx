import './css/kz.css';
import './Melken.css';
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Art } from '../components/Art';
import { fmt, useT } from '../i18n';
import { isles as NL } from '../i18n/nl-isles';
import { play, voice } from '../lib/sound';

// Milking a cow on Boereneiland, by hand. The cow stands side on (koe-zij), and you:
//
//   bucket  drag the empty bucket under her udder
//   wash    rub the udder clean with a wet cloth (drag it back and forth over the udder)
//   pull    squeeze a teat and pull it down: a squirt of milk goes into the bucket. Left, right, in turn;
//           the same teat twice and she moos at you. Every squirt is a litre, ten fill the bucket.
//
// The teats are drawn here (over the little ones in the picture), so they can stretch when you pull.
// Everything you drag can also be tapped.

type Props = { onDone: (full: boolean) => void; fact: number; debug?: boolean };

/** Places in the cow picture (parts of its width and height): the two teats, the udder, the bucket. */
const TEATS: [number, number][] = [[0.68, 0.725], [0.77, 0.725]];
const UDDER = { x0: 0.59, x1: 0.82, y0: 0.56, y1: 0.75 };
const BUCKET = { x: 0.725, y: 0.865, w: 0.17 };
const LITRES = 10;
/** How far you rub with the cloth (in parts of the cow's width) before the udder is clean. */
const RUB = 2.2;
/** How far down (in pixels) a pull must go to give a squirt. */
const PULL = 26;

type Step = 'bucket' | 'wash' | 'pull' | 'full';
type Drag = { what: 'bucket' | 'cloth'; x: number; y: number; sx: number; sy: number; moved: boolean; over: boolean };

export function Melken({ onDone, fact, debug }: Props) {
  const t = useT();
  const farm = t.isles.boer.farm ?? NL.boer.farm!;
  const m = farm.milking;
  const facts = farm.lines.milk ?? [];
  const [step, setStep] = useState<Step>('bucket');
  const [say, setSay] = useState(m.bucket);
  const [sayBad, setSayBad] = useState(false);
  const [rubbed, setRubbed] = useState(0);
  const [litres, setLitres] = useState(0);
  const [last, setLast] = useState(-1);
  const litresRef = useRef(0);
  /** The teat being pulled, and how far down (pixels). */
  const [pull, setPull] = useState<{ i: number; y0: number; dy: number; done: boolean } | null>(null);
  const [squirts, setSquirts] = useState<{ id: number; i: number }[]>([]);
  const [moo, setMoo] = useState<{ id: number; text: string } | null>(null);
  const [bump, setBump] = useState(0);
  const nextId = useRef(0);
  const cowRef = useRef<HTMLDivElement>(null);

  const [drag, setDragState] = useState<Drag | null>(null);
  const dragRef = useRef<Drag | null>(null);
  const setDrag = (d: Drag | null) => {
    dragRef.current = d;
    setDragState(d);
  };
  const dragged = useRef(false);

  const talk = (text: string, bad = false) => {
    setSay(text);
    setSayBad(bad);
  };
  const mooNow = () => {
    setMoo({ id: nextId.current++, text: m.moo[Math.floor(Math.random() * m.moo.length)] });
    setBump((b) => b + 1);
    voice('koe', { vol: 0.8 });
  };
  useEffect(() => {
    if (!moo) return;
    const id = window.setTimeout(() => setMoo(null), 1300);
    return () => window.clearTimeout(id);
  }, [moo]);

  /** A point on the screen as a part of the cow picture. */
  const local = (x: number, y: number) => {
    const r = cowRef.current?.getBoundingClientRect();
    return r ? { u: (x - r.left) / r.width, v: (y - r.top) / r.height, w: r.width } : { u: -1, v: -1, w: 1 };
  };
  const overUdder = (x: number, y: number, pad = 0.05) => {
    const { u, v } = local(x, y);
    return u > UDDER.x0 - pad && u < UDDER.x1 + pad && v > UDDER.y0 - pad && v < UDDER.y1 + pad;
  };
  const overBucketSpot = (x: number, y: number) => {
    const { u, v } = local(x, y);
    return Math.abs(u - BUCKET.x) < 0.2 && v > 0.6 && v < 1.1;
  };

  // ---------- the bucket and the cloth ----------

  const placeBucket = () => {
    play('clank');
    play('good', { at: 0.15 });
    setStep('wash');
    talk(m.wash);
  };
  const rubbedRef = useRef(0);
  /** When the cloth was last heard: one soft swish at a time. */
  const swishAt = useRef(0);
  const rub = (amount: number) => {
    const r = rubbedRef.current;
    const n = r + amount;
    rubbedRef.current = n;
    setRubbed(n);
    if (r < RUB && amount > 0 && performance.now() - swishAt.current > 250) {
      swishAt.current = performance.now();
      play('sweep', { vol: 0.5, rate: 0.8 });
    }
    if (r < RUB && n >= RUB) {
      play('good');
      talk(m.washed);
      window.setTimeout(() => {
        setStep('pull');
        talk(m.pull);
      }, 1200);
    }
  };

  const grab = (what: Drag['what']) => (e: ReactPointerEvent) => {
    setDrag({ what, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false, over: false });
  };
  useEffect(() => {
    if (!drag) return;
    const move = (ev: PointerEvent) => {
      const d = dragRef.current;
      if (!d) return;
      const over = d.what === 'bucket' ? overBucketSpot(ev.clientX, ev.clientY) : overUdder(ev.clientX, ev.clientY);
      // Rubbing: every bit you move the cloth over the udder counts.
      if (d.what === 'cloth' && over && step === 'wash') {
        const { w } = local(0, 0);
        rub(Math.hypot(ev.clientX - d.x, ev.clientY - d.y) / w);
      }
      setDrag({ ...d, x: ev.clientX, y: ev.clientY, moved: d.moved || Math.hypot(ev.clientX - d.sx, ev.clientY - d.sy) > 8, over });
    };
    const up = (ev: PointerEvent) => {
      const d = dragRef.current;
      setDrag(null);
      if (!d || !(d.moved || Math.hypot(ev.clientX - d.sx, ev.clientY - d.sy) > 8)) return;
      dragged.current = true;
      window.setTimeout(() => (dragged.current = false), 50);
      if (d.what === 'bucket' && overBucketSpot(ev.clientX, ev.clientY)) placeBucket();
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
  }, [drag !== null, step]);

  // ---------- milking ----------

  const squirt = (i: number) => {
    if (step !== 'pull') return;
    if (i === last) {
      play('bad');
      talk(m.turns, true);
      mooNow();
      return;
    }
    setLast(i);
    // The fuller the bucket, the higher the jet sounds in it.
    play('squirt', { rate: 0.8 + (Math.min(LITRES, litresRef.current) / LITRES) * 0.6 });
    const id = nextId.current++;
    setSquirts((s) => [...s, { id, i }]);
    window.setTimeout(() => setSquirts((s) => s.filter((o) => o.id !== id)), 450);
    if (litresRef.current >= LITRES) return;
    const n = litresRef.current + 1;
    litresRef.current = n;
    window.setTimeout(() => setLitres(n), 250);
    // Something to learn halfway: a fact about milk.
    if (n === 1 || n === 6) talk(facts[(fact + (n === 6 ? 1 : 0)) % Math.max(1, facts.length)] ?? m.pull);
    // Done right after a warning: the warning goes, the task comes back.
    else if (sayBad) talk(m.pull);
    if (Math.random() < 0.15) mooNow();
    if (n >= LITRES) {
      window.setTimeout(() => {
        play('win');
        setStep('full');
        talk(m.full);
      }, 500);
    }
  };
  const pullRef = useRef<{ i: number; y0: number; dy: number; done: boolean } | null>(null);
  const squirtRef = useRef(squirt);
  squirtRef.current = squirt;
  const setPulling = (p: typeof pullRef.current) => {
    pullRef.current = p;
    setPull(p);
  };
  const teatDown = (i: number) => (e: ReactPointerEvent) => {
    if (step !== 'pull') return;
    e.preventDefault();
    setPulling({ i, y0: e.clientY, dy: 0, done: false });
  };
  useEffect(() => {
    if (!pull) return;
    const move = (ev: PointerEvent) => {
      const p = pullRef.current;
      if (!p) return;
      const dy = Math.max(0, Math.min(60, ev.clientY - p.y0));
      const now = !p.done && dy > PULL;
      setPulling({ ...p, dy, done: p.done || now });
      if (now) squirtRef.current(p.i);
    };
    const up = () => {
      const p = pullRef.current;
      setPulling(null);
      // A tap without pulling also milks (for those who cannot drag).
      if (p && !p.done && p.dy < 6) squirtRef.current(p.i);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
  }, [pull !== null]);

  const clean = Math.min(1, rubbed / RUB);
  const bucketPlaced = step !== 'bucket';

  return (
    <div className="mk-milk">
      <header className="kz__head">
        <h2>{m.title}</h2>
        <button className="icon-btn" onClick={() => onDone(step === 'full')} aria-label={m.back}>
          ✕
        </button>
      </header>

      <p className={sayBad ? 'kz__say is-bad' : 'kz__say'} key={`say:${say}`}>
        {say}
      </p>

      <div className="mk-milk__stage">
        <div className="mk-milk__tray">
          {step === 'bucket' && (
            <button className={`kz__tool${drag?.moved && drag.what === 'bucket' ? ' is-lifted' : ''}`} onPointerDown={grab('bucket')} onClick={() => !dragged.current && placeBucket()} style={{ touchAction: 'none' }}>
              <Art id="melkemmer-leeg" />
            </button>
          )}
          {step === 'wash' && (
            <button className={`kz__tool${drag?.moved && drag.what === 'cloth' ? ' is-lifted' : ''}`} onPointerDown={grab('cloth')} onClick={() => !dragged.current && rub(RUB / 5)} style={{ touchAction: 'none' }}>
              <Art id="doek" />
            </button>
          )}
          {(step === 'pull' || step === 'full') && (
            <div className="mk-milk__meter">
              <div className="mk-milk__jug">
                <i style={{ height: `${(litres / LITRES) * 100}%` }} />
              </div>
              <b>{fmt(m.litres, { l: litres })}</b>
            </div>
          )}
        </div>

        <div ref={cowRef} className={`mk-milk__cow${drag?.over && drag.what === 'bucket' ? ' is-over' : ''}`}>
          <Art id="koe-zij" key={`cow${bump}`} className={bump ? 'mk-milk__bump' : ''} />
          {moo && (
            <span className="mk-milk__moo" key={`moo${moo.id}`}>
              {moo.text}
            </span>
          )}
          {/* Dirt on the udder from the start until it is washed; bubbles while you rub. */}
          {(step === 'bucket' || step === 'wash') && (
            <span className="mk-milk__dirt" style={{ left: `${UDDER.x0 * 100}%`, top: `${UDDER.y0 * 100}%`, width: `${(UDDER.x1 - UDDER.x0) * 100}%`, height: `${(UDDER.y1 - UDDER.y0) * 100}%`, opacity: 1 - clean }} />
          )}
          {step === 'wash' && drag?.over && drag.what === 'cloth' && <span className="mk-milk__bubbles" style={{ left: `${((UDDER.x0 + UDDER.x1) / 2) * 100}%`, top: `${UDDER.y0 * 100}%` }} />}
          {/* Where the bucket goes. */}
          {step === 'bucket' && <span className="mk-milk__spot" style={{ left: `${BUCKET.x * 100}%`, top: `${BUCKET.y * 100}%`, width: `${BUCKET.w * 100}%` }} />}
          {bucketPlaced && (
            <span className="mk-milk__bucket" style={{ left: `${BUCKET.x * 100}%`, top: `${BUCKET.y * 100}%`, width: `${BUCKET.w * 100}%` }}>
              <Art id="melkemmer-leeg" />
              <Art id="melkemmer" className="mk-milk__full" style={{ opacity: litres / LITRES }} />
            </span>
          )}
          {/* The teats: grab one and pull it down. */}
          {TEATS.map(([x, y], i) => {
            const dy = pull?.i === i ? pull.dy : 0;
            const ready = step === 'pull' && i !== last;
            return (
              <button
                key={i}
                className={`mk-milk__teat${ready ? ' is-ready' : ''}`}
                style={{ left: `${x * 100}%`, top: `${y * 100}%`, transform: `translate(-50%, -12%) scaleY(${1 + dy / 50})`, touchAction: 'none' }}
                onPointerDown={teatDown(i)}
                aria-label={`teat ${i + 1}`}
              >
                <svg viewBox="0 0 30 56">
                  <path d="M6 0 C 5 20, 4 40, 8 50 C 11 56, 19 56, 22 50 C 26 40, 25 20, 24 0 Z" fill="#f7b48f" stroke="#1f2b4d" strokeWidth="4" strokeLinejoin="round" />
                  <path d="M10 8 C 10 22, 10 34, 12 44" fill="none" stroke="#ffd9c2" strokeWidth="3" strokeLinecap="round" />
                </svg>
              </button>
            );
          })}
          {squirts.map((s) => (
            <span
              key={`squirt${s.id}`}
              className="mk-milk__squirt"
              style={{
                left: `${TEATS[s.i][0] * 100}%`,
                top: `${(TEATS[s.i][1] + 0.07) * 100}%`,
                height: `${(BUCKET.y - TEATS[s.i][1] - 0.1) * 100}%`,
                transform: `rotate(${(TEATS[s.i][0] - BUCKET.x) * 120}deg)`,
              }}
            />
          ))}
        </div>
      </div>

      {step === 'full' && (
        <button className="btn btn--big btn--green btn--pulse kz__back" onClick={() => onDone(true)}>
          {m.take}
        </button>
      )}
      {debug && step !== 'full' && (
        <button
          className="btn btn--ghost kz__debug"
          onClick={() => {
            setStep('pull');
            setLitres(LITRES - 1);
            litresRef.current = LITRES - 1;
            talk(m.pull);
          }}
        >
          Debug: almost
        </button>
      )}

      {drag && drag.moved && (
        <div className="kz__ghost" style={{ left: drag.x, top: drag.y }}>
          <Art id={drag.what === 'bucket' ? 'melkemmer-leeg' : 'doek'} />
        </div>
      )}
    </div>
  );
}
