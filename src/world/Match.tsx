import './css/mt.css';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { keepsHalfway } from '../state/halfway';
import { Art } from '../components/Art';
import { useT } from '../i18n';
import { isles as NL } from '../i18n/nl-isles';
import { play } from '../lib/sound';
import type { AgainSpec } from './ice';
import { over } from './sciDrag';
import { mid } from './GhostHand';
import { HintButton, move, useDemo } from './useDemo';

// Cause and effect at IJseiland's shore-power post: draw a line from each cause on the left to what it
// leads to on the right. Drag from a cause's dot to an effect, or tap a cause and then an effect.
// The pairs come in order from the texts; the right-hand column is shuffled. An effect that was wrong for a
// cause turns grey while that cause is picked, and after two misses the right one blinks.

type Props = { spec: AgainSpec; onDone: (ok: boolean) => void; debug?: boolean };

/** A picture for each cause, in the order of the texts (the last one is drawn: a patch of dark sea). */
const ICONS = ['roet', 'vrachtschip', 'walstroom', 'sneeuwvlok', null];

type Line = { x1: number; y1: number; x2: number; y2: number };
/** A cause that missed this often gets its effect pointed out. */
const HINT_AFTER = 2;

/** The causes linked so far, kept when the screen is closed halfway (emptied once all are linked). */
let kept: boolean[] = [];
keepsHalfway(() => {
  kept = [];
});

export function Match({ onDone, debug }: Props) {
  const t = useT();
  const m = (t.isles.ijs.ice ?? NL.ijs.ice!).match;
  const n = m.causes.length;
  const order = useMemo(() => {
    const a = Array.from({ length: n }, (_, i) => i);
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    // Never the same order as on the left.
    if (a.every((v, i) => v === i)) a.push(a.shift()!);
    return a;
  }, [n]);
  /** Which causes are linked to their effect already. */
  const [linked, setLinked] = useState<boolean[]>(() => (kept.length === n ? [...kept] : Array(n).fill(false)));
  /** For each cause, the effects that were tried and did not fit. */
  const [tried, setTried] = useState<Record<number, number[]>>({});
  /** An effect was tapped before a cause: the causes blink for a moment. */
  const [nudge, setNudge] = useState(false);
  const [say, setSay] = useState(m.intro);
  const [bad, setBad] = useState(false);
  const [shake, setShake] = useState<number | null>(null);
  const [from, setFrom] = useState<number | null>(null);
  const [pen, setPen] = useState<{ x: number; y: number } | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const left = useRef<(HTMLElement | null)[]>([]);
  const right = useRef<(HTMLElement | null)[]>([]);
  const [, setTick] = useState(0);
  const done = linked.every(Boolean);

  // The lines are drawn between the cards: measure again when the screen changes size.
  useLayoutEffect(() => setTick((k) => k + 1), []);
  useEffect(() => {
    const re = () => setTick((k) => k + 1);
    window.addEventListener('resize', re);
    return () => window.removeEventListener('resize', re);
  }, []);
  const base = box.current?.getBoundingClientRect();
  const dot = (el: HTMLElement | null | undefined, side: 'l' | 'r') => {
    const r = el?.getBoundingClientRect();
    if (!r || !base) return { x: 0, y: 0 };
    return { x: (side === 'l' ? r.right : r.left) - base.left, y: r.top + r.height / 2 - base.top };
  };

  /** The cause whose effect blinks (asked for with the ? button). */
  const [helped, setHelped] = useState<number | null>(null);
  // The hand shows how: from a cause's dot along to its effect (the line it draws).
  const demoFor = (i: number | undefined) =>
    i === undefined || i < 0 ? null : move(mid(left.current[i]?.querySelector('.mt__dot')), mid(right.current[order.indexOf(i)]));
  const { show, ghost } = useDemo(done ? null : 'link', () => demoFor(from ?? linked.findIndex((v) => !v)));
  const hint = () => {
    const i = from !== null && !linked[from] ? from : linked.findIndex((v) => !v);
    if (i < 0) return;
    play('chime');
    setBad(false);
    setFrom(i);
    setHelped(i);
    setSay(m.hint);
    show(demoFor(i));
  };

  const link = (cause: number, effect: number) => {
    setPen(null);
    if (linked[cause]) return setFrom(null);
    if (cause !== effect) {
      // The cause stays picked, so another effect is one tap away; what did not fit turns grey.
      const wrong = tried[cause] ?? [];
      const now = wrong.includes(effect) ? wrong : [...wrong, effect];
      setTried({ ...tried, [cause]: now });
      setFrom(cause);
      play('bad');
      setBad(true);
      setShake(effect);
      setSay(now.length >= HINT_AFTER ? m.hint : m.wrong);
      if (now.length >= HINT_AFTER) show(demoFor(cause));
      window.setTimeout(() => setShake(null), 450);
      return;
    }
    setFrom(null);
    setHelped(null);
    const next = linked.map((v, i) => v || i === cause);
    setLinked(next);
    setBad(false);
    // The line clicks into its effect like a plug, then the answer.
    play('plug');
    if (next.every(Boolean)) {
      kept = [];
      play('win', { at: 0.15 });
      setSay(m.done.join(' '));
    } else {
      kept = next;
      play('good', { at: 0.15 });
      setSay(m.right);
    }
  };
  /** An effect tapped with no cause picked: say where to start, and let the causes blink. */
  const first = () => {
    play('tap');
    setBad(false);
    setSay(m.first);
    setNudge(true);
    window.setTimeout(() => setNudge(false), 1800);
  };

  // Drawing a line: the pen follows the finger from the cause's dot. The listeners go on at the press itself.
  const linkRef = useRef(link);
  linkRef.current = link;
  const start = (i: number) => (e: ReactPointerEvent) => {
    if (linked[i]) return;
    e.preventDefault();
    setFrom(i);
    play('click');
    const at = (ev: { clientX: number; clientY: number }) => {
      const b = box.current!.getBoundingClientRect();
      setPen({ x: ev.clientX - b.left, y: ev.clientY - b.top });
    };
    at(e);
    const stop = () => {
      window.removeEventListener('pointermove', at);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', cancel);
    };
    const up = (ev: PointerEvent) => {
      stop();
      const k = right.current.findIndex((el) => over(el, ev.clientX, ev.clientY, 8));
      // Let go on an effect: that is the line. Let go anywhere else: the cause stays picked, tap an effect.
      if (k >= 0) linkRef.current(i, order[k]);
      else setPen(null);
    };
    /** The touch was taken away (a system gesture): no line, the cause stays picked. */
    const cancel = () => {
      stop();
      setPen(null);
    };
    window.addEventListener('pointermove', at);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', cancel);
  };

  const lines: (Line & { k: number })[] = [];
  linked.forEach((v, i) => {
    if (!v) return;
    const a = dot(left.current[i], 'l');
    const b = dot(right.current[order.indexOf(i)], 'r');
    lines.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, k: i });
  });
  const live = from !== null && pen ? dot(left.current[from], 'l') : null;

  return (
    <div className="sci sci--harbour">
      <header className="cp__head">
        <h2>{m.title}</h2>
        <span className="ic__btns">
          {!done && <HintButton onClick={hint} label={t.common.hint} />}
          <button className="icon-btn" onClick={() => onDone(done)} aria-label={m.back}>
            ✕
          </button>
        </span>
      </header>
      <p className={bad ? 'cp__say is-bad' : 'cp__say'} key={say}>
        {say}
      </p>

      <div className="mt__box" ref={box}>
        <svg className="mt__lines">
          {lines.map((l) => (
            <line key={l.k} x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} className="is-good" />
          ))}
          {live && pen && <line x1={live.x} y1={live.y} x2={pen.x} y2={pen.y} />}
        </svg>
        <div className="mt__col">
          {m.causes.map((c, i) => (
            <button
              key={i}
              ref={(el) => {
                left.current[i] = el;
              }}
              className={['mt__card mt__card--cause', linked[i] && 'is-linked', from === i && 'is-from', nudge && !linked[i] && 'is-hint'].filter(Boolean).join(' ')}
              onPointerDown={start(i)}
              style={{ touchAction: 'none' }}
            >
              <span className="mt__pic">{ICONS[i] ? <Art id={ICONS[i]!} /> : <i className="mt__sea" />}</span>
              <span>{c}</span>
              <i className="mt__dot" />
            </button>
          ))}
        </div>
        <div className="mt__col">
          {order.map((e, k) => (
            <button
              key={e}
              ref={(el) => {
                right.current[k] = el;
              }}
              className={[
                'mt__card mt__card--effect',
                linked[e] && 'is-linked',
                shake === e && 'is-shake',
                from !== null && !linked[e] && 'is-open',
                from !== null && !linked[e] && (tried[from] ?? []).includes(e) && 'is-tried',
                from !== null && e === from && !linked[e] && ((tried[from] ?? []).length >= HINT_AFTER || helped === from) && 'is-hint',
              ]
                .filter(Boolean)
                .join(' ')}
              onClick={() => {
                if (linked[e]) return;
                if (from === null) return first();
                link(from, e);
              }}
            >
              <i className="mt__dot" />
              <span>{m.effects[e]}</span>
            </button>
          ))}
        </div>
      </div>

      {pen === null && ghost}
      {done && (
        <button className="btn btn--big btn--green btn--pulse sci__go" onClick={() => onDone(true)}>
          {m.back}
        </button>
      )}
      {debug && !done && (
        <button
          className="btn btn--ghost cp__debug"
          onClick={() => {
            kept = [];
            setLinked(Array(n).fill(true));
          }}
        >
          Debug: match all
        </button>
      )}
    </div>
  );
}
