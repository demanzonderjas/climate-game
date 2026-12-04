import '../world/css/chip.css';
import '../world/css/feedback.css';
import '../world/css/timebar.css';
import './Energy.css';
import { useEffect, useRef, useState } from 'react';
import { fmt, useT } from '../i18n';
import { play } from '../lib/sound';
import { lerp, pick, starsFor } from '../lib/util';
import { Art } from '../components/Art';
import { IconBolt, IconCheck } from '../components/Icons';
import type { GameProps } from './types';

const DURATION = 40_000;
// Ids of pictures in public/art.
const DEVICES = ['lamp', 'tv', 'tap', 'charger', 'console', 'laptop', 'radio'];
const PEOPLE = ['kid-1', 'kid-2', 'kid-3'];

type Cell = {
  id: number;
  device: string;
  /** Someone is using the device: leave it on! */
  person: string | null;
  state: 'on' | 'saved' | 'missed' | 'oops';
  until: number;
};

type Message = 'ready' | 'good' | 'late' | 'oops';

export function Energy({ onFinish }: GameProps) {
  const t = useT();
  const [, redraw] = useState(0);
  const finish = useRef(onFinish);
  finish.current = onFinish;
  const scoreText = useRef(t.energy.score);
  const g = useRef({
    cells: Array<Cell | null>(9).fill(null),
    saved: 0,
    missed: 0,
    oops: 0,
    start: 0,
    nextSpawn: 0,
    nextId: 1,
    progress: 0,
    done: false,
    message: 'ready' as Message,
  });

  useEffect(() => {
    const s = g.current;
    s.start = performance.now();
    s.nextSpawn = s.start + 500;

    const timer = setInterval(() => {
      if (s.done) return;
      const now = performance.now();
      s.progress = (now - s.start) / DURATION;

      if (s.progress >= 1) {
        s.done = true;
        clearInterval(timer);
        const total = s.saved + s.missed + s.oops;
        const ratio = total ? s.saved / total : 0;
        finish.current({
          stars: s.saved < 3 ? 0 : starsFor(ratio, [0.4, 0.65, 0.85]),
          scoreText: fmt(scoreText.current, { n: s.saved }),
        });
        return;
      }

      s.cells = s.cells.map((cell) => {
        if (!cell || now < cell.until) return cell;
        if (cell.state === 'on' && !cell.person) {
          s.missed += 1;
          s.message = 'late';
          play('bad');
          return { ...cell, state: 'missed', until: now + 500 };
        }
        return null;
      });

      if (now >= s.nextSpawn) {
        const empty = s.cells.flatMap((cell, i) => (cell ? [] : [i]));
        if (empty.length > 0) {
          s.cells[pick(empty)] = {
            id: s.nextId++,
            device: pick(DEVICES),
            person: Math.random() < 0.28 ? pick(PEOPLE) : null,
            state: 'on',
            until: now + lerp(2900, 1800, s.progress),
          };
        }
        s.nextSpawn = now + lerp(1050, 560, s.progress);
      }
      redraw((n) => n + 1);
    }, 100);

    return () => clearInterval(timer);
  }, []);

  function tap(index: number) {
    const s = g.current;
    const cell = s.cells[index];
    if (!cell || cell.state !== 'on' || s.done) return;
    const now = performance.now();
    if (cell.person) {
      s.oops += 1;
      s.message = 'oops';
      play('bad');
      s.cells[index] = { ...cell, state: 'oops', until: now + 700 };
    } else {
      s.saved += 1;
      s.message = 'good';
      play('click');
      play('good', { at: 0.1 });
      s.cells[index] = { ...cell, state: 'saved', until: now + 450 };
    }
    redraw((n) => n + 1);
  }

  const s = g.current;
  return (
    <div className="energy">
      <div className="hud">
        <div className="timebar">
          <div className="timebar__fill" style={{ width: `${(1 - Math.min(1, s.progress)) * 100}%` }} />
        </div>
        <span className="chip chip--good">
          <IconBolt size={16} /> {s.saved}
        </span>
      </div>

      <div className="energy__house">
        <div className="energy__roof" />
        <div className="energy__grid">
          {s.cells.map((cell, i) => (
            <button
              key={i}
              className={`room${cell ? ` room--${cell.state}` : ''}${cell?.person ? ' room--used' : ''}`}
              onPointerDown={() => tap(i)}
            >
              {cell && (
                <span key={cell.id} className="room__content">
                  <Art id={cell.device} className="room__device" />
                  {cell.person && <Art id={cell.person} className="room__person" />}
                  {cell.state === 'saved' && (
                    <span className="room__check">
                      <IconCheck size={30} />
                    </span>
                  )}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      <p
        className={`feedback${s.message === 'good' ? ' feedback--ok' : ''}${
          s.message === 'late' || s.message === 'oops' ? ' feedback--wrong' : ''
        }`}
      >
        {t.energy[s.message]}
      </p>
    </div>
  );
}
