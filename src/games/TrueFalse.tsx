import '../world/css/chip.css';
import '../world/css/feedback.css';
import '../world/css/quiz.css';
import { useMemo, useRef, useState, type PointerEvent } from 'react';
import { fmt, useT, type Strings } from '../i18n';
import { play } from '../lib/sound';
import { shuffle, starsFor } from '../lib/util';
import { IconCheck, IconClose } from '../components/Icons';
import type { GameProps } from './types';

type ItemId = keyof Strings['quiz']['items'];

// The statements themselves live in the language files; this is the answer key.
export const ANSWERS: Record<ItemId, boolean> = {
  weather: false,
  warmer: true,
  trees: true,
  invisible: false,
  solar: true,
  coldDay: false,
  car: true,
  ice: true,
  adults: false,
  greenhouse: false,
  windmill: true,
  lamp: false,
  meat: true,
  sea: true,
  repair: true,
  ozone: false,
  cows: true,
  plane: false,
  shower: true,
  bikeVsCar: true,
};

const ROUND = 8;
const SWIPE_DISTANCE = 80;

export function TrueFalse({ onFinish }: GameProps) {
  const t = useT();
  const ids = useMemo(() => shuffle(Object.keys(ANSWERS) as ItemId[]).slice(0, ROUND), []);
  const [index, setIndex] = useState(0);
  const [answered, setAnswered] = useState<{ ok: boolean } | null>(null);
  const [dx, setDx] = useState(0);
  const startX = useRef<number | null>(null);
  const correct = useRef(0);

  const id = ids[index];
  const item = t.quiz.items[id];

  function answer(value: boolean) {
    if (answered) return;
    const ok = value === ANSWERS[id];
    if (ok) correct.current += 1;
    play(ok ? 'good' : 'bad');
    setAnswered({ ok });
    setDx(0);
  }

  function next() {
    play('tap');
    if (index + 1 >= ids.length) {
      onFinish({
        stars: starsFor(correct.current, [3, 5, 7]),
        scoreText: fmt(t.quiz.score, { n: correct.current, total: ids.length }),
      });
      return;
    }
    setAnswered(null);
    setIndex(index + 1);
  }

  function onPointerDown(e: PointerEvent<HTMLDivElement>) {
    if (answered) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    startX.current = e.clientX;
  }

  function onPointerMove(e: PointerEvent<HTMLDivElement>) {
    if (startX.current === null) return;
    setDx(e.clientX - startX.current);
  }

  function onPointerUp() {
    if (startX.current === null) return;
    startX.current = null;
    if (Math.abs(dx) >= SWIPE_DISTANCE) {
      // The card is swept aside.
      play('page', { vol: 0.6 });
      answer(dx > 0);
    } else setDx(0);
  }

  const lean = Math.max(-1, Math.min(1, dx / SWIPE_DISTANCE));

  return (
    <div className="quiz">
      <div className="hud">
        <span className="chip">{fmt(t.quiz.progress, { n: index + 1, total: ids.length })}</span>
        <span className="chip chip--good">
          <IconCheck size={16} /> {correct.current}
        </span>
      </div>

      <div className="quiz__area">
        <div
          key={id}
          className={`quiz__card${answered ? (answered.ok ? ' is-ok' : ' is-wrong') : ''}${
            startX.current !== null ? ' is-dragging' : ''
          }`}
          style={{ transform: `translateX(${dx}px) rotate(${lean * 7}deg)` }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          {!answered && lean !== 0 && (
            <span className={`quiz__stamp ${lean > 0 ? 'quiz__stamp--true' : 'quiz__stamp--false'}`} style={{ opacity: Math.abs(lean) }}>
              {lean > 0 ? t.quiz.trueLabel : t.quiz.falseLabel}
            </span>
          )}
          <p className="quiz__text">{item.text}</p>
          {answered && (
            <div className="quiz__answer">
              <p className={answered.ok ? 'feedback feedback--ok' : 'feedback feedback--wrong'}>
                {answered.ok ? t.common.correct : t.common.wrong}{' '}
                {ANSWERS[id] ? t.quiz.isTrue : t.quiz.isFalse}
              </p>
              <p className="quiz__explain">{item.explain}</p>
            </div>
          )}
        </div>
      </div>

      {answered ? (
        <div className="btn-row">
          <button className="btn btn--big btn--blue" onClick={next}>
            {t.common.next}
          </button>
        </div>
      ) : (
        <div className="btn-row">
          <button className="btn btn--big btn--coral" onClick={() => answer(false)}>
            <IconClose size={24} /> {t.quiz.falseLabel}
          </button>
          <button className="btn btn--big btn--green" onClick={() => answer(true)}>
            <IconCheck size={24} /> {t.quiz.trueLabel}
          </button>
        </div>
      )}
    </div>
  );
}
