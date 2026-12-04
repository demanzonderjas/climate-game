import { useMemo, useState } from 'react';
import { Art, artUrl } from '../../components/Art';
import { fmt } from '../../i18n';
import { play } from '../../lib/sound';
import type { ChainText } from './plastic';
import { usePlasticDrag } from './plasticDrag';
import './plastic.css';

// Who eats whom (job 4), in Lani's lab: build the food chain from the bottom up, plankton, small fish, big fish,
// pelican, by dragging each animal onto its step. Then the plastic crumbs go up it: one plankton swallowed a
// crumb; a small fish eats a few plankton, and all their crumbs are in it now. How many? Then the big fish,
// then the pelican. The crumbs do not go away: they add up at every step.
//
// The sums grow with the child's age: doubling for the youngest, times tables for the oldest.

type Props = { grade: number; text: ChainText; onDone: (ok: boolean) => void };
type Who = 'plankton' | 'small' | 'big' | 'pelican';

const ORDER: Who[] = ['plankton', 'small', 'big', 'pelican'];
const ART: Record<Who, string> = { plankton: 'plankton', small: 'vis-zij', big: 'grote-vis', pelican: 'pelikaan' };
/** How many of the step below each one eats, by grade. */
const EATS = [
  [2, 2, 2],
  [2, 2, 2],
  [3, 2, 2],
  [4, 3, 2],
  [5, 4, 3],
];

export function FoodChain({ grade, text, onDone }: Props) {
  const eats = EATS[Math.max(0, Math.min(EATS.length - 1, grade))];
  // Crumbs in one of each: one in a plankton, then times what it eats.
  const crumbs = useMemo(() => ORDER.map((_, k) => eats.slice(0, k).reduce((a, b) => a * b, 1)), [eats]);
  const tray = useMemo<Who[]>(() => ['big', 'plankton', 'pelican', 'small'], []);
  const [placed, setPlaced] = useState<Who[]>([]);
  const [phase, setPhase] = useState<'build' | 'crumbs' | 'done'>('build');
  /** Which step's crumbs are worked out (1-3); the ones below it are known. */
  const [level, setLevel] = useState(1);
  const [say, setSay] = useState(text.build);
  const [bad, setBad] = useState(false);
  const [shake, setShake] = useState<string | null>(null);

  const wrong = (key: string, line: string) => {
    play('hmm');
    setBad(true);
    setShake(key);
    setSay(line);
    window.setTimeout(() => setShake(null), 400);
  };

  const put = (who: Who, slot: number) => {
    if (phase !== 'build' || placed.includes(who)) return;
    // Built from the bottom up: the next free step.
    if (slot !== placed.length || ORDER[slot] !== who) return wrong(who, placed.length ? text.wrong : text.first);
    play(who === 'pelican' ? 'flap' : 'plop');
    setBad(false);
    const next = [...placed, who];
    setPlaced(next);
    if (next.length === ORDER.length) {
      play('good', { at: 0.2 });
      setSay(`${text.built} ${ask(1)}`);
      setPhase('crumbs');
    } else setSay(text.build);
  };
  const { ghost, over, grab } = usePlasticDrag({
    onDrop: (id, to) => to.startsWith('slot') && put(id as Who, Number(to.slice(4))),
    onTap: (id) => put(id as Who, placed.length),
  });

  const ask = (k: number) => fmt(text.eats, { a: text.names[ORDER[k]], n: eats[k - 1], b: text.names[ORDER[k - 1]], m: crumbs[k - 1] });

  const choices = useMemo(() => {
    const right = crumbs[level];
    const step = crumbs[level - 1];
    const set = new Set([right, right + step, Math.max(1, right - step)]);
    if (set.size < 3) set.add(right + step * 2);
    return [...set].sort((a, b) => a - b);
  }, [crumbs, level]);

  const answer = (n: number) => {
    if (n !== crumbs[level]) return wrong(`n${n}`, `${text.sumWrong} ${ask(level)}`);
    play('coin');
    setBad(false);
    if (level >= ORDER.length - 1) {
      play('win', { at: 0.2 });
      setSay(`${fmt(text.sumRight, { n })} ${text.done}`);
      setPhase('done');
      setLevel(ORDER.length);
      return;
    }
    setSay(`${fmt(text.sumRight, { n })} ${ask(level + 1)}`);
    setLevel(level + 1);
  };

  /** The crumbs in an animal on the chain: dots, and the number once there are many. */
  const dots = (k: number) => {
    const known = phase !== 'build' && k < level;
    if (!known) return null;
    const n = crumbs[k];
    return (
      <span className="fc__crumbs">
        {Array.from({ length: Math.min(n, 12) }, (_, i) => (
          <i key={i} style={{ left: `${10 + ((i * 37) % 80)}%`, top: `${15 + ((i * 23) % 70)}%`, transform: `rotate(${i * 40}deg)` }} />
        ))}
        {n > 1 && <b>{n}</b>}
      </span>
    );
  };

  return (
    <div className={phase === 'done' ? 'sci pk fc is-done' : 'sci pk fc'} style={{ backgroundImage: `url(${artUrl('kruimel-lab')})` }}>
      <header className="cp__head">
        <h2>{text.title}</h2>
        <button className="icon-btn" onClick={() => onDone(phase === 'done')} aria-label={text.back}>
          ✕
        </button>
      </header>
      <p className={bad ? 'cp__say is-bad' : 'cp__say'} key={say}>
        {say}
      </p>
      <div className="fc__room">
        <div className="fc__ladder">
          {ORDER.map((_, k) => k)
            .reverse()
            .map((k) => {
              const who = placed[k];
              const next = phase === 'build' && k === placed.length;
              const eating = phase === 'crumbs' && k === level;
              return (
                <div
                  key={k}
                  data-drop={`slot${k}`}
                  className={['fc__step', next && 'is-next', over === `slot${k}` && 'is-over', eating && 'is-eating'].filter(Boolean).join(' ')}
                  style={{ '--k': k } as React.CSSProperties}
                >
                  {who ? (
                    <span className="fc__who" data-who={who}>
                      <Art id={ART[who]} />
                      {dots(k)}
                    </span>
                  ) : (
                    <span className="fc__empty">{k + 1}</span>
                  )}
                  {phase === 'crumbs' && k === level && (
                    <span className="fc__eats">
                      <b>{eats[k - 1]} ×</b>
                      <Art id={ART[ORDER[k - 1]]} />
                    </span>
                  )}
                </div>
              );
            })}
        </div>
        {phase === 'build' && (
          <div className="fc__tray">
            {tray
              .filter((w) => !placed.includes(w))
              .map((w) => (
                <div
                  key={w}
                  className={['fc__card', shake === w && 'is-shake', ghost?.id === w && 'is-away'].filter(Boolean).join(' ')}
                  data-who={w}
                  onPointerDown={grab(w)}
                >
                  <Art id={ART[w]} />
                  <span>{text.names[w]}</span>
                </div>
              ))}
          </div>
        )}
      </div>
      {phase === 'crumbs' && (
        <div className="sr__choices">
          {choices.map((n) => (
            <button key={n} className={shake === `n${n}` ? 'sr__choice is-shake' : 'sr__choice'} onClick={() => answer(n)}>
              {n}
            </button>
          ))}
        </div>
      )}
      {ghost && (
        <div className="pk__ghost" style={{ left: ghost.x, top: ghost.y }}>
          <Art id={ART[ghost.id as Who]} />
        </div>
      )}
      {phase === 'done' && (
        <button className="btn btn--big btn--green btn--pulse sci__go" onClick={() => onDone(true)}>
          {text.back}
        </button>
      )}
    </div>
  );
}
