import '../world/css/chip.css';
import '../world/css/feedback.css';
import './Travel.css';
import '../world/css/option.css';
import { useMemo, useRef, useState } from 'react';
import { Art } from '../components/Art';
import { IconCheck } from '../components/Icons';
import { fmt, useT, type Strings } from '../i18n';
import { play } from '../lib/sound';
import { shuffle, starsFor } from '../lib/util';
import type { GameProps } from './types';

type TripId = keyof Strings['travel']['trips'];
type Option = { art: string; count?: number; clouds: number };

// Options are in the same order as in the language files.
// `art` is a picture in public/art; `clouds` is a rough 0–5 scale of CO₂ per person.
const TRIPS: { id: TripId; art: string; options: Option[] }[] = [
  {
    id: 'school',
    art: 'trip-school',
    options: [
      { art: 'car', clouds: 2 },
      { art: 'walk', clouds: 0 },
      { art: 'bus', clouds: 1 },
    ],
  },
  {
    id: 'friend',
    art: 'trip-friend',
    options: [
      { art: 'bike', clouds: 0 },
      { art: 'car', clouds: 2 },
      { art: 'scooter', clouds: 1 },
    ],
  },
  {
    id: 'grandma',
    art: 'kid-3',
    options: [
      { art: 'helicopter', clouds: 5 },
      { art: 'car', clouds: 3 },
      { art: 'train', clouds: 1 },
    ],
  },
  {
    id: 'paris',
    art: 'trip-paris',
    options: [
      { art: 'plane', clouds: 5 },
      { art: 'train', clouds: 1 },
      { art: 'car', clouds: 3 },
    ],
  },
  {
    id: 'team',
    art: 'trip-team',
    options: [
      { art: 'car', count: 4, clouds: 4 },
      { art: 'car', count: 1, clouds: 2 },
      { art: 'bike', count: 4, clouds: 0 },
    ],
  },
  {
    id: 'newCar',
    art: 'trip-newcar',
    options: [
      { art: 'ecar', clouds: 1 },
      { art: 'suv', clouds: 5 },
      { art: 'car', clouds: 3 },
    ],
  },
];

export function Travel({ onFinish }: GameProps) {
  const t = useT();
  const trips = useMemo(() => shuffle(TRIPS), []);
  const [index, setIndex] = useState(0);
  const [chosen, setChosen] = useState<number | null>(null);
  const correct = useRef(0);

  const trip = trips[index];
  const text = t.travel.trips[trip.id];
  const best = Math.min(...trip.options.map((o) => o.clouds));
  const wasRight = chosen !== null && trip.options[chosen].clouds === best;

  function choose(option: number) {
    if (chosen !== null) return;
    const ok = trip.options[option].clouds === best;
    if (ok) correct.current += 1;
    play(ok ? 'good' : 'bad');
    setChosen(option);
  }

  function next() {
    play('tap');
    if (index + 1 >= trips.length) {
      onFinish({
        stars: starsFor(correct.current, [2, 4, 6]),
        scoreText: fmt(t.travel.score, { n: correct.current, total: trips.length }),
      });
      return;
    }
    setChosen(null);
    setIndex(index + 1);
  }

  return (
    <div className="travel">
      <div className="hud">
        <span className="chip">{fmt(t.travel.progress, { n: index + 1, total: trips.length })}</span>
        <span className="chip chip--good">
          <IconCheck size={16} /> {correct.current}
        </span>
      </div>

      <div className="question" key={trip.id}>
        <Art id={trip.art} className="question__art" />
        <p>{text.q}</p>
      </div>

      <div className="options">
        {trip.options.map((option, i) => {
          const isBest = option.clouds === best;
          const state = chosen === null ? '' : isBest ? ' is-best' : chosen === i ? ' is-wrong' : ' is-dim';
          return (
            <button key={i} className={`option${state}`} onClick={() => choose(i)} disabled={chosen !== null}>
              <span className="option__art">
                <Art id={option.art} />
                {option.count && <span className="option__count">{fmt(t.travel.times, { n: option.count })}</span>}
              </span>
              <span className="option__body">
                <span className="option__label">{text.options[i]}</span>
                {chosen !== null && (
                  <span className="option__clouds">
                    {option.clouds === 0 ? (
                      <>
                        <Art id="leaf" /> {t.travel.noCo2}
                      </>
                    ) : (
                      Array.from({ length: option.clouds }, (_, n) => <Art key={n} id="smoke" />)
                    )}
                  </span>
                )}
                {chosen !== null && isBest && <span className="option__best">{t.travel.bestChoice}</span>}
              </span>
            </button>
          );
        })}
      </div>

      {chosen !== null && (
        <div className="after" ref={(el) => el?.scrollIntoView({ behavior: 'smooth', block: 'end' })}>
          <p className={wasRight ? 'feedback feedback--ok' : 'feedback feedback--wrong'}>
            {wasRight ? t.travel.right : t.travel.wrong}
          </p>
          <p className="after__explain">{text.explain}</p>
          <button className="btn btn--big btn--blue" onClick={next}>
            {t.common.next}
          </button>
        </div>
      )}
    </div>
  );
}
