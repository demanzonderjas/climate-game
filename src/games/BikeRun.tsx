import '../world/css/chip.css';
import '../world/css/timebar.css';
import './BikeRun.css';
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { fmt, useT } from '../i18n';
import { play } from '../lib/sound';
import { lerp, pick, starsFor } from '../lib/util';
import { Art } from '../components/Art';
import { IconBolt, IconHeart } from '../components/Icons';
import type { GameProps } from './types';

const DURATION = 40_000;
const LANES = 3;
const PLAYER_Y = 80; // % from the top of the road
// Ids of pictures in public/art.
const GOOD = ['sun', 'tree', 'wind'];
const BAD = ['car', 'factory', 'smoke'];

type Thing = { id: number; lane: number; y: number; good: boolean; art: string };

export function BikeRun({ onFinish }: GameProps) {
  const t = useT();
  const [, redraw] = useState(0);
  const finish = useRef(onFinish);
  finish.current = onFinish;
  const scoreText = useRef(t.bike.score);
  const g = useRef({
    things: [] as Thing[],
    lane: 1,
    score: 0,
    lives: 3,
    start: 0,
    last: 0,
    nextSpawn: 0,
    nextId: 1,
    progress: 0,
    hurtUntil: 0,
    cheerUntil: 0,
    done: false,
  });

  function move(direction: -1 | 1) {
    const s = g.current;
    if (s.done) return;
    const lane = Math.max(0, Math.min(LANES - 1, s.lane + direction));
    if (lane !== s.lane) {
      s.lane = lane;
      play('whoosh', { vol: 0.5 });
      redraw((n) => n + 1);
    }
  }

  useEffect(() => {
    const s = g.current;
    s.start = s.last = performance.now();
    s.nextSpawn = s.start + 700;
    let frame = 0;

    const end = () => {
      s.done = true;
      finish.current({
        stars: starsFor(s.score, [4, 10, 18]),
        scoreText: fmt(scoreText.current, { n: s.score }),
      });
    };

    const loop = (now: number) => {
      if (s.done) return;
      const dt = Math.min(50, now - s.last);
      s.last = now;
      s.progress = (now - s.start) / DURATION;
      if (s.progress >= 1) return end();

      const speed = lerp(42, 78, s.progress); // % of the road per second
      const kept: Thing[] = [];
      for (const thing of s.things) {
        thing.y += (speed * dt) / 1000;
        const hit = thing.lane === s.lane && thing.y > PLAYER_Y - 9 && thing.y < PLAYER_Y + 7;
        if (hit) {
          if (thing.good) {
            s.score += 1;
            s.cheerUntil = now + 250;
            play('good');
          } else {
            s.lives -= 1;
            s.hurtUntil = now + 500;
            // A car toots as you ride into it.
            const car = thing.art === 'car';
            if (car) play('honk');
            play('bad', { at: car ? 0.15 : 0 });
          }
        } else if (thing.y < 112) {
          kept.push(thing);
        }
      }
      s.things = kept;
      if (s.lives <= 0) {
        redraw((n) => n + 1);
        return end();
      }

      if (now >= s.nextSpawn) {
        const good = Math.random() < 0.62;
        s.things.push({
          id: s.nextId++,
          lane: Math.floor(Math.random() * LANES),
          y: -10,
          good,
          art: pick(good ? GOOD : BAD),
        });
        s.nextSpawn = now + lerp(820, 470, s.progress);
      }

      redraw((n) => n + 1);
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') move(-1);
      if (e.key === 'ArrowRight') move(1);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  function onPointerDown(e: PointerEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    move(e.clientX < rect.left + rect.width / 2 ? -1 : 1);
  }

  const s = g.current;
  const now = performance.now();
  const laneX = (lane: number) => `${((lane + 0.5) / LANES) * 100}%`;

  return (
    <div className="bike">
      <div className="hud">
        <div className="timebar">
          <div className="timebar__fill" style={{ width: `${(1 - Math.min(1, s.progress)) * 100}%` }} />
        </div>
        <span className="chip" role="img" aria-label={`${t.bike.lives}: ${Math.max(0, s.lives)}`}>
          {[0, 1, 2].map((i) => (
            <IconHeart key={i} size={18} on={i < s.lives} />
          ))}
        </span>
        <span className="chip chip--good">
          <IconBolt size={16} /> {s.score}
        </span>
      </div>

      <div className={`road${now < s.hurtUntil ? ' road--hurt' : ''}`} onPointerDown={onPointerDown}>
        <div className="road__lines" />
        {s.things.map((thing) => (
          <span
            key={thing.id}
            className={thing.good ? 'thing thing--good' : 'thing thing--bad'}
            style={{ left: laneX(thing.lane), top: `${thing.y}%` }}
          >
            <Art id={thing.art} />
          </span>
        ))}
        <span
          className={`rider${now < s.cheerUntil ? ' rider--cheer' : ''}${now < s.hurtUntil ? ' rider--hurt' : ''}`}
          style={{ left: laneX(s.lane), top: `${PLAYER_Y}%` }}
        >
          <Art id="rider" />
        </span>
        <span className="road__hint road__hint--left">◀ {t.bike.hintLeft}</span>
        <span className="road__hint road__hint--right">{t.bike.hintRight} ▶</span>
      </div>
    </div>
  );
}
