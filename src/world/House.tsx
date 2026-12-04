import './css/stars.css';
import './css/hs.css';
import './css/ws.css';
import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Art } from '../components/Art';
import { IconBulb, IconCheck, IconClose } from '../components/Icons';
import { ANSWERS } from '../games/TrueFalse';
import { fmt, useT, type Strings } from '../i18n';
import { play } from '../lib/sound';
import { grade, skill } from '../state/age';
import { useWindowSize } from '../lib/useWindowSize';
import { shuffle, starsFor } from '../lib/util';
import { POINTS } from './map';
import { roomText, type Room, type Topic } from './rooms';

// Inside a building (a house on Kanjereiland, or a building on another island): a small learning game.
// A building has one of three games (see rooms.ts): a word search with climate words, a picture quiz,
// or true or not true; and it may stick to some subjects (topics), so the farm asks about the farm.
// Bo is there to explain. Every game is new each visit, so coming back is worth it:
// the words and questions come from big pools (nl-houses.ts), and the house remembers what
// the child already saw, so nothing comes back until everything else has had its turn.

import { Lab } from '../games/Lab';
import { Memory } from '../games/Memory';
import type { GameProps } from '../games/types';
import { Groepen, Ijsje, Kriskras, Volgorde, Woordmix } from './HouseGames';
import { Waag } from './Waag';
import { about, draw, useRemember, type Game, type H, type Note } from './houseKit';

/** One of the earlier mini-games (src/games) inside a building: its stars count as the score, out of 3. */
const legacy = (Old: (p: GameProps) => React.ReactNode) =>
  function Legacy({ finish }: Game) {
    return (
      <div className="hs__legacy">
        <Old onFinish={(r) => finish(r.stars, 3)} />
      </div>
    );
  };
const LabRoom = legacy(Lab);
const MemoryRoom = legacy(Memory);
/** Games whose score is not "n of the m right": they show only stars. */
const STARS_ONLY = new Set(['search', 'lab', 'memory']);

// ---------- word search ----------

/** Letters to fill the empty squares with; Dutch-ish, so the grid looks like real words could hide in it. */
const FILL = 'AAABDEEEEEGHIIKLLMNNNOOPRRSSTTUVWZ';

type Word = H['themes'][number]['words'][number];
type Placed = Word & { cells: number[] };
/** Directions a word can run in, as steps in rows and columns. */
const ACROSS = [0, 1];
const DOWN = [1, 0];
/** Slanting down to the right, and slanting up to the right. */
const SLANTS = [[1, 1], [-1, 1]];
/** Backwards: right to left, bottom to top, and the two slants the other way round. */
const BACKWARDS = [[0, -1], [-1, 0], [-1, -1], [1, -1]];

type Ways = { slant: boolean; back: boolean };

/**
 * How big the word search is on a visit: it grows a little each time the child comes back.
 * Young children only get words left to right and top to bottom (easiest to read), slanting words
 * after a few visits. From eight on words slant from the first visit, and later also run backwards;
 * from nine on they run backwards straight away.
 */
function searchLevel(plays: number): { cols: number; count: number } & Ways {
  const g = grade();
  const size = plays === 0 ? { cols: 7, count: 5 } : plays < 3 ? { cols: 8, count: 6 } : { cols: 9, count: 7 };
  return { ...size, slant: g >= 2 || plays >= 6, back: g >= 3 || (g >= 2 && plays >= 6) };
}

/** Puts the words in a grid. If they do not fit, the last word is left out. */
function makeSearch(chosen: Word[], cols: number, { slant, back }: Ways): { letters: string[]; words: Placed[] } {
  const ways = [ACROSS, DOWN, ...(slant ? SLANTS : []), ...(back ? BACKWARDS.filter(([dr, dc]) => slant || dr === 0 || dc === 0) : [])];
  for (let attempt = 0; attempt < 400; attempt++) {
    if (attempt && attempt % 100 === 0) chosen = chosen.slice(0, -1);
    const grid: (string | null)[] = Array(cols * cols).fill(null);
    const words: Placed[] = [];
    // Long words first: they are the hardest to fit.
    const ok = [...chosen]
      .sort((a, b) => b.word.length - a.word.length)
      .every((w) => {
        const spots: number[][] = [];
        const len = w.word.length;
        for (const [dr, dc] of ways) {
          for (let r = 0; r < cols; r++) {
            for (let c = 0; c < cols; c++) {
              const [er, ec] = [r + dr * (len - 1), c + dc * (len - 1)];
              const fits = er >= 0 && er < cols && ec >= 0 && ec < cols;
              const cells = [...w.word].map((_, k) => (r + dr * k) * cols + c + dc * k);
              // A word may cross another one, as long as the letter is the same.
              if (fits && cells.every((cell, k) => grid[cell] === null || grid[cell] === w.word[k])) spots.push(cells);
            }
          }
        }
        if (!spots.length) return false;
        const cells = spots[Math.floor(Math.random() * spots.length)];
        cells.forEach((cell, k) => (grid[cell] = w.word[k]));
        words.push({ ...w, cells });
        return true;
      });
    if (!ok) continue;
    const letters = grid.map((l) => l ?? FILL[Math.floor(Math.random() * FILL.length)]);
    // Order the list like the player chose them, not longest first.
    words.sort((a, b) => chosen.findIndex((w) => w.word === a.word) - chosen.findIndex((w) => w.word === b.word));
    return { letters, words };
  }
  throw new Error('word search does not fit');
}

/** The squares on a straight line from one square to another (a row, a column or slanting), or none. */
function line(from: number, to: number, cols: number): number[] {
  const [r1, c1, r2, c2] = [Math.floor(from / cols), from % cols, Math.floor(to / cols), to % cols];
  if (r1 !== r2 && c1 !== c2 && Math.abs(r2 - r1) !== Math.abs(c2 - c1)) return [];
  const step = Math.sign(r2 - r1) * cols + Math.sign(c2 - c1);
  const out = [from];
  while (out[out.length - 1] !== to) out.push(out[out.length - 1] + step);
  return out;
}

/** Colours for the words that were found, one after the other. */
const MARKS = ['#ffd23f', '#7fd88f', '#7cc4ff', '#ffa86b', '#c8e86b', '#ffb3c1', '#b8a8ff'];

function WordSearch({ h, tell, finish, plays, topics }: Game) {
  const { cols, count, slant, back } = searchLevel(plays);
  // A theme this visit (one not done before), and words from it that the child did not search for yet.
  const { theme, letters, words, notes } = useMemo(() => {
    const notes: Note[] = [];
    const [theme] = draw(notes, 'themes', about(h.themes, topics, 1), 1, (th) => th.name);
    const chosen = draw(notes, `words:${theme.name}`, theme.words.filter((w) => w.word.length <= cols), count, (w) => w.word);
    return { theme: theme.name, notes, ...makeSearch(chosen, cols, { slant, back }) };
  }, [h, cols, count, slant, back, topics]);
  useRemember(notes);
  const [found, setFound] = useState<number[]>([]);
  /** Where each found word was marked: mostly where it was hidden, but the same letters may stand somewhere else by chance. */
  const [where, setWhere] = useState<Record<number, number[]>>({});
  /** Misses in a row: after three the tip button asks for attention. */
  const [misses, setMisses] = useState(0);
  /** The square a tip points at (the first letter of a word that is not found yet). */
  const [tip, setTip] = useState<number | null>(null);
  const tipTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(tipTimer.current), []);
  /** The square where the finger went down, and where it is now. */
  const [from, setFrom] = useState<number | null>(null);
  const [to, setTo] = useState<number | null>(null);
  /** A square that was tapped (not dragged from): the next tap finishes the word. */
  const [anchor, setAnchor] = useState<number | null>(null);
  const dragging = useRef(false);

  const { vw, vh } = useWindowSize();
  const wide = vw > vh * 1.1;
  // The grid takes what is left beside (or under) the list of words.
  // The grid itself has a border and a gap between squares: about 40px plus 3px per square.
  const room = (wide ? Math.min(vw - 60 - 240, vh - 290) : Math.min(vw - 50, vh - 460)) - 40 - cols * 3;
  const size = Math.floor(Math.max(32, Math.min(76, room / cols)));

  const selection = from !== null && to !== null ? line(from, to, cols) : anchor !== null ? [anchor] : [];
  const owner = (cell: number) => found.find((k) => (where[k] ?? words[k].cells).includes(cell));
  const all = found.length === words.length;

  const cellAt = (e: ReactPointerEvent) => {
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-cell]');
    return el ? Number(el.dataset.cell) : null;
  };

  const check = (cells: number[]) => {
    // The letters that were swept count, not the squares: a word from the list that also stands
    // somewhere else by chance is just as right (forwards or backwards).
    const said = cells.map((c) => letters[c]).join('');
    const back = [...said].reverse().join('');
    const k = words.findIndex((w, i) => !found.includes(i) && (w.word === said || w.word === back));
    if (k < 0) {
      play('bad');
      // Part of a word that is hidden there: nearly right, so say that instead of "not a word".
      const near = words.some((w, i) => !found.includes(i) && w.cells.filter((c) => cells.includes(c)).length >= 2);
      tell(near ? h.almost : h.wrong, 'wrong');
      setMisses((n) => n + 1);
      return;
    }
    const next = [...found, k];
    setFound(next);
    setWhere((now) => ({ ...now, [k]: cells }));
    setMisses(0);
    setTip(null);
    play(next.length === words.length ? 'win' : 'good');
    // After the last word the fact stays until the child presses the green button (see below).
    tell(`${words[k].word}! ${words[k].fact}`, 'good');
  };
  /** A tip: the first letter of a word that is not found yet lights up for a while. */
  const askTip = () => {
    const k = words.findIndex((_, i) => !found.includes(i));
    if (k < 0) return;
    play('sparkle', { vol: 0.5 });
    setMisses(0);
    setAnchor(null);
    setTip(words[k].cells[0]);
    tell(fmt(h.searchTip, { word: words[k].word }));
    window.clearTimeout(tipTimer.current);
    tipTimer.current = window.setTimeout(() => setTip(null), 6000);
  };

  const down = (e: ReactPointerEvent) => {
    const cell = cellAt(e);
    if (cell === null || found.length === words.length) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragging.current = true;
    setFrom(cell);
    setTo(cell);
  };
  const move = (e: ReactPointerEvent) => {
    if (!dragging.current || from === null) return;
    const cell = cellAt(e);
    if (cell !== null && line(from, cell, cols).length) setTo(cell);
  };
  const up = () => {
    if (!dragging.current || from === null || to === null) return;
    dragging.current = false;
    if (from !== to) {
      setAnchor(null);
      check(line(from, to, cols));
    } else if (anchor !== null && anchor !== from) {
      // Tap, tap: from the first letter to the last.
      const cells = line(anchor, from, cols);
      setAnchor(null);
      if (cells.length) check(cells);
      else {
        play('tap');
        setAnchor(from);
      }
    } else {
      play('tap');
      setAnchor(anchor === from ? null : from);
    }
    setFrom(null);
    setTo(null);
  };

  return (
    <>
    <p className="hs__count">{fmt(h.theme, { name: theme })}</p>
    <div className={wide ? 'hs__search hs__search--wide' : 'hs__search'}>
      <div
        className="hs__grid"
        style={{ gridTemplateColumns: `repeat(${cols}, ${size}px)`, gridAutoRows: `${size}px`, fontSize: Math.round(size * 0.5) }}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
      >
        {letters.map((l, i) => {
          const k = owner(i);
          return (
            <span
              key={i}
              data-cell={i}
              className={selection.includes(i) ? 'hs__cell hs__cell--on' : tip === i ? 'hs__cell hs__cell--tip' : 'hs__cell'}
              style={k !== undefined ? { background: MARKS[found.indexOf(k) % MARKS.length] } : undefined}
            >
              {l}
            </span>
          );
        })}
      </div>
      <ul className="hs__words">
        {words.map((w, i) => (
          <li key={w.word} className={found.includes(i) ? 'hs__word hs__word--found' : 'hs__word'}>
            <Art id={w.art} />
            <span>{w.word}</span>
            {found.includes(i) && <IconCheck size={22} />}
          </li>
        ))}
        <li className="hs__more">
          {all ? (
            <button className="btn btn--big btn--green btn--pulse" onClick={() => finish(words.length, words.length)}>
              {h.done}
            </button>
          ) : (
            // Always there for who is stuck; after three misses in a row it asks for attention.
            <button className={misses >= 3 ? 'btn btn--ghost btn--pulse' : 'btn btn--ghost'} onClick={askTip}>
              <IconBulb size={22} /> {h.words.tip}
            </button>
          )}
        </li>
      </ul>
    </div>
    </>
  );
}

// ---------- picture quiz ----------

const QUIZ_LENGTH = 5;

function Quiz({ h, tell, finish, topics }: Game) {
  // Questions in a new order every visit, and the right answer somewhere else each time.
  const { questions, notes } = useMemo(() => {
    const notes: Note[] = [];
    const questions = draw(notes, 'quiz', about(h.quiz, topics, QUIZ_LENGTH * 2), QUIZ_LENGTH, (q) => q.q).map((q) => ({ ...q, options: shuffle(q.a.map((a, i) => ({ ...a, right: i === 0 }))) }));
    return { questions, notes };
  }, [h, topics]);
  useRemember(notes);
  const [n, setN] = useState(0);
  const [chose, setChose] = useState<number | null>(null);
  const score = useRef(0);
  const q = questions[n];
  const { vw, vh } = useWindowSize();
  const size = Math.floor(Math.max(90, Math.min(200, (vw - 80) / 3, vh - 400)));

  const answer = (i: number) => {
    if (chose !== null) return;
    setChose(i);
    const right = q.options[i].right;
    if (right) score.current += 1;
    play(right ? 'good' : 'bad');
    tell(`${right ? h.right : h.notQuite} ${q.explain}`, right ? 'good' : 'wrong');
  };
  const next = () => {
    play('tap');
    if (n + 1 >= questions.length) return finish(score.current, questions.length);
    setN(n + 1);
    setChose(null);
    tell('');
  };

  return (
    <div className="hs__quiz">
      <p className="hs__count">{fmt(h.question, { n: n + 1, total: questions.length })}</p>
      <h3 className="hs__q">{q.q}</h3>
      <div className="hs__options">
        {q.options.map((o, i) => (
          <button
            key={`${n}-${o.art}`}
            className={['hs__option', chose !== null && o.right && 'hs__option--right', chose === i && !o.right && 'hs__option--wrong'].filter(Boolean).join(' ')}
            style={{ width: size, height: size + 34 }}
            onClick={() => answer(i)}
            disabled={chose !== null}
          >
            <Art id={o.art} />
            <span>{o.label}</span>
          </button>
        ))}
      </div>
      {chose !== null && (
        <button className="btn btn--big btn--green btn--pulse" onClick={next}>
          {n + 1 >= questions.length ? h.done : h.next}
        </button>
      )}
    </div>
  );
}

// ---------- true or not true ----------

const STATEMENTS = 6;
type ItemId = keyof Strings['quiz']['items'];
/** What the statements of the old quiz game are about. */
const OLD_TOPICS: Record<ItemId, Topic> = {
  weather: 'weather', warmer: 'weather', trees: 'nature', invisible: 'weather', solar: 'energy', coldDay: 'weather',
  car: 'travel', ice: 'sea', adults: 'nature', greenhouse: 'weather', windmill: 'energy', lamp: 'energy', meat: 'food',
  sea: 'sea', repair: 'waste', ozone: 'weather', cows: 'farm', plane: 'travel', shower: 'energy', bikeVsCar: 'travel',
};

function TrueOrNot({ h, tell, finish, topics }: Game) {
  const t = useT();
  // The statements of the old quiz game and the house's own, all in one pool.
  const { ids, notes } = useMemo(() => {
    const notes: Note[] = [];
    const pool = [...(Object.keys(ANSWERS) as ItemId[]).map((id) => ({ ...t.quiz.items[id], truth: ANSWERS[id], topic: OLD_TOPICS[id] })), ...h.tf];
    return { ids: draw(notes, 'tf', about(pool, topics, STATEMENTS * 2), STATEMENTS, (s) => s.text), notes };
  }, [t, h, topics]);
  useRemember(notes);
  const [n, setN] = useState(0);
  const [chose, setChose] = useState<boolean | null>(null);
  const score = useRef(0);
  const item = ids[n];
  const truth = item.truth;

  const answer = (value: boolean) => {
    if (chose !== null) return;
    setChose(value);
    const right = value === truth;
    if (right) score.current += 1;
    play(right ? 'good' : 'bad');
    tell(`${right ? h.right : h.notQuite} ${truth ? t.quiz.isTrue : t.quiz.isFalse} ${item.explain}`, right ? 'good' : 'wrong');
  };
  const next = () => {
    play('tap');
    if (n + 1 >= ids.length) return finish(score.current, ids.length);
    setN(n + 1);
    setChose(null);
    tell('');
  };
  const mark = (value: boolean) =>
    ['hs__tf', value ? 'hs__tf--yes' : 'hs__tf--no', chose !== null && value === truth && 'hs__tf--right', chose === value && value !== truth && 'hs__tf--wrong', chose !== null && chose !== value && value !== truth && 'hs__tf--dim']
      .filter(Boolean)
      .join(' ');

  return (
    <div className="hs__quiz">
      <p className="hs__count">{fmt(h.question, { n: n + 1, total: ids.length })}</p>
      <div className="hs__card" key={item.text}>
        {item.text}
      </div>
      <div className="hs__options">
        <button className={mark(true)} onClick={() => answer(true)} disabled={chose !== null}>
          <IconCheck size={40} />
          {t.quiz.trueLabel}
        </button>
        <button className={mark(false)} onClick={() => answer(false)} disabled={chose !== null}>
          <IconClose size={40} />
          {t.quiz.falseLabel}
        </button>
      </div>
      {chose !== null && (
        <button className="btn btn--big btn--green btn--pulse" onClick={next}>
          {n + 1 >= ids.length ? h.done : h.next}
        </button>
      )}
    </div>
  );
}

// ---------- the house ----------

type Props = {
  /** The game inside, and what it is about. */
  room: Room;
  /** How often its game was finished before. */
  plays: number;
  onDone: () => void;
  onClose: () => void;
  debug?: boolean;
};

/** The games that open on a start screen, so Bo's welcome is not in the way of the questions. */
const OPENING = new Set<Room['game']>(['quiz', 'tf']);

export function House({ room, plays, onDone, onClose, debug }: Props) {
  const t = useT();
  const h = t.world.houses;
  const info = roomText(h, room);
  const [note, setNote] = useState<{ text: string; mood?: 'good' | 'wrong' }>({ text: info.intro });
  const [result, setResult] = useState<{ score: number; of: number } | null>(null);
  // The quiz games open on a screen where Bo says what to do; the questions start with Start.
  const [started, setStarted] = useState(!OPENING.has(room.game));
  const { vw, vh } = useWindowSize();

  const game: Game = {
    h,
    topics: room.topics,
    // How big the game is: it grows with the visits, and age shifts that (see state/age.ts).
    plays: skill(plays),
    tell: (text, mood) => setNote({ text, mood }),
    finish: (score, of) => {
      play('win');
      setResult({ score, of });
      setNote({ text: score >= of - 1 ? h.end[0] : h.end[1], mood: 'good' });
    },
  };
  const Board = {
    search: WordSearch, quiz: Quiz, tf: TrueOrNot,
    kriskras: Kriskras, woordmix: Woordmix, ijsje: Ijsje, groepen: Groepen, volgorde: Volgorde,
    lab: LabRoom, memory: MemoryRoom, waag: Waag,
  }[room.game];
  const earned = plays === 0 ? POINTS.house : POINTS.houseAgain;
  const stars = result ? (result.score === result.of ? 3 : starsFor(result.score / result.of, [0.01, 0.5, 0.8])) : 0;

  return (
    <div className="ws ws--house">
      <div className="ws__room hs" style={{ width: Math.min(vw - 20, 980), fontSize: Math.round(Math.max(16, Math.min(22, Math.min(vw, vh) / 40))) }}>
        <header className="ws__head">
          <h2>{info.title}</h2>
          {/* Once the game is over, the cross is the same as "Klaar!": the points are yours. */}
          <button className="icon-btn" onClick={() => (play('door-shut'), (result ? onDone : onClose)())} aria-label={h.later}>
            ✕
          </button>
        </header>
        {/* Bo only stands here while there is something to say: the questions get the room. */}
        <div className={note.text ? 'hs__bo' : 'hs__bo hs__bo--quiet'}>
          <Art id={result ? 'bo-wow' : note.mood === 'wrong' ? 'bo-think' : 'bo-happy'} />
          <p className={note.mood === 'wrong' ? 'ws__say ws__say--wrong' : note.mood === 'good' ? 'ws__say hs__say--good' : 'ws__say'} key={note.text}>
            {note.text}
          </p>
        </div>

        {result ? (
          <div className="hs__result">
            {room.game === 'search' ? <p className="hs__score">{h.allFound}</p> : !STARS_ONLY.has(room.game) && <p className="hs__score">{fmt(h.score, { n: result.score, total: result.of })}</p>}
            <div className="hs__stars">
              {[0, 1, 2].map((k) => (
                <span key={k} className={k < stars ? 'hs__star hs__star--on' : 'hs__star'}>
                  ★
                </span>
              ))}
            </div>
            <p className="hs__reward">
              <Art id="point" className="leaf" />
              {fmt(earned === 1 ? h.reward : h.rewardMany, { n: earned })}
            </p>
            <div className="hs__end">
              <button className="btn btn--big btn--green btn--pulse" onClick={onDone}>
                {h.done}
              </button>
            </div>
          </div>
        ) : started ? (
          <Board {...game} />
        ) : (
          <div className="hs__start">
            <button className="btn btn--big btn--green btn--pulse" onClick={() => (play('tap'), setNote({ text: '' }), setStarted(true))}>
              {h.start}
            </button>
          </div>
        )}

        {debug && !result && (
          <button className="btn btn--ghost" onClick={() => game.finish(4, 5)}>
            Debug: los op
          </button>
        )}
      </div>
    </div>
  );
}
