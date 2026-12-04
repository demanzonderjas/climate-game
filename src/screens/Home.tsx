import './Home.css';
import '../world/css/map.css';
import { useState, type CSSProperties } from 'react';
import { Art } from '../components/Art';
import { Bo } from '../components/Bo';
import { IconInfo, IconSoundOff, IconSoundOn } from '../components/Icons';
import { Star, Stars } from '../components/Stars';
import { games, MAX_STARS } from '../games/registry';
import type { GameId } from '../games/types';
import { fmt, useT } from '../i18n';
import { play } from '../lib/sound';
import { RANKS, rankIndex, totalStars, type Progress } from '../state/progress';

// One sticker appears in the garden for every star earned.
const GARDEN = [
  'g-sprout', 'g-daisy', 'tree', 'bee', 'g-sunflower', 'g-butterfly', 'g-pine',
  'g-ladybug', 'g-tulip', 'g-bird', 'g-mushroom', 'g-squirrel', 'g-blossom', 'g-hedgehog',
  'g-apple', 'g-frog', 'g-wheat', 'g-duck', 'g-strawberry', 'g-rabbit', 'g-rainbow',
];

const ROW = 138; // height of one stop on the map, in px
const NODE_X = [21, 79]; // horizontal centre of a stop (left / right), in %

/** The winding path that connects all stops. */
function pathFor(count: number): string {
  let d = '';
  for (let i = 0; i < count; i++) {
    const x = NODE_X[i % 2];
    const y = i * ROW + ROW / 2;
    if (i === 0) d += `M${x} ${y}`;
    else d += ` C${NODE_X[(i - 1) % 2]} ${y - ROW * 0.35}, ${x} ${y - ROW * 0.65}, ${x} ${y}`;
  }
  return d;
}

type Props = {
  progress: Progress;
  onPlay: (id: GameId) => void;
  onToggleSound: () => void;
  onReset: () => void;
};

export function Home({ progress, onPlay, onToggleSound, onReset }: Props) {
  const t = useT();
  const [infoOpen, setInfoOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const total = totalStars(progress);
  const rank = rankIndex(total);
  const nextAt = RANKS[rank + 1];
  const greeting = total === 0 ? t.home.greetFirst : total >= MAX_STARS ? t.home.greetAll : t.home.greetBack;
  const nextText =
    nextAt === undefined
      ? t.home.maxRank
      : fmt(nextAt - total === 1 ? t.home.nextRankOne : t.home.nextRank, { n: nextAt - total, rank: t.ranks[rank + 1] });
  const path = pathFor(games.length);

  return (
    <div className="home">
      <header className="home__top">
        <h1 className="logo">
          <span>{t.app.logo[0]}</span>
          <span>{t.app.logo[1]}</span>
        </h1>
        <div className="home__actions">
          <button
            className="icon-btn"
            onClick={() => {
              // The click of the switch is heard both ways: before the sound goes off, after it comes on.
              if (progress.sound) play('click');
              onToggleSound();
              if (!progress.sound) play('click');
            }}
            aria-label={progress.sound ? t.common.soundOn : t.common.soundOff}
          >
            {progress.sound ? <IconSoundOn /> : <IconSoundOff />}
          </button>
          <button className="icon-btn" onClick={() => (play('tap'), setInfoOpen(true))} aria-label={t.common.info}>
            <IconInfo />
          </button>
        </div>
      </header>

      <section className="hero">
        <div className="hero__bo">
          <Bo mood={total >= MAX_STARS ? 'wow' : 'happy'} size={132} />
        </div>
        <p className="bubble">{greeting}</p>
      </section>

      <section className="rank">
        <Art id={`rank-${rank}`} className="rank__art" />
        <div className="rank__main">
          <div className="rank__row">
            <span className="rank__name">{t.ranks[rank]}</span>
            <span className="rank__stars">
              <Star size={22} /> {total}/{MAX_STARS}
            </span>
          </div>
          <div className="progressbar">
            <div className="progressbar__fill" style={{ width: `${Math.max(6, (total / MAX_STARS) * 100)}%` }} />
          </div>
          <p className="rank__next">{nextText}</p>
        </div>
      </section>

      <h2 className="heading">{t.home.choose}</h2>

      <div className="map" style={{ height: games.length * ROW }}>
        <svg className="map__path" viewBox={`0 0 100 ${games.length * ROW}`} preserveAspectRatio="none" aria-hidden>
          <path className="map__road" d={path} />
          <path className="map__dots" d={path} />
        </svg>
        {games.map((game, i) => (
          <button
            key={game.id}
            className={i % 2 ? 'stop stop--right' : 'stop'}
            style={{ '--c': game.color, top: i * ROW, height: ROW } as CSSProperties}
            onClick={() => (play('tap'), onPlay(game.id))}
          >
            <span className="stop__node">
              <span className="node">
                <Art id={`icon-${game.id}`} />
              </span>
            </span>
            <span className="stop__label">
              {i === 0 && total === 0 && <span className="stop__badge">{t.home.startHere}</span>}
              <span className="stop__title">{t.games[game.id].title}</span>
              <span className="stop__short">{t.games[game.id].short}</span>
              <Stars n={progress.stars[game.id] ?? 0} />
            </span>
          </button>
        ))}
      </div>

      <section className="garden">
        <h2 className="heading heading--dark">{t.home.garden}</h2>
        <p className="garden__hint">{t.home.gardenHint}</p>
        <div className="garden__grid">
          {GARDEN.map((id, i) => (
            <span key={id} className={i < total ? 'garden__item garden__item--on' : 'garden__item'}>
              {i < total && <Art id={id} />}
            </span>
          ))}
        </div>
      </section>

      {infoOpen && (
        <div className="modal" onClick={() => setInfoOpen(false)}>
          <div className="modal__box" onClick={(e) => e.stopPropagation()}>
            <h2>{t.parents.title}</h2>
            {t.parents.body.map((line) => (
              <p key={line}>{line}</p>
            ))}
            {confirmReset ? (
              <>
                <p className="modal__warn">{t.parents.resetConfirm}</p>
                <div className="btn-row">
                  <button
                    className="btn btn--coral"
                    onClick={() => {
                      onReset();
                      setConfirmReset(false);
                      setInfoOpen(false);
                    }}
                  >
                    {t.parents.resetYes}
                  </button>
                  <button className="btn btn--ghost" onClick={() => setConfirmReset(false)}>
                    {t.parents.resetNo}
                  </button>
                </div>
              </>
            ) : (
              <div className="btn-row">
                <button className="btn btn--blue" onClick={() => setInfoOpen(false)}>
                  {t.common.close}
                </button>
                {total > 0 && (
                  <button className="btn btn--ghost" onClick={() => (play('hmm'), setConfirmReset(true))}>
                    {t.parents.reset}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
