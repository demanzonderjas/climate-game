import '../world/css/chip.css';
import './Memory.css';
import { useMemo, useRef, useState } from 'react';
import { fmt, useT, type Strings } from '../i18n';
import { play } from '../lib/sound';
import { shuffle, useTimers } from '../lib/util';
import { Art } from '../components/Art';
import type { GameProps } from './types';

type PairId = keyof Strings['memory']['pairs'];

// Each id is also the name of its picture in public/art.
const PAIRS: PairId[] = ['sun', 'wind', 'bike', 'tree', 'train', 'veg', 'recycle', 'water', 'bee', 'sweater'];

const PAIR_COUNT = 6;

export function Memory({ onFinish }: GameProps) {
  const t = useT();
  const after = useTimers();
  const cards = useMemo(() => {
    const chosen = shuffle(PAIRS).slice(0, PAIR_COUNT);
    return shuffle([...chosen, ...chosen]);
  }, []);
  const [open, setOpen] = useState<number[]>([]);
  const [matched, setMatched] = useState<PairId[]>([]);
  const [turns, setTurns] = useState(0);
  const [lastMatch, setLastMatch] = useState<PairId | null>(null);
  const locked = useRef(false);

  function flip(index: number) {
    if (locked.current || open.includes(index) || matched.includes(cards[index])) return;
    play('page', { vol: 0.6 });
    const now = [...open, index];
    setOpen(now);
    if (now.length < 2) return;

    const nextTurns = turns + 1;
    setTurns(nextTurns);
    const [a, b] = now;
    if (cards[a] === cards[b]) {
      const nextMatched = [...matched, cards[a]];
      play('good', { at: 0.15 });
      setMatched(nextMatched);
      setLastMatch(cards[a]);
      setOpen([]);
      if (nextMatched.length === PAIR_COUNT) {
        locked.current = true;
        after(() => {
          onFinish({
            stars: nextTurns <= 9 ? 3 : nextTurns <= 13 ? 2 : 1,
            scoreText: fmt(t.memory.score, { n: nextTurns }),
          });
        }, 2400);
      }
    } else {
      locked.current = true;
      after(() => {
        setOpen([]);
        locked.current = false;
      }, 950);
    }
  }

  return (
    <div className="memory">
      <div className="hud">
        <span className="chip">{fmt(t.memory.turns, { n: turns })}</span>
        <span className="chip chip--good">{fmt(t.memory.pairsFound, { n: matched.length, total: PAIR_COUNT })}</span>
      </div>

      <div className="memory__grid">
        {cards.map((card, i) => {
          const isMatched = matched.includes(card);
          const isOpen = isMatched || open.includes(i);
          return (
            <button
              key={i}
              className={`mcard${isOpen ? ' is-open' : ''}${isMatched ? ' is-matched' : ''}`}
              onClick={() => flip(i)}
              aria-label={isOpen ? t.memory.pairs[card].label : '?'}
            >
              <span className="mcard__inner">
                <span className="mcard__back">
                  <Art id="leaf" />
                </span>
                <span className="mcard__front">
                  <Art id={card} />
                </span>
              </span>
            </button>
          );
        })}
      </div>

      <div className={`memory__fact${lastMatch ? ' is-visible' : ''}`} key={lastMatch ?? 'none'}>
        {lastMatch ? (
          <>
            <Art id={lastMatch} />
            <div>
              <strong>{t.memory.pairs[lastMatch].label}</strong>
              <span>{t.memory.pairs[lastMatch].fact}</span>
            </div>
          </>
        ) : (
          <span>{t.games.memory.how[0]}</span>
        )}
      </div>
    </div>
  );
}
