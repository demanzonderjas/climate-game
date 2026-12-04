import './IceCave.css';
import { useMemo, useRef, useState } from 'react';
import { keepsHalfway } from '../state/halfway';
import { Art } from '../components/Art';
import { fmt, useT } from '../i18n';
import { isles as NL } from '../i18n/nl-isles';
import { play } from '../lib/sound';
import type { CaveSpec } from './ice';
import { useDrag } from './sciDrag';
import { HintButton, carryWord, move, spot, useDemo } from './useDemo';

// Inside IJseiland's ice cave: label the picture.
//
// The cave wall shows what a glacier is made of: the layers of snow of many years, old air in bubbles, deep
// blue ice, a boulder the ice carried along, drips from the icicles and a stream of meltwater on the floor.
// Drag each word onto its spot (or tap a word, then a spot). Each label tells what it is. A word that went
// wrong twice gets help: its spot blinks. How much drips and runs depends on how warm the island is.

type Props = { spec: CaveSpec; onDone: (all: boolean) => void; debug?: boolean };

/** The spots on the picture (grot-binnen), as parts of its width and height, and how far a drop may miss. */
const SPOTS: { key: string; x: number; y: number }[] = [
  { key: 'layers', x: 0.2, y: 0.46 },
  { key: 'bubbles', x: 0.4, y: 0.6 },
  { key: 'blue', x: 0.58, y: 0.38 },
  { key: 'stone', x: 0.83, y: 0.47 },
  { key: 'drips', x: 0.6, y: 0.16 },
  { key: 'stream', x: 0.5, y: 0.9 },
];
/** A drop counts within this part of the picture's width from a spot. */
const NEAR = 0.11;
/** Where water drips from the icicles (parts of the width and the height of its tip). */
const ICICLES: [number, number][] = [[0.21, 0.2], [0.3, 0.17], [0.45, 0.14], [0.56, 0.17], [0.62, 0.2], [0.68, 0.17], [0.83, 0.2], [0.87, 0.23]];
/** A word that missed this often gets its spot pointed out. */
const HINT_AFTER = 2;

/** The words that have their spot already, kept when the screen is closed halfway (emptied once all are placed). */
let kept: string[] = [];
keepsHalfway(() => {
  kept = [];
});

export function IceCave({ spec, onDone, debug }: Props) {
  const t = useT();
  const c = (t.isles.ijs.ice ?? NL.ijs.ice!).cave;
  const words = useMemo(() => {
    const a = SPOTS.map((s) => s.key);
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }, []);
  const [placed, setPlaced] = useState<string[]>(() => (spec.again ? SPOTS.map((s) => s.key) : kept.filter((k) => SPOTS.some((s) => s.key === k))));
  const closing = [c.done, spec.stream ? c.stream : ''].filter(Boolean).join(' ');
  const [say, setSay] = useState(spec.again ? c.done : c.intro);
  /** The closing words were shown: after the last label's own fact, on a tap on "next". */
  const [closed, setClosed] = useState(spec.again);
  const [bad, setBad] = useState(false);
  const [miss, setMiss] = useState<string | null>(null);
  /** How often each word went wrong, and the word whose spot blinks as a hint. */
  const misses = useRef<Record<string, number>>({});
  const [hint, setHint] = useState<string | null>(null);
  const pic = useRef<HTMLDivElement>(null);
  const all = placed.length >= SPOTS.length;

  /** The spot nearest to a point on the screen, if it is near enough. */
  const spotAt = (x: number, y: number): string | null => {
    const r = pic.current?.getBoundingClientRect();
    if (!r) return null;
    const px = (x - r.left) / r.width;
    const py = (y - r.top) / r.width;
    let best: string | null = null;
    let bd = NEAR;
    for (const s of SPOTS) {
      const d = Math.hypot(px - s.x, py - (s.y * r.height) / r.width);
      if (d < bd) {
        bd = d;
        best = s.key;
      }
    }
    return best;
  };

  // The hand shows how: a word from the tray onto its spot (the one that blinks, else the first in the tray).
  const demoFor = (w: string | undefined) => (w ? move(spot(`[data-word="${w}"]`), spot(`[data-spot="${w}"]`), carryWord(c.names[w])) : null);
  const { show, ghost } = useDemo(all ? null : 'label', () => demoFor(hint ?? words.find((w) => !placed.includes(w))));
  const hintNow = () => {
    const w = hint ?? words.find((k) => !placed.includes(k));
    if (!w) return;
    play('chime');
    setBad(false);
    setHint(w);
    setSay(fmt(c.hint, { word: c.names[w] }));
    show(demoFor(w));
  };

  const label = (word: string, spot: string) => {
    if (placed.includes(word)) return;
    if (word !== spot) {
      play('bad');
      setBad(true);
      setMiss(word);
      window.setTimeout(() => setMiss(null), 450);
      const n = (misses.current[word] ?? 0) + 1;
      misses.current[word] = n;
      if (n >= HINT_AFTER) {
        setHint(word);
        setSay(fmt(c.hint, { word: c.names[word] }));
        show(demoFor(word));
      } else setSay(c.wrong);
      return;
    }
    const next = [...placed, word];
    setPlaced(next);
    setBad(false);
    if (hint === word) setHint(null);
    // The last label tells its own fact first; the closing words come after a tap on "next".
    setSay(c.facts[word]);
    // A drop falls in the cave, then the answer.
    play('drip');
    if (next.length >= SPOTS.length) {
      kept = [];
      play('win', { at: 0.15 });
    } else {
      kept = next;
      play('good', { at: 0.15 });
    }
  };
  const { drag, grab, chosen, setChosen } = useDrag<string>((w, x, y) => {
    const s = spotAt(x, y);
    if (s) label(w, s);
  });

  /** The warmer, the more it drips and the faster the stream runs. */
  const drops = ICICLES.slice(0, 3 + Math.round(spec.melt * (ICICLES.length - 3)));
  return (
    <div className="sci sci--cave">
      <header className="cp__head">
        <h2>{c.title}</h2>
        <span className="ic__btns">
          {!all && <HintButton onClick={hintNow} label={t.common.hint} />}
          <button className="icon-btn" onClick={() => onDone(all)} aria-label={c.back}>
            ✕
          </button>
        </span>
      </header>
      <p className={bad ? 'cp__say is-bad' : 'cp__say'} key={say}>
        {say}
      </p>

      <div className="cv__pic" ref={pic} style={{ ['--run' as string]: `${2.4 - spec.melt * 1.4}s` }}>
        <Art id="grot-binnen" />
        <i className="cv__stream" />
        {drops.map(([x, y], k) => (
          <i key={k} className="cv__drop" style={{ left: `${x * 100}%`, top: `${y * 100}%`, animationDelay: `${(k * 0.37) % 1.3}s`, animationDuration: `${1.8 - spec.melt * 0.7}s` }} />
        ))}
        {SPOTS.map((s) => {
          const on = placed.includes(s.key);
          return (
            <button
              key={s.key}
              className={['cv__spot', on && 'is-on', !on && chosen && 'is-open', !on && hint === s.key && 'is-hint', s.x > 0.7 && 'is-end', s.x < 0.3 && 'is-start'].filter(Boolean).join(' ')}
              style={{ left: `${s.x * 100}%`, top: `${s.y * 100}%` }}
              data-spot={s.key}
              onClick={() => {
                if (on) return setSay(c.facts[s.key]);
                if (chosen) {
                  label(chosen, s.key);
                  setChosen(null);
                }
              }}
            >
              {on && <span className="cv__tag">{c.names[s.key]}</span>}
            </button>
          );
        })}
      </div>

      {!all && (
        <div className="cv__tray">
          {words.map((w) =>
            placed.includes(w) ? null : (
              <button
                key={w}
                className={['cv__word', drag?.item === w && drag.moved && 'is-lifted', chosen === w && 'is-chosen', miss === w && 'is-shake'].filter(Boolean).join(' ')}
                onPointerDown={grab(w)}
                style={{ touchAction: 'none' }}
                data-word={w}
              >
                {c.names[w]}
              </button>
            ),
          )}
        </div>
      )}
      {!all && (
        <div className="cp__meter">
          <div className="cp__bar">
            <i style={{ width: `${(placed.length / SPOTS.length) * 100}%` }} />
          </div>
          <span>{fmt(c.count, { n: placed.length, of: SPOTS.length })}</span>
        </div>
      )}
      {all && !closed && (
        <button
          className="btn btn--big btn--green btn--pulse sci__go"
          onClick={() => {
            play('tap');
            setClosed(true);
            setSay(closing);
          }}
        >
          {c.next}
        </button>
      )}
      {all && closed && (
        <button className="btn btn--big btn--green btn--pulse sci__go" onClick={() => onDone(true)}>
          {c.back}
        </button>
      )}
      {debug && !all && (
        <button
          className="btn btn--ghost cp__debug"
          onClick={() => {
            kept = [];
            setHint(null);
            setPlaced(SPOTS.map((s) => s.key));
          }}
        >
          Debug: label all
        </button>
      )}
      {!drag && ghost}
      {drag && drag.moved && (
        <div className="cv__word sci__ghost" style={{ left: drag.x, top: drag.y }}>
          {c.names[drag.item]}
        </div>
      )}
    </div>
  );
}
