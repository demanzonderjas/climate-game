import '../world/css/chip.css';
import '../world/css/feedback.css';
import './Sorting.css';
import { useMemo, useRef, useState, type PointerEvent } from 'react';
import { fmt, useT, type Strings } from '../i18n';
import { play } from '../lib/sound';
import { shuffle, starsFor, useTimers } from '../lib/util';
import { Art } from '../components/Art';
import { IconCheck } from '../components/Icons';
import type { GameProps } from './types';

const BINS = ['gft', 'paper', 'pmd', 'rest'] as const;
type Bin = (typeof BINS)[number];
type ItemId = keyof Strings['sorting']['items'];

// Pictures: public/art/<id>.webp for items and bin-<bin>.webp for bins.
const ITEMS: { id: ItemId; bin: Bin }[] = [
  { id: 'banana', bin: 'gft' },
  { id: 'apple', bin: 'gft' },
  { id: 'leaves', bin: 'gft' },
  { id: 'eggshell', bin: 'gft' },
  { id: 'carrot', bin: 'gft' },
  { id: 'flowers', bin: 'gft' },
  { id: 'newspaper', bin: 'paper' },
  { id: 'box', bin: 'paper' },
  { id: 'envelope', bin: 'paper' },
  { id: 'drawing', bin: 'paper' },
  { id: 'notebook', bin: 'paper' },
  { id: 'bottle', bin: 'pmd' },
  { id: 'can', bin: 'pmd' },
  { id: 'juice', bin: 'pmd' },
  { id: 'bag', bin: 'pmd' },
  { id: 'toothbrush', bin: 'rest' },
  { id: 'mug', bin: 'rest' },
  { id: 'pen', bin: 'rest' },
  { id: 'plaster', bin: 'rest' },
  { id: 'sponge', bin: 'rest' },
  { id: 'balloon', bin: 'rest' },
];

const ROUND = 12;

export function Sorting({ onFinish }: GameProps) {
  const t = useT();
  const after = useTimers();
  const items = useMemo(() => shuffle(ITEMS).slice(0, ROUND), []);
  const [index, setIndex] = useState(0);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string; bin: Bin } | null>(null);
  const [drag, setDrag] = useState<{ x: number; y: number } | null>(null);
  const [hover, setHover] = useState<Bin | null>(null);
  const correct = useRef(0);
  const dragStart = useRef<{ x: number; y: number } | null>(null);
  const binEls = useRef<Partial<Record<Bin, HTMLButtonElement | null>>>({});

  const item = items[index];

  function choose(bin: Bin) {
    if (feedback) return;
    const ok = bin === item.bin;
    if (ok) correct.current += 1;
    // Into the right bin it lands with a clang.
    if (ok) play('clang', { vol: 0.5 });
    play(ok ? 'good' : 'bad', { at: ok ? 0.15 : 0 });
    setFeedback({
      ok,
      bin: item.bin,
      text: ok
        ? t.common.correct
        : fmt(t.sorting.wrong, { bin: t.sorting.bins[item.bin] }),
    });
    after(
      () => {
        if (index + 1 >= items.length) {
          onFinish({
            stars: starsFor(correct.current, [5, 8, 11]),
            scoreText: fmt(t.sorting.score, { n: correct.current, total: items.length }),
          });
        } else {
          setFeedback(null);
          setIndex(index + 1);
        }
      },
      ok ? 750 : 2200,
    );
  }

  function binAt(x: number, y: number): Bin | null {
    for (const bin of BINS) {
      const rect = binEls.current[bin]?.getBoundingClientRect();
      if (rect && x >= rect.left && x <= rect.right && y >= rect.top - 20 && y <= rect.bottom) return bin;
    }
    return null;
  }

  function onPointerDown(e: PointerEvent<HTMLDivElement>) {
    if (feedback) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStart.current = { x: e.clientX, y: e.clientY };
    setDrag({ x: 0, y: 0 });
  }

  function onPointerMove(e: PointerEvent<HTMLDivElement>) {
    if (!dragStart.current) return;
    setDrag({ x: e.clientX - dragStart.current.x, y: e.clientY - dragStart.current.y });
    setHover(binAt(e.clientX, e.clientY));
  }

  function onPointerUp(e: PointerEvent<HTMLDivElement>) {
    if (!dragStart.current) return;
    dragStart.current = null;
    const bin = binAt(e.clientX, e.clientY);
    setDrag(null);
    setHover(null);
    if (bin) choose(bin);
  }

  return (
    <div className="sorting">
      <div className="hud">
        <span className="chip">{fmt(t.sorting.progress, { n: index + 1, total: items.length })}</span>
        <span className="chip chip--good">
          <IconCheck size={16} /> {correct.current}
        </span>
      </div>

      <div className="sorting__table">
        <div
          key={item.id}
          className={`sorting__item${drag ? ' is-dragging' : ''}${feedback ? (feedback.ok ? ' is-ok' : ' is-wrong') : ''}`}
          style={drag ? { transform: `translate(${drag.x}px, ${drag.y}px) scale(1.08)` } : undefined}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          <Art id={item.id} className="sorting__art" />
        </div>
        <p className="sorting__name">{t.sorting.items[item.id]}</p>
        <p className={`feedback${feedback ? (feedback.ok ? ' feedback--ok' : ' feedback--wrong') : ''}`}>
          {feedback?.text ?? ' '}
        </p>
      </div>

      <div className="bins">
        {BINS.map((bin) => (
          <button
            key={bin}
            ref={(el) => {
              binEls.current[bin] = el;
            }}
            className={`bin bin--${bin}${hover === bin ? ' is-hover' : ''}${
              feedback && feedback.bin === bin ? ' is-target' : ''
            }`}
            onClick={() => choose(bin)}
          >
            <Art id={`bin-${bin}`} className="bin__art" />
            <span className="bin__label">{t.sorting.bins[bin]}</span>
            <span className="bin__hint">{t.sorting.binHints[bin]}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
