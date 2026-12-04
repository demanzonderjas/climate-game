import './css/hs.css';
import './HouseGames.css';
import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Art } from '../components/Art';
import { IconBack, IconCheck } from '../components/Icons';
import { fmt, useT } from '../i18n';
import { play } from '../lib/sound';
import { patience, young } from '../state/age';
import { useWindowSize } from '../lib/useWindowSize';
import { shuffle } from '../lib/util';
import { about, draw, useRemember, type Game, type H, type Note } from './houseKit';
import { HintButton, carryPic, carryWord, move, spot, useDemo } from './useDemo';

// More games for inside the buildings (House.tsx picks one per building, see rooms.ts):
//   Kriskras        drag climate words into a crossword
//   Woordmix        put the jumbled letters of a word in order
//   Smeltend ijsje  guess a word letter by letter before the ice cube melts
//   Wat hoort waar? sort cards into two groups
//   Op volgorde     put the steps of something (sunlight to lamp, seed to apple pie) in order
// Every word, card and set comes from a pool (nl-houses.ts), and what the child saw before comes
// back only when everything else has had its turn. Each right answer comes with a short fact.

type Word = H['themes'][number]['words'][number];

/**
 * Words for the word games: from the themes that suit the building, not longer than `max` letters.
 * With `byPicture` the picture is the only clue, so only words whose picture says it all.
 */
function wordPool(h: H, topics: Game['topics'], max: number, byPicture = false): Word[] {
  const themes = about(h.themes, topics, 1);
  const seen = new Set<string>();
  return themes
    .flatMap((th) => th.words)
    .filter((w) => w.word.length >= 3 && w.word.length <= max && !(byPicture && w.pic === false) && !seen.has(w.word) && seen.add(w.word));
}

// ---------- Kriskras ----------

type Slot = { word: Word; r: number; c: number; down: boolean };
const cellsOf = (s: Slot) => [...s.word.word].map((_, k) => [s.r + (s.down ? k : 0), s.c + (s.down ? 0 : k)] as const);
const at = (r: number, c: number) => `${r},${c}`;

/**
 * Lays the words out as a crossword: every word crosses another one, and words only touch where
 * they cross. Words that do not fit anywhere are left out. Returns the slots, shifted so the top left is 0,0.
 */
function makeCross(words: Word[]): Slot[] {
  let best: Slot[] = [];
  for (let attempt = 0; attempt < 60 && best.length < words.length; attempt++) {
    const order = attempt === 0 ? [...words].sort((a, b) => b.word.length - a.word.length) : shuffle(words);
    const grid = new Map<string, { letter: string; across: boolean; down: boolean }>();
    const slots: Slot[] = [];
    const put = (s: Slot) => {
      cellsOf(s).forEach(([r, c], k) => {
        const old = grid.get(at(r, c));
        grid.set(at(r, c), { letter: s.word.word[k], across: (old?.across ?? false) || !s.down, down: (old?.down ?? false) || s.down });
      });
      slots.push(s);
    };
    const fits = (s: Slot): number => {
      let crossings = 0;
      const cells = cellsOf(s);
      const [br, bc] = s.down ? [s.r - 1, s.c] : [s.r, s.c - 1];
      const [ar, ac] = s.down ? [s.r + cells.length, s.c] : [s.r, s.c + cells.length];
      if (grid.has(at(br, bc)) || grid.has(at(ar, ac))) return -1; // nothing right before or after the word
      for (let k = 0; k < cells.length; k++) {
        const [r, c] = cells[k];
        const old = grid.get(at(r, c));
        if (old) {
          if (old.letter !== s.word.word[k] || (s.down ? old.down : old.across)) return -1;
          crossings++;
          continue;
        }
        // An empty square of the new word must not touch other words on its sides.
        const sides = s.down ? [at(r, c - 1), at(r, c + 1)] : [at(r - 1, c), at(r + 1, c)];
        if (sides.some((key) => grid.has(key))) return -1;
      }
      return crossings;
    };
    put({ word: order[0], r: 0, c: 0, down: false });
    for (const word of order.slice(1)) {
      const options: { s: Slot; n: number }[] = [];
      for (const other of slots) {
        for (let i = 0; i < word.word.length; i++) {
          for (let j = 0; j < other.word.word.length; j++) {
            if (word.word[i] !== other.word.word[j]) continue;
            const [r, c] = cellsOf(other)[j];
            const s: Slot = other.down ? { word, r, c: c - i, down: false } : { word, r: r - i, c, down: true };
            const n = fits(s);
            if (n > 0) options.push({ s, n });
          }
        }
      }
      if (!options.length) continue;
      const most = Math.max(...options.map((o) => o.n));
      const good = options.filter((o) => o.n === most);
      put(good[Math.floor(Math.random() * good.length)].s);
    }
    if (slots.length > best.length) best = slots;
  }
  const top = Math.min(...best.flatMap((s) => cellsOf(s).map(([r]) => r)));
  const left = Math.min(...best.flatMap((s) => cellsOf(s).map(([, c]) => c)));
  return best.map((s) => ({ ...s, r: s.r - top, c: s.c - left }));
}

/** How big the crossword is on a visit: a word more each of the first visits. */
const crossCount = (plays: number) => (plays === 0 ? 4 : plays < 3 ? 5 : 6);

export function Kriskras({ h, tell, finish, plays, topics }: Game) {
  const w = h.words;
  const { slots, notes } = useMemo(() => {
    const notes: Note[] = [];
    const pool = wordPool(h, topics, 8);
    const want = crossCount(plays);
    // Draw a few extra: not every word fits in.
    const chosen = draw(notes, 'kriskras', pool, want + 2, (x) => x.word);
    const slots = makeCross(chosen).slice(0, want);
    return { slots, notes };
  }, [h, topics, plays]);
  useRemember(notes);
  // The words in the list in a random order, so the first is not always the longest.
  const bank = useMemo(() => shuffle(slots.map((_, i) => i)), [slots]);
  /**
   * Which word lies in which place: place -> word (both by their number in `slots`). A word may lie in a
   * place where it does not belong: that is allowed, it shows red and can be taken back.
   */
  const [laid, setLaid] = useState<Map<number, number>>(() => new Map());
  const [picked, setPicked] = useState<number | null>(null);
  /** A word being dragged: where the pointer is, and the square it is over (or nearest to). */
  const [drag, setDrag] = useState<{ i: number; x: number; y: number; moved: boolean; key: string | null } | null>(null);
  const dragNow = useRef(drag);
  dragNow.current = drag;
  const misses = useRef(new Set<number>());
  /** Every word lies right: the green button to go on shows. */
  const [done, setDone] = useState(false);

  useEffect(() => {
    setLaid(new Map());
    setPicked(null);
    setDone(false);
    misses.current.clear();
  }, [slots]);

  const rows = Math.max(...slots.flatMap((s) => cellsOf(s).map(([r]) => r))) + 1;
  const cols = Math.max(...slots.flatMap((s) => cellsOf(s).map(([, c]) => c))) + 1;
  const { vw, vh } = useWindowSize();
  const wide = vw > vh * 1.1;
  const roomW = (wide ? Math.min(vw - 60 - 260, 680) : Math.min(vw - 50, 900)) - 24;
  const roomH = wide ? vh - 300 : vh - 520;
  const size = Math.floor(Math.max(26, Math.min(58, roomW / cols - 3, roomH / rows - 3)));

  const right = (k: number) => laid.get(k) === k;
  const placeOf = (i: number) => [...laid].find(([, word]) => word === i)?.[0];
  // What is in each square: which places go through it, and the letter of a word lying there.
  // Where a wrong word crosses a right one, the wrong letter shows (in red), so the mistake is easy to see.
  const cells = new Map<string, { letter: string; wrong: boolean; slots: number[] }>();
  slots.forEach((s, k) =>
    cellsOf(s).forEach(([r, c], n) => {
      const cell = cells.get(at(r, c)) ?? { letter: '', wrong: false, slots: [] };
      cell.slots.push(k);
      const word = laid.get(k);
      if (word !== undefined && !cell.wrong) {
        cell.letter = slots[word].word.word[n];
        cell.wrong = word !== k;
      }
      cells.set(at(r, c), cell);
    }),
  );
  const len = picked !== null ? slots[picked].word.word.length : 0;

  /** The place the word `i` would go into at the square `key`: not one that is already right; where two cross, one as long as the word. */
  const slotAt = (i: number, key: string): number | null => {
    const open = (cells.get(key)?.slots ?? []).filter((k) => !right(k));
    if (!open.length) return null;
    const long = slots[i].word.word.length;
    return open.find((k) => k === i) ?? open.find((k) => slots[k].word.word.length === long && !laid.has(k)) ?? open.find((k) => slots[k].word.word.length === long) ?? open[0];
  };
  /** Could the word `i` go into place `k`, as far as the child can see: as long, and no right letter in the way. */
  const couldFit = (i: number, k: number) => {
    const word = slots[i].word.word;
    return slots[k].word.word.length === word.length && cellsOf(slots[k]).every(([r, c], n) => {
      const cell = cells.get(at(r, c));
      return !cell?.letter || cell.wrong || cell.letter === word[n];
    });
  };

  /** The word `i` from the list goes into the square at `key` (or the place `k` straight away). */
  const tryPut = (i: number, key: string) => {
    const k = slotAt(i, key);
    if (k === null) return;
    if (slots[k].word.word.length !== slots[i].word.word.length) {
      // That really does not fit: the letters would not fit in the squares.
      play('bad');
      tell(w.noFit, 'wrong');
      return;
    }
    const next = new Map(laid);
    // The word leaves where it lay, and a word that lay here goes back to the list.
    const from = placeOf(i);
    if (from !== undefined) next.delete(from);
    next.set(k, i);
    setLaid(next);
    setPicked(null);
    if (k !== i) {
      // Allowed, but wrong: it shows red with a button to take it back. A fair guess is not a mistake.
      if (!couldFit(i, k)) misses.current.add(i);
      play('tok');
      play('bad', { at: 0.15 });
      tell(w.wrongPlace, 'wrong');
      return;
    }
    play('tok');
    play('good', { at: 0.15 });
    tell(fmt(w.fits, { word: slots[i].word.word, fact: slots[i].word.fact }), 'good');
    // All words lie right: the fact of the last one stays until the child presses the green button.
    if (slots.every((_, n) => next.get(n) === n)) setDone(true);
  };
  /** Takes a wrong word out of its place again. */
  const undo = (k: number) => {
    const next = new Map(laid);
    next.delete(k);
    setLaid(next);
    play('flip');
    tell(w.undone);
  };

  /** The square under the pointer; between squares or just beside the grid, the nearest one. */
  const cellKey = (x: number, y: number): string | null => {
    const hit = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-cell]');
    if (hit) return hit.dataset.cell ?? null;
    let best: { key: string; d: number } | null = null;
    for (const el of document.querySelectorAll<HTMLElement>('[data-cell]')) {
      const r = el.getBoundingClientRect();
      const d = Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2));
      if (d < r.width * 0.9 && (!best || d < best.d)) best = { key: el.dataset.cell!, d };
    }
    return best?.key ?? null;
  };
  const grab = (i: number, e: ReactPointerEvent) => {
    if (right(placeOf(i) ?? -1)) return;
    play('tap');
    setPicked(i);
    setDrag({ i, x: e.clientX, y: e.clientY, moved: false, key: null });
    if (picked !== i) tell(fmt(w.where, { word: slots[i].word.word }));
  };
  useEffect(() => {
    if (!drag) return;
    const move = (e: PointerEvent) => {
      const key = cellKey(e.clientX, e.clientY);
      setDrag((d) => d && { ...d, x: e.clientX, y: e.clientY, key, moved: d.moved || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 8 });
    };
    const up = (e: PointerEvent) => {
      const d = dragNow.current;
      setDrag(null);
      // Dropped on (or near) a square: put it there. A tap without moving just picks the word.
      // Measured from where it was grabbed: a quick flick may end before the last move was drawn.
      const moved = d && (d.moved || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 8);
      const key = moved ? cellKey(e.clientX, e.clientY) : null;
      if (d && key) tryPut(d.i, key);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
  });

  // While dragging over the grid: the word shows faintly where it would go (red if it is too long or too short).
  const over = drag?.moved && drag.key ? slotAt(drag.i, drag.key) : null;
  const preview = new Map<string, string>();
  if (drag && over !== null) {
    const word = slots[drag.i].word.word;
    cellsOf(slots[over]).forEach(([r, c], n) => preview.set(at(r, c), word[n] ?? ''));
  }
  const previewFits = drag && over !== null ? slots[over].word.word.length === slots[drag.i].word.word.length : false;

  const tapCell = (key: string) => {
    if (picked === null) {
      play('bad');
      tell(w.pick, 'wrong');
      return;
    }
    tryPut(picked, key);
  };

  // The hand shows how: the first word of the list into the middle of its own place in the puzzle.
  const t = useT();
  const kkDemo = () => {
    const i = bank.find((k) => !right(placeOf(k) ?? -1));
    if (i === undefined) return null;
    const cs = cellsOf(slots[i]);
    const [r, c] = cs[Math.floor((cs.length - 1) / 2)];
    return move(spot(`[data-demo="${i}"]`), spot(`[data-cell="${at(r, c)}"]`), carryWord(slots[i].word.word));
  };
  const { show, ghost } = useDemo(done ? null : 'kriskras', kkDemo);
  const hint = () => {
    play('chime');
    tell(h.games.kriskras.intro);
    show();
  };

  const step = size + 3; // a square and the gap after it
  return (
    <div className={wide ? 'hg__kk hg__kk--wide' : 'hg__kk'}>
      <div className="hg__cross" style={{ gridTemplateColumns: `repeat(${cols}, ${size}px)`, gridAutoRows: `${size}px`, fontSize: Math.round(size * 0.52) }}>
        {Array.from({ length: rows * cols }, (_, n) => {
          const key = at(Math.floor(n / cols), n % cols);
          const cell = cells.get(key);
          if (!cell) return <span key={key} />;
          const hint = picked !== null && cell.slots.some((k) => !right(k) && slots[k].word.word.length === len);
          const ghost = preview.get(key);
          return (
            <button
              key={key}
              data-cell={key}
              className={[
                'hg__sq',
                cell.letter && (cell.wrong ? 'hg__sq--wrong' : 'hg__sq--full'),
                hint && ghost === undefined && !cell.letter && 'hg__sq--hint',
                ghost !== undefined && (previewFits ? 'hg__sq--preview' : 'hg__sq--nofit'),
              ].filter(Boolean).join(' ')}
              onClick={() => tapCell(key)}
            >
              {ghost ?? cell.letter}
            </button>
          );
        })}
        {/* A wrong word gets a button to take it back, on the empty square just before it (above a column, left of a row). */}
        {[...laid].filter(([k, i]) => k !== i).map(([k]) => {
          const b = Math.max(30, size * 0.7);
          // At the edge of the grid there is no square before it: then the one just after it (also always empty).
          const { r: r0, c: c0, down } = slots[k];
          const n = slots[k].word.word.length;
          const before = down ? r0 > 0 : c0 > 0;
          const r = down ? (before ? r0 - 1 : Math.min(rows - 1, r0 + n)) : r0;
          const c = down ? c0 : before ? c0 - 1 : Math.min(cols - 1, c0 + n);
          return (
          <button
            key={`undo${k}`}
            className="hg__undo"
            style={{ left: 10 + c * step + (size - b) / 2, top: 10 + r * step + (size - b) / 2, width: b, height: b }}
            onClick={() => undo(k)}
            aria-label={w.undo}
          >
            <IconBack size={Math.max(18, size * 0.42)} />
          </button>
          );
        })}
      </div>
      <ul className="hg__bank">
        {!done && (
          <li>
            <HintButton onClick={hint} label={t.common.hint} />
          </li>
        )}
        {bank.map((i) => {
          const spot = placeOf(i);
          const ok = spot === i;
          return (
            <li key={i}>
              <button
                className={['hg__chip', picked === i && 'hg__chip--on', ok && 'hg__chip--done', spot !== undefined && !ok && 'hg__chip--laid'].filter(Boolean).join(' ')}
                onPointerDown={(e) => grab(i, e)}
                disabled={ok}
                data-demo={i}
              >
                <Art id={slots[i].word.art} />
                <span>{slots[i].word.word}</span>
                {ok && <IconCheck size={22} />}
              </button>
            </li>
          );
        })}
        {done && (
          <li className="hs__more">
            <button className="btn btn--big btn--green btn--pulse" onClick={() => finish(slots.filter((_, n) => !misses.current.has(n)).length, slots.length)}>
              {h.done}
            </button>
          </li>
        )}
      </ul>
      {!drag && ghost}
      {drag?.moved && over === null && (
        <div className="hg__ghost hg__ghost--word" style={{ left: drag.x, top: drag.y }}>
          {slots[drag.i].word.word}
        </div>
      )}
    </div>
  );
}

// ---------- Woordmix ----------

const MIX_LENGTH = 5;
const mixMax = (plays: number) => (plays === 0 ? 5 : plays < 3 ? 7 : 9);

/** The letters in another order than the word itself (and than the word backwards, for short ones). */
function jumble(word: string): string[] {
  for (let k = 0; k < 20; k++) {
    const out = shuffle([...word]);
    if (out.join('') !== word && out.join('') !== [...word].reverse().join('')) return out;
  }
  return shuffle([...word]);
}

export function Woordmix({ h, tell, finish, plays, topics }: Game) {
  const w = h.words;
  const { words, notes } = useMemo(() => {
    const notes: Note[] = [];
    const words = draw(notes, 'woordmix', wordPool(h, topics, mixMax(plays), true), MIX_LENGTH, (x) => x.word);
    return { words, notes };
  }, [h, topics, plays]);
  useRemember(notes);
  const [n, setN] = useState(0);
  const word = words[n].word;
  const tiles = useMemo(() => jumble(word), [word]);
  /** Per square of the answer: which tile is in it (or none). */
  const [put, setPut] = useState<(number | null)[]>(() => Array(word.length).fill(null));
  const [solved, setSolved] = useState(false);
  const [shake, setShake] = useState(0);
  /**
   * The picture gives the word away, so from eight on it stays hidden until the child asks for a tip;
   * six- and seven-year-olds, still learning to read, see it from the start.
   */
  const [pic, setPic] = useState(young);
  const clean = useRef(true);
  const score = useRef(0);

  useEffect(() => {
    setPut(Array(word.length).fill(null));
    setSolved(false);
    setShake(0);
    setPic(young());
    clean.current = true;
  }, [word]);

  const check = (next: (number | null)[]) => {
    if (next.some((t) => t === null)) return;
    if (next.map((t) => tiles[t!]).join('') === word) {
      setSolved(true);
      if (clean.current) score.current += 1;
      // A moment after the letter lands.
      play('good', { at: 0.15 });
      tell(`${h.right} ${words[n].fact}`, 'good');
    } else {
      // Trying again is fine; only a tip means the word was not all your own.
      play('bad', { at: 0.15 });
      setShake((k) => k + 1);
      // The letters that stand right stay (that is the hint); only the wrong ones go back to the pile.
      const keep = next.map((t, i) => (t !== null && tiles[t] === word[i] ? t : null));
      tell(keep.some((t) => t !== null) ? w.keep : h.notQuite, 'wrong');
      window.setTimeout(() => setPut(keep), 500);
    }
  };
  const tapTile = (t: number) => {
    if (solved || put.includes(t)) return;
    const k = put.indexOf(null);
    if (k < 0) return;
    play('tok');
    const next = [...put];
    next[k] = t;
    setPut(next);
    check(next);
  };
  const tapSquare = (k: number) => {
    if (solved || put[k] === null) return;
    play('flip');
    const next = [...put];
    next[k] = null;
    setPut(next);
  };
  /**
   * Dragging a letter: from the pile (`tile`) or out of a square (`from`). Dropped on a square it goes
   * there (the letter that was there goes back, or swaps places when it came from a square);
   * dropped anywhere else, a letter from a square goes back to the pile. A tap without moving stays a tap.
   */
  const [drag, setDrag] = useState<{ tile: number; from: number | null; x: number; y: number; moved: boolean } | null>(null);
  const dragNow = useRef(drag);
  dragNow.current = drag;
  /** Right after a drag the browser may still send a click: that one is not a tap. */
  const dragged = useRef(false);
  const grab = (tile: number, from: number | null, e: ReactPointerEvent) => {
    if (solved || tile < 0) return;
    play('tap', { vol: 0.6 });
    dragged.current = false;
    setDrag({ tile, from, x: e.clientX, y: e.clientY, moved: false });
  };
  const drop = (tile: number, from: number | null, to: number | null) => {
    const next = [...put];
    if (to === null) {
      if (from === null) return;
      next[from] = null;
      play('flip');
      setPut(next);
      return;
    }
    if (from === to) return;
    const there = next[to];
    if (from !== null) next[from] = there; // two squares swap
    next[to] = tile;
    play('tok');
    setPut(next);
    check(next);
  };
  useEffect(() => {
    if (!drag) return;
    const move = (e: PointerEvent) => setDrag((d) => d && { ...d, x: e.clientX, y: e.clientY, moved: d.moved || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 8 });
    const up = (e: PointerEvent) => {
      const d = dragNow.current;
      setDrag(null);
      // A quick flick may end before the last move was drawn: measure from the release too.
      if (!d || !(d.moved || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 8)) return;
      dragged.current = true;
      window.setTimeout(() => (dragged.current = false), 50);
      const el = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-square]');
      drop(d.tile, d.from, el ? Number(el.dataset.square) : null);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
  });

  /**
   * The first tip shows the picture (free: the word still counts as your own); after that a tip puts
   * the right letter in the first square that is empty or wrong.
   */
  const tip = () => {
    if (solved) return;
    if (!pic) {
      play('sparkle', { vol: 0.5 });
      setPic(true);
      return;
    }
    clean.current = false;
    const k = put.findIndex((t, i) => t === null || tiles[t] !== word[i]);
    if (k < 0) return;
    const next = [...put];
    next[k] = null;
    // A tile with the right letter that is not already in a right square.
    const right = new Set(next.map((t, i) => (t !== null && tiles[t] === word[i] ? t : -1)));
    const t = tiles.findIndex((l, i) => l === word[k] && !right.has(i));
    const old = next.indexOf(t);
    if (old >= 0) next[old] = null;
    next[k] = t;
    play('sparkle', { vol: 0.5 });
    setPut(next);
    check(next);
  };
  const next = () => {
    play('tap');
    if (n + 1 >= words.length) return finish(score.current, words.length);
    setN(n + 1);
    tell(h.games.woordmix.intro);
  };

  const { vw } = useWindowSize();
  const size = Math.floor(Math.max(40, Math.min(70, (Math.min(vw, 900) - 80) / word.length - 8)));

  // The hand shows how (for the first word): the first letter of the word into the first square.
  const t = useT();
  const mixDemo = () => {
    const k = put.findIndex((v, i) => v === null || tiles[v] !== word[i]);
    if (k < 0) return null;
    const tile = tiles.findIndex((l, i) => l === word[k] && !put.includes(i));
    return tile < 0 ? null : move(spot(`[data-tile="${tile}"]`), spot(`[data-square="${k}"]`), carryWord(tiles[tile]));
  };
  const { show, ghost } = useDemo(n === 0 && !solved ? 'woordmix' : null, mixDemo);
  const hint = () => {
    play('chime');
    tell(h.games.woordmix.intro);
    show();
  };

  return (
    <div className="hs__quiz">
      <p className="hs__count hs__count--hint">
        {fmt(w.letters, { n: n + 1, total: words.length })}
        {!solved && <HintButton onClick={hint} label={t.common.hint} />}
      </p>
      {pic || solved ? <Art id={words[n].art} className="hg__pic hg__pic--shown" /> : <div className="hg__pic hg__pic--hidden">?</div>}
      <div className={solved ? 'hg__slots hg__slots--right' : shake ? 'hg__slots hg__slots--miss' : 'hg__slots'} key={shake} style={{ fontSize: Math.round(size * 0.55) }}>
        {put.map((t, k) => (
          <button
            key={k}
            data-square={k}
            className={['hg__slot', t !== null && 'hg__slot--full', drag?.moved && drag.from === k && 'hg__slot--lifted', drag?.moved && 'hg__slot--target'].filter(Boolean).join(' ')}
            style={{ width: size, height: size }}
            onPointerDown={(e) => t !== null && grab(t, k, e)}
            onClick={() => !dragged.current && tapSquare(k)}
          >
            {t !== null && !(drag?.moved && drag.from === k) ? tiles[t] : ''}
          </button>
        ))}
      </div>
      <div className="hg__tiles" style={{ fontSize: Math.round(size * 0.55) }}>
        {tiles.map((l, t) => (
          <button
            key={t}
            className="hg__tile"
            style={{ width: size, height: size, opacity: drag?.moved && drag.from === null && drag.tile === t ? 0.35 : undefined }}
            onPointerDown={(e) => !put.includes(t) && grab(t, null, e)}
            onClick={() => !dragged.current && tapTile(t)}
            disabled={put.includes(t) || solved}
            data-tile={t}
          >
            {put.includes(t) ? '' : l}
          </button>
        ))}
      </div>
      {solved ? (
        <button className="btn btn--big btn--green btn--pulse" onClick={next}>
          {n + 1 >= words.length ? h.done : h.next}
        </button>
      ) : (
        <button className="btn btn--ghost" onClick={tip}>
          {w.tip}
        </button>
      )}
      {!drag && ghost}
      {drag?.moved && (
        <div className="hg__ghost hg__ghost--letter" style={{ left: drag.x, top: drag.y, width: size, height: size, fontSize: Math.round(size * 0.55) }}>
          {tiles[drag.tile]}
        </div>
      )}
    </div>
  );
}

// ---------- Smeltend ijsje ----------

const ICE_WORDS = 3;
/** How many wrong letters the ice cube can take. */
/** How many wrong letters melt the ice: the youngest get a few more. */
const melt = () => Math.round(6 * patience());
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export function Ijsje({ h, tell, finish, plays, topics }: Game) {
  const w = h.words;
  const { words, notes } = useMemo(() => {
    const notes: Note[] = [];
    const words = draw(notes, 'ijsje', wordPool(h, topics, plays === 0 ? 6 : 9, true), ICE_WORDS, (x) => x.word);
    return { words, notes };
  }, [h, topics, plays]);
  useRemember(notes);
  const [n, setN] = useState(0);
  const [tried, setTried] = useState<string[]>([]);
  const score = useRef(0);
  const { word, art, fact } = words[n];
  const wrong = tried.filter((l) => !word.includes(l)).length;
  const won = [...word].every((l) => tried.includes(l));
  const lost = wrong >= melt();
  const over = won || lost;

  const guess = (l: string) => {
    if (over || tried.includes(l)) return;
    const next = [...tried, l];
    setTried(next);
    const nowWrong = next.filter((x) => !word.includes(x)).length;
    if ([...word].every((x) => next.includes(x))) {
      score.current += 1;
      play('win');
      tell(fmt(w.saved, { fact }), 'good');
    } else if (nowWrong >= melt()) {
      // The last of the ice runs away.
      play('splash', { vol: 0.5 });
      play('bad', { at: 0.2 });
      tell(fmt(w.melted, { word, fact }), 'wrong');
    } else if (word.includes(l)) {
      play('good');
      tell(fmt(w.goodLetter, { letter: l }));
    } else {
      // The cube melts a little more.
      play('drip');
      play('bad', { at: 0.15 });
      tell(fmt(w.wrongLetter, { letter: l }), 'wrong');
    }
  };
  const next = () => {
    play('tap');
    if (n + 1 >= words.length) return finish(score.current, words.length);
    setN(n + 1);
    setTried([]);
    tell(h.games.ijsje.intro);
  };

  // Typing works too: a letter guesses it, Enter goes on to the next word. The keys stay here:
  // caught first (capture) and stopped, so W, A, S, D or B do not also move the player or ring the bell.
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      const l = e.key.toUpperCase();
      if (l.length === 1 && ALPHABET.includes(l)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        guess(l);
      } else if (e.key === 'Enter' && over) {
        e.preventDefault();
        e.stopImmediatePropagation();
        next();
      }
    };
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  });

  // The ice cube gets smaller with every wrong letter and the puddle under it grows.
  const left = 1 - Math.min(wrong, melt()) / (melt() + 1);
  const { vw } = useWindowSize();
  const key = Math.floor(Math.max(40, Math.min(58, (Math.min(vw, 900) - 60) / 9 - 6)));

  return (
    <div className="hs__quiz">
      <p className="hs__count">{fmt(w.letters, { n: n + 1, total: words.length })}</p>
      <div className="hg__ice">
        <div className="hg__cube" style={{ transform: `scale(${won ? 1 : lost ? 0.15 : left})`, opacity: lost ? 0.2 : 1 }}>
          <Art id="ijsblok" />
        </div>
        <div className="hg__puddle" style={{ transform: `scaleX(${0.3 + (1 - left) * 1.4})`, opacity: wrong ? 0.85 : 0 }} />
        {/* With only two wrong letters left the picture helps. */}
        {(wrong >= melt() - 2 || over) && <Art id={art} className="hg__hint" />}
      </div>
      <div className="hg__slots" style={{ fontSize: 28 }}>
        {[...word].map((l, k) => (
          <span key={k} className={tried.includes(l) || over ? 'hg__slot hg__slot--full' : 'hg__slot'} style={{ width: 46, height: 52 }}>
            {tried.includes(l) || over ? l : ''}
          </span>
        ))}
      </div>
      {over ? (
        <button className="btn btn--big btn--green btn--pulse" onClick={next}>
          {n + 1 >= words.length ? h.done : h.next}
        </button>
      ) : (
        <div className="hg__keys">
          {[...ALPHABET].map((l) => (
            <button
              key={l}
              className={tried.includes(l) ? (word.includes(l) ? 'hg__key hg__key--right' : 'hg__key hg__key--wrong') : 'hg__key'}
              style={{ width: key, height: key }}
              onClick={() => guess(l)}
              disabled={tried.includes(l)}
            >
              {l}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ---------- Wat hoort waar? ----------

const GROUP_CARDS = 8;
type Card = H['groups'][number]['cards'][number];
/** A card in a zone; `wrong` while it lies in the zone the child chose but does not belong. */
type Filed = { card: Card; wrong: boolean };

export function Groepen({ h, tell, finish, topics }: Game) {
  const s = h.sorts;
  const { set, cards, notes } = useMemo(() => {
    const notes: Note[] = [];
    const [set] = draw(notes, 'groepen', about(h.groups, topics, 1), 1, (x) => x.name);
    const cards = draw(notes, `groepen:${set.name}`, set.cards, Math.min(GROUP_CARDS, set.cards.length), (x) => x.text);
    return { set, cards, notes };
  }, [h, topics]);
  useRemember(notes);
  const [n, setN] = useState(0);
  const [chose, setChose] = useState<0 | 1 | null>(null);
  /**
   * The cards in each zone. A card shows in the zone it was put in at once; a wrong one (red edge)
   * hops over to the zone it belongs to a moment later.
   */
  const [filed, setFiled] = useState<[Filed[], Filed[]]>([[], []]);
  /** The card being dragged: where it was grabbed, how far it moved, and the zone it hangs over. */
  const [drag, setDrag] = useState<{ x0: number; y0: number; dx: number; dy: number; over: 0 | 1 | null } | null>(null);
  const dragNow = useRef(drag);
  dragNow.current = drag;
  const score = useRef(0);
  const hop = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(hop.current), []);
  const card = cards[n];

  const answer = (side: 0 | 1) => {
    if (chose !== null) return;
    setChose(side);
    const right = side === card.group;
    if (right) score.current += 1;
    play('page', { vol: 0.6 });
    play(right ? 'good' : 'bad', { at: 0.15 });
    tell(`${right ? h.right : h.notQuite} ${card.why}`, right ? 'good' : 'wrong');
    const put = (zone: 0 | 1, item: Filed) => setFiled((f) => (zone === 0 ? [[...f[0], item], f[1]] : [f[0], [...f[1], item]]));
    put(side, { card, wrong: !right });
    if (!right) {
      hop.current = window.setTimeout(() => {
        setFiled((f) => {
          const out: [Filed[], Filed[]] = [f[0].filter((x) => x.card !== card), f[1].filter((x) => x.card !== card)];
          out[card.group] = [...out[card.group], { card, wrong: false }];
          return out;
        });
        play('whoosh', { vol: 0.6 });
      }, 1100);
    }
  };
  const next = () => {
    play('tap');
    if (n + 1 >= cards.length) return finish(score.current, cards.length);
    setN(n + 1);
    setChose(null);
    tell(h.games.groepen.intro);
  };

  const sideAt = (x: number, y: number): 0 | 1 | null => {
    const el = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-side]');
    return el ? (Number(el.dataset.side) as 0 | 1) : null;
  };
  const grab = (e: ReactPointerEvent) => {
    if (chose !== null) return;
    setDrag({ x0: e.clientX, y0: e.clientY, dx: 0, dy: 0, over: null });
  };
  useEffect(() => {
    if (!drag) return;
    const move = (e: PointerEvent) => {
      const over = sideAt(e.clientX, e.clientY);
      setDrag((d) => d && { ...d, dx: e.clientX - d.x0, dy: e.clientY - d.y0, over });
    };
    const up = (e: PointerEvent) => {
      // Measured from where it was grabbed (a quick flick may end before the last move was drawn).
      const d = dragNow.current;
      setDrag(null);
      // Let go above a zone: that is the answer. Anywhere else the card glides back.
      const over = sideAt(e.clientX, e.clientY);
      if (over !== null && d && Math.hypot(e.clientX - d.x0, e.clientY - d.y0) > 8) answer(over);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
  });

  // The hand shows how (for the first card): the card dragged to its group.
  const t = useT();
  const { show, ghost } = useDemo(n === 0 && chose === null ? 'groepen' : null, () =>
    chose === null ? move(spot('.hg__card--grab'), spot(`[data-side="${card.group}"]`), carryPic(card.art)) : null,
  );
  const hint = () => {
    play('chime');
    tell(h.games.groepen.intro);
    show();
  };

  const side = (k: 0 | 1) => (
    <button
      data-side={k}
      className={['hg__side', drag?.over === k && 'hg__side--over', chose !== null && card.group === k && 'hg__side--right', chose === k && card.group !== k && 'hg__side--wrong'].filter(Boolean).join(' ')}
      onClick={() => answer(k)}
      disabled={chose !== null}
    >
      <Art id={set.sides[k].art} />
      <span>{set.sides[k].label}</span>
      <span className="hg__filed">
        {filed[k].map((f) => (
          <Art key={f.card.text} id={f.card.art} className={f.wrong ? 'hg__mini hg__mini--wrong' : 'hg__mini'} />
        ))}
      </span>
    </button>
  );

  return (
    <div className="hs__quiz">
      <p className="hs__count hs__count--hint">
        {set.name} · {fmt(s.card, { n: n + 1, total: cards.length })}
        {chose === null && <HintButton onClick={hint} label={t.common.hint} />}
      </p>
      <div className="hg__sort">
        {side(0)}
        {chose === null ? (
          <div
            className={['hg__card', 'hg__card--grab', drag && 'hg__card--held'].filter(Boolean).join(' ')}
            key={card.text}
            onPointerDown={grab}
            style={drag ? { transform: `translate(${drag.dx}px, ${drag.dy}px) rotate(${Math.max(-8, Math.min(8, drag.dx / 20))}deg)` } : undefined}
          >
            <Art id={card.art} />
            <span>{card.text}</span>
          </div>
        ) : (
          // The card is in a zone now: the middle stays empty (its column keeps its width, so the zones stay put).
          <div aria-hidden />
        )}
        {side(1)}
      </div>
      {chose !== null && (
        <button className="btn btn--big btn--green btn--pulse" onClick={next}>
          {n + 1 >= cards.length ? h.done : h.next}
        </button>
      )}
      {!drag && ghost}
    </div>
  );
}

// ---------- Op volgorde ----------

const orderSets = (plays: number) => (plays === 0 ? 2 : 3);

export function Volgorde({ h, tell, finish, plays, topics }: Game) {
  const s = h.sorts;
  const { sets, notes } = useMemo(() => {
    const notes: Note[] = [];
    const sets = draw(notes, 'volgorde', about(h.orders, topics, orderSets(plays)), orderSets(plays), (x) => x.name);
    return { sets, notes };
  }, [h, topics, plays]);
  useRemember(notes);
  const [n, setN] = useState(0);
  const set = sets[n];
  const cards = useMemo(() => {
    // Never already in the right order.
    for (let k = 0; k < 20; k++) {
      const out = shuffle(set.steps.map((_, i) => i));
      if (out.some((v, i) => v !== i)) return out;
    }
    return set.steps.map((_, i) => i).reverse();
  }, [set]);
  /** Per place in the row: which step lies there. */
  const [row, setRow] = useState<(number | null)[]>(() => Array(set.steps.length).fill(null));
  /** Places that were checked and are right: they stay. */
  const [locked, setLocked] = useState<boolean[]>(() => Array(set.steps.length).fill(false));
  const [bad, setBad] = useState<number[]>([]);
  const [solved, setSolved] = useState(false);
  const clean = useRef(true);
  const score = useRef(0);

  useEffect(() => {
    setRow(Array(set.steps.length).fill(null));
    setLocked(Array(set.steps.length).fill(false));
    setBad([]);
    setSolved(false);
    clean.current = true;
  }, [set]);

  const place = (step: number) => {
    if (solved || row.includes(step)) return;
    const k = row.findIndex((v, i) => v === null && !locked[i]);
    if (k < 0) return;
    play('tok');
    const next = [...row];
    next[k] = step;
    setRow(next);
    setBad([]);
  };
  const back = (k: number) => {
    if (solved || locked[k] || row[k] === null) return;
    play('flip');
    const next = [...row];
    next[k] = null;
    setRow(next);
    setBad((b) => b.filter((i) => i !== k));
  };
  /**
   * Dragging a picture: from the pile (`from` null) or out of a place in the row. Dropped on a free place
   * (not one that was checked right) it goes there: a picture that was there goes back to the pile, or
   * swaps places when the dragged one came from the row. Dropped anywhere else it goes back to the pile.
   */
  const [drag, setDrag] = useState<{ step: number; from: number | null; x0: number; y0: number; dx: number; dy: number; over: number | null } | null>(null);
  const dragNow = useRef(drag);
  dragNow.current = drag;
  /** Right after a drag the browser may still send a click: that one is not a tap. */
  const dragged = useRef(false);
  const placeAt = (x: number, y: number): number | null => {
    const el = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-place]');
    const k = el ? Number(el.dataset.place) : null;
    return k !== null && !locked[k] ? k : null;
  };
  const grab = (step: number, from: number | null, e: ReactPointerEvent) => {
    if (solved || (from !== null && locked[from])) return;
    play('tap', { vol: 0.6 });
    dragged.current = false;
    setDrag({ step, from, x0: e.clientX, y0: e.clientY, dx: 0, dy: 0, over: null });
  };
  const drop = (step: number, from: number | null, to: number | null) => {
    const next = [...row];
    if (to === null) {
      if (from === null) return;
      next[from] = null;
      play('flip');
    } else {
      if (from === to) return;
      if (from !== null) next[from] = next[to]; // two places swap
      next[to] = step;
      play('tok');
    }
    setRow(next);
    setBad([]);
  };
  useEffect(() => {
    if (!drag) return;
    const move = (e: PointerEvent) => {
      const over = placeAt(e.clientX, e.clientY);
      setDrag((d) => d && { ...d, dx: e.clientX - d.x0, dy: e.clientY - d.y0, over });
    };
    const up = (e: PointerEvent) => {
      const d = dragNow.current;
      setDrag(null);
      // A quick flick may end before the last move was drawn: measure from the release too.
      if (!d || Math.hypot(e.clientX - d.x0, e.clientY - d.y0) <= 8) return;
      dragged.current = true;
      window.setTimeout(() => (dragged.current = false), 50);
      drop(d.step, d.from, placeAt(e.clientX, e.clientY));
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
  });
  /** The picture in your hand follows the pointer (and lets the pointer see through it). */
  const held = (step: number) =>
    drag && drag.step === step && Math.hypot(drag.dx, drag.dy) > 8
      ? { transform: `translate(${drag.dx}px, ${drag.dy}px) rotate(${Math.max(-6, Math.min(6, drag.dx / 25))}deg)`, pointerEvents: 'none' as const, zIndex: 5, position: 'relative' as const }
      : {};

  const check = () => {
    const wrong = row.map((v, i) => (v === i ? -1 : i)).filter((i) => i >= 0);
    setLocked(row.map((v, i) => v === i));
    if (!wrong.length) {
      setSolved(true);
      if (clean.current) score.current += 1;
      play('win');
      tell(set.done, 'good');
      return;
    }
    clean.current = false;
    setBad(wrong);
    play('bad');
    tell(s.wrongOrder, 'wrong');
  };
  const next = () => {
    play('tap');
    if (n + 1 >= sets.length) return finish(score.current, sets.length);
    setN(n + 1);
    tell(h.games.volgorde.intro);
  };

  const { vw } = useWindowSize();
  const size = Math.floor(Math.max(96, Math.min(160, (Math.min(vw, 960) - 60) / set.steps.length - 14)));
  const full = row.every((v) => v !== null);

  // The hand shows how (for the first set): the first step from the pile into the first place.
  const t = useT();
  const orderDemo = () => {
    const k = row.findIndex((v, i) => v !== i && !locked[i]);
    if (k < 0 || row.includes(k)) return null;
    return move(spot(`[data-step="${k}"]`), spot(`[data-place="${k}"]`), carryPic(set.steps[k].art));
  };
  const { show, ghost } = useDemo(n === 0 && !solved ? 'volgorde' : null, orderDemo);
  const hint = () => {
    play('chime');
    tell(h.games.volgorde.intro);
    show();
  };

  return (
    <div className="hs__quiz">
      <p className="hs__count hs__count--hint">
        {set.name} · {fmt(s.set, { n: n + 1, total: sets.length })}
        {!solved && <HintButton onClick={hint} label={t.common.hint} />}
      </p>
      <ol className="hg__row">
        {row.map((v, k) => (
          <li key={k}>
            <button
              data-place={k}
              className={[
                'hg__step',
                v === null && 'hg__step--empty',
                locked[k] && 'hg__step--right',
                bad.includes(k) && 'hg__step--wrong',
                v !== null && !locked[k] && !solved && 'hg__step--grab',
                drag?.over === k && drag.from !== k && 'hg__step--over',
              ].filter(Boolean).join(' ')}
              style={{ width: size, minHeight: size + 30, ...(v !== null ? held(v) : {}) }}
              onPointerDown={(e) => v !== null && grab(v, k, e)}
              onClick={() => !dragged.current && back(k)}
            >
              <b className="hg__num">{k + 1}</b>
              {v !== null && (
                <>
                  <Art id={set.steps[v].art} />
                  <span>{set.steps[v].text}</span>
                </>
              )}
            </button>
          </li>
        ))}
      </ol>
      {!solved && (
        <div className="hg__pile">
          {cards.map((step) =>
            row.includes(step) ? null : (
              <button
                key={step}
                className="hg__step hg__step--grab"
                style={{ width: size, minHeight: size + 30, ...held(step) }}
                onPointerDown={(e) => grab(step, null, e)}
                onClick={() => !dragged.current && place(step)}
                data-step={step}
              >
                <Art id={set.steps[step].art} />
                <span>{set.steps[step].text}</span>
              </button>
            ),
          )}
        </div>
      )}
      {!drag && ghost}
      {solved ? (
        <button className="btn btn--big btn--green btn--pulse" onClick={next}>
          {n + 1 >= sets.length ? h.done : h.next}
        </button>
      ) : (
        full && (
          <button className="btn btn--big btn--green" onClick={check}>
            {s.check}
          </button>
        )
      )}
    </div>
  );
}
