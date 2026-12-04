import { useMemo, useRef, useState } from 'react';
import { keepsHalfway } from '../state/halfway';
import { Art } from '../components/Art';
import { useT } from '../i18n';
import { isles as NL } from '../i18n/nl-isles';
import { play } from '../lib/sound';
import type { AgainSpec } from './ice';
import { over, useDrag } from './sciDrag';
import { mid } from './GhostHand';
import { HintButton, carryWord, move, spot, useDemo } from './useDemo';

// Noor's logbook, for the report at the end of IJseiland: fill in the blanks.
//
// One line for each thing the child found out on the island, each with a little picture of where it was:
// the melt stakes, the ice core, the blanket test, shore power, the ice on land, and the lake ice. A word is
// missing from every line. Drag a word from the scraps of paper below into its gap (or tap a word, then the
// gap). Only the right word sticks; three more words fit nowhere.

type Props = { spec: AgainSpec; onDone: (ok: boolean) => void; debug?: boolean };

/** A picture for each line, in the order of the texts. */
const PICS = ['smeltpaal', 'ijskern', 'ijsblok', 'walstroom', 'ijsgrot', 'schaatsbeker'];
/** The gap in a line of text. */
const GAP = '___';
/** After this many wrong words in all, the words that fit nowhere are taken away. */
const FEWER_AFTER = 3;
/** A gap that got this many wrong words has its own word pointed out. */
const HINT_AFTER = 2;

/** The lines filled in so far, kept when the screen is closed halfway (emptied once the page is full). */
let kept: boolean[] = [];
keepsHalfway(() => {
  kept = [];
});

export function Logbook({ spec, onDone, debug }: Props) {
  const t = useT();
  const b = (t.isles.ijs.ice ?? NL.ijs.ice!).logbook;
  const n = b.lines.length;
  const [filled, setFilled] = useState<boolean[]>(() => (!spec.again && kept.length === n ? [...kept] : Array(n).fill(spec.again)));
  const [say, setSay] = useState(spec.again ? b.done.join(' ') : b.intro);
  const [bad, setBad] = useState(false);
  const [shake, setShake] = useState<number | null>(null);
  /** The whole line takes a word, not just its gap: an easier target for small hands. */
  const rows = useRef<(HTMLElement | null)[]>([]);
  /** Wrong words so far, in all and per gap; the gap whose word blinks; whether the extra words are gone. */
  const misses = useRef<{ all: number; gap: Record<number, number> }>({ all: 0, gap: {} });
  const [hint, setHint] = useState<number | null>(null);
  const [fewer, setFewer] = useState(false);
  const all = filled.every(Boolean);
  /** Every word on its scrap of paper, shuffled once: index < n is the word for line index. */
  const scraps = useMemo(() => {
    const a = [...b.words, ...b.extra].map((w, i) => ({ w, i }));
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }, [b.words, b.extra]);

  // The hand shows how: a word from the scraps into its line (the gap that is asked about, else the first open one).
  const demoFor = (k: number) => (k < 0 ? null : move(spot(`[data-word="${k}"]`), mid(rows.current[k]?.querySelector('.lb__gap')), carryWord(b.words[k])));
  const { show, ghost } = useDemo(all ? null : 'fill', () => demoFor(hint ?? filled.findIndex((v) => !v)));
  const hintNow = () => {
    const k = hint ?? filled.findIndex((v) => !v);
    if (k < 0) return;
    play('chime');
    setBad(false);
    setHint(k);
    setSay(b.hint);
    show(demoFor(k));
  };

  const put = (word: number, line: number) => {
    if (filled[line]) return;
    if (word !== line) {
      play('bad');
      setBad(true);
      setShake(line);
      window.setTimeout(() => setShake(null), 450);
      const m = misses.current;
      m.all += 1;
      m.gap[line] = (m.gap[line] ?? 0) + 1;
      if (m.gap[line] >= HINT_AFTER) {
        setHint(line);
        setSay(b.hint);
        show(demoFor(line));
      } else if (m.all >= FEWER_AFTER && !fewer) {
        setFewer(true);
        setSay(b.fewer);
      } else setSay(b.wrong);
      return;
    }
    const next = filled.map((v, i) => v || i === line);
    setFilled(next);
    setBad(false);
    if (hint === line) setHint(null);
    // The word is written into the gap, then the answer.
    play('write');
    if (next.every(Boolean)) {
      kept = [];
      play('win', { at: 0.2 });
      setSay(b.done.join(' '));
    } else {
      kept = next;
      play('good', { at: 0.2 });
      setSay(b.right);
    }
  };
  const { drag, grab, chosen, setChosen } = useDrag<number>((word, x, y) => {
    const k = rows.current.findIndex((el, i) => !filled[i] && over(el, x, y, 2));
    if (k >= 0) put(word, k);
  });

  return (
    <div className="sci sci--camp">
      <header className="cp__head">
        <h2>{b.title}</h2>
        <span className="ic__btns">
          {!all && <HintButton onClick={hintNow} label={t.common.hint} />}
          <button className="icon-btn" onClick={() => onDone(all)} aria-label={b.back}>
            ✕
          </button>
        </span>
      </header>
      <p className={bad ? 'cp__say is-bad' : 'cp__say'} key={say}>
        {say}
      </p>

      <div className="lb__book">
        <div className="lb__rings" aria-hidden>
          {Array.from({ length: 9 }, (_, k) => (
            <i key={k} />
          ))}
        </div>
        <ol className="lb__page">
          {b.lines.map((line, k) => {
            const [before, after = ''] = line.split(GAP);
            return (
              <li
                key={k}
                ref={(el) => {
                  rows.current[k] = el;
                }}
                className={filled[k] ? 'lb__line is-done' : 'lb__line'}
                onClick={() => {
                  if (chosen === null || filled[k]) return;
                  setChosen(null);
                  put(chosen, k);
                }}
              >
                <span className="lb__pic">
                  <Art id={PICS[k]} />
                </span>
                <span className="lb__text">
                  {before}
                  <b className={['lb__gap', filled[k] && 'is-filled', shake === k && 'is-shake', !filled[k] && chosen !== null && 'is-open'].filter(Boolean).join(' ')}>
                    {filled[k] ? b.words[k] : ' '}
                  </b>
                  {after}
                </span>
              </li>
            );
          })}
        </ol>
      </div>

      {!all && (
        <div className="lb__words">
          {scraps.map(({ w, i }) =>
            (i < n && filled[i]) || (i >= n && fewer) ? null : (
              <button
                key={i}
                className={['lb__word', drag?.item === i && drag.moved && 'is-lifted', chosen === i && 'is-chosen', hint === i && 'is-hint'].filter(Boolean).join(' ')}
                onPointerDown={grab(i)}
                style={{ touchAction: 'none' }}
                data-word={i}
              >
                {w}
              </button>
            ),
          )}
        </div>
      )}
      {all && (
        <button className="btn btn--big btn--green btn--pulse sci__go" onClick={() => onDone(true)}>
          {b.back}
        </button>
      )}
      {debug && !all && (
        <button
          className="btn btn--ghost cp__debug"
          onClick={() => {
            kept = [];
            setFilled(Array(n).fill(true));
          }}
        >
          Debug: fill in
        </button>
      )}
      {!drag && ghost}
      {drag && drag.moved && (
        <div className="lb__word sci__ghost" style={{ left: drag.x, top: drag.y }}>
          {scraps.find((s) => s.i === drag.item)?.w}
        </div>
      )}
    </div>
  );
}
