import { useMemo, useState } from 'react';
import { Art } from '../../components/Art';
import { fmt } from '../../i18n';
import { play } from '../../lib/sound';
import type { CoastRootsSpec, CoastText } from './coast';
import './coast.css';

// Hide and seek between the mangrove roots (job 8): at high tide you look under the water of the creek, among the
// stilt roots of the mangroves you planted. Young fish hide there, each behind a root, peeking out now and then.
// Tap every one. Big fish cannot get in between the roots, so the young ones are safe here until they are big
// enough for the reef. One of them is a young reef shark: even sharks grow up in the mangroves.
//
// Only the fish itself counts when tapped (its body, not the water around it); the roots in front let taps through.

type Props = { spec: CoastRootsSpec; text: CoastText['roots']; onDone: (ok: boolean) => void };

/** How wide each fish is drawn (part of the scene's width). */
const WIDE: Record<string, number> = { 'jonge-vis': 0.085, 'jonge-baars': 0.075, rifhaai: 0.15, 'vis-zij': 0.07 };

function seeded(n: number) {
  let a = n * 9301 + 49297;
  return () => {
    a = (a * 9301 + 49297) % 233280;
    return a / 233280;
  };
}

type Hider = { art: string; x: number; y: number; w: number; flip: boolean; peek: number; delay: number; root: { x: number; y: number; w: number; flip: boolean } };

export function CoastRoots({ spec, text, onDone }: Props) {
  const hiders = useMemo<Hider[]>(() => {
    const rnd = seeded(spec.seed + 7);
    const arts = [...spec.fish].sort(() => rnd() - 0.5);
    const n = arts.length;
    return arts.map((art, i) => {
      const w = WIDE[art] ?? 0.08;
      const x = 0.07 + ((i + 0.2 + rnd() * 0.6) / n) * 0.86;
      const y = 0.38 + rnd() * 0.46;
      const flip = rnd() < 0.5;
      // A cluster of roots in front, a little to the side the fish faces away from: its head peeks out.
      const side = flip ? 1 : -1;
      return { art, x, y, w, flip, peek: 4 + rnd() * 3, delay: -rnd() * 5, root: { x: x + side * w * 0.4, y: y + 0.01, w: w * 1.05 + 0.025, flip: rnd() < 0.5 } };
    });
  }, [spec]);
  const [found, setFound] = useState<boolean[]>(() => hiders.map(() => false));
  const [say, setSay] = useState(text.how);
  const n = found.filter(Boolean).length;
  const all = n >= hiders.length;

  const tapFish = (i: number) => {
    if (found[i]) return;
    const next = found.map((f, k) => f || k === i);
    setFound(next);
    play('sparkle');
    play('bubble', { at: 0.1, vol: 0.5 });
    const m = next.filter(Boolean).length;
    if (m >= hiders.length) {
      play('win', { at: 0.3 });
      setSay(text.done);
    } else if (hiders[i].art === 'rifhaai') setSay(text.shark);
    else setSay(fmt(text.found, { n: m, of: hiders.length }));
  };

  return (
    <div className="sci sci--roots">
      <header className="cp__head">
        <h2>{text.title}</h2>
        <button className="icon-btn" onClick={() => onDone(all)} aria-label={text.back}>
          ✕
        </button>
      </header>
      <p className="cp__say" key={say}>
        {say}
      </p>
      <div className="coast__stage coast__stage--roots" onClick={() => play('bubble', { vol: 0.3 })}>
        <Art id="mangrove-wortels" className="coast__scene" />
        {hiders.map((f, i) => (
          <button
            key={`f${i}`}
            className={`coast__fish${f.flip ? ' is-flip' : ''}${found[i] ? ' is-found' : ''}`}
            style={{ left: `${f.x * 100}%`, top: `${f.y * 100}%`, width: `${f.w * 80}%`, aspectRatio: '2.4', ['--peek' as string]: `${f.peek}s`, ['--delay' as string]: `${f.delay}s` }}
            onClick={(e) => {
              e.stopPropagation();
              tapFish(i);
            }}
            aria-label={text.how}
          >
            <Art id={f.art} />
          </button>
        ))}
        {hiders.map((f, i) => (
          <Art
            key={`r${i}`}
            id="wortel-boog"
            className="coast__root"
            style={{ left: `${f.root.x * 100}%`, top: `${f.root.y * 100}%`, width: `${f.root.w * 100}%`, transform: `translate(-50%, -50%)${f.root.flip ? ' scaleX(-1)' : ''}` }}
          />
        ))}
        <span className="coast__count">
          {n} / {hiders.length}
        </span>
      </div>
      {all && (
        <button className="btn btn--big btn--green btn--pulse sci__go" onClick={() => onDone(true)}>
          {text.back}
        </button>
      )}
    </div>
  );
}
