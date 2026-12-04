import '../world/css/game.css';
import './GameShell.css';
import { useMemo, useState, type CSSProperties } from 'react';
import type { GameDef, GameResult } from '../games/types';
import { useT } from '../i18n';
import { play } from '../lib/sound';
import { pick } from '../lib/util';
import { Art } from './Art';
import { Bo } from './Bo';
import { IconClose } from './Icons';
import { Stars } from './Stars';

type Props = {
  game: GameDef;
  best: number;
  onExit: () => void;
  onResult: (stars: number) => void;
};

const CONFETTI_COLORS = ['#ffd23f', '#3fbf63', '#2f9bff', '#ff7f3f', '#ff6f91', '#ffffff'];

function Confetti() {
  const pieces = useMemo(
    () =>
      Array.from({ length: 28 }, (_, i) => ({
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        left: Math.random() * 100,
        delay: Math.random() * 0.9,
        duration: 1.9 + Math.random() * 1.6,
        round: i % 3 === 0,
      })),
    [],
  );
  return (
    <div className="confetti" aria-hidden>
      {pieces.map((p, i) => (
        <span
          key={i}
          style={{
            left: `${p.left}%`,
            background: p.color,
            borderRadius: p.round ? '50%' : 3,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.duration}s`,
          }}
        />
      ))}
    </div>
  );
}

/** Wraps every mini-game with the same intro, top bar and result screen. */
export function GameShell({ game, best, onExit, onResult }: Props) {
  const t = useT();
  const text = t.games[game.id];
  const [phase, setPhase] = useState<'intro' | 'play' | 'result'>('intro');
  const [result, setResult] = useState<GameResult | null>(null);
  const [round, setRound] = useState(0);
  // A new fact for every round.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const fact = useMemo(() => pick(text.facts), [round, text]);
  const Game = game.component;

  function start() {
    play('tap');
    setRound((r) => r + 1);
    setPhase('play');
  }

  function finish(r: GameResult) {
    setResult(r);
    setPhase('result');
    onResult(r.stars);
    play(r.stars > 0 ? 'win' : 'tap');
  }

  return (
    <div className="game" style={{ '--c': game.color } as CSSProperties}>
      <header className="game__bar">
        <button className="icon-btn" onClick={onExit} aria-label={t.common.stop}>
          <IconClose />
        </button>
        <h1 className="game__title">{text.title}</h1>
        <span className="game__bar-spacer" />
      </header>

      {phase === 'intro' && (
        <div className="panel">
          <div className="sign">
            <div className="sign__art">
              <Art id={`icon-${game.id}`} />
            </div>
            <h2 className="ribbon">{text.title}</h2>
            <p className="sign__short">{text.short}</p>
            <ol className="steps">
              {text.how.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ol>
            {best > 0 && (
              <p className="sign__best">
                {t.common.best}: <Stars n={best} />
              </p>
            )}
          </div>
          <button className="btn btn--big btn--green btn--pulse" onClick={start}>
            {t.common.start}
          </button>
        </div>
      )}

      {phase === 'play' && (
        <div className="game__stage">
          <Game key={round} onFinish={finish} />
        </div>
      )}

      {phase === 'result' && result && (
        <div className="panel">
          {result.stars === 3 && <Confetti />}
          <div className="sign sign--result">
            <div className="sign__art sign__art--bo">
              {result.stars > 0 && <span className="burst" />}
              <Bo mood={result.stars === 3 ? 'wow' : 'happy'} size={150} />
            </div>
            <Stars n={result.stars} big />
            <h2 className="ribbon">{t.result.titles[result.stars]}</h2>
            <p className="sign__score">{result.scoreText}</p>
            <p className="sign__short">{t.result.subtitles[result.stars]}</p>
          </div>
          <div className="fact">
            <Art id="lamp" />
            <div>
              <h3>{t.common.didYouKnow}</h3>
              <p>{fact}</p>
            </div>
          </div>
          <div className="fact fact--tip">
            <Art id="g-sprout" />
            <div>
              <h3>{t.common.tryIt}</h3>
              <p>{text.tip}</p>
            </div>
          </div>
          <div className="btn-row">
            <button className="btn btn--green" onClick={start}>
              {t.common.again}
            </button>
            <button className="btn btn--blue" onClick={onExit}>
              {t.common.back}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
