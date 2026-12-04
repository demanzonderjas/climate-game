import { useEffect, useMemo, useRef, useState } from 'react';
import { Art, artUrl } from '../../components/Art';
import { fmt } from '../../i18n';
import { play } from '../../lib/sound';
import type { LineText } from './plastic';
import { usePlasticDrag } from './plasticDrag';
import './plastic.css';

// How long things stay in the sea (job 4), on a time line with a real scale. First the line is one year long:
// where does the banana peel go? Drag it onto the line; it slides to where it really belongs. Then the line
// zooms out to a whole human life, and that year shrinks to a sliver at its start: the tin can. Then it zooms
// out to many lives: the plastic bottle runs off the end of the line, and past the end it is still there, in
// crumbs. No exact numbers: "a few weeks", "tens of years", "hundreds of years". Older children place two
// things on every line.

type Props = { grade: number; text: LineText; onDone: (ok: boolean) => void };
type Thing = 'banana' | 'paper' | 'wood' | 'can' | 'bottle' | 'net';

/** How long each thing stays, roughly (years): from `lo` to `hi`; `hi` Infinity: it never goes, it only gets smaller. */
const STAYS: Record<Thing, { lo: number; hi: number; art: string }> = {
  banana: { lo: 2 / 52, hi: 6 / 52, art: 'banana' },
  paper: { lo: 2 / 52, hi: 8 / 52, art: 'newspaper' },
  wood: { lo: 1, hi: 4, art: 'drijftak' },
  can: { lo: 20, hi: 80, art: 'can' },
  bottle: { lo: 200, hi: Infinity, art: 'bottle' },
  net: { lo: 200, hi: Infinity, art: 'net' },
};
/** How long each line is (years). */
const SCALE = [1, 100, 500];
/** How near counts as a good guess (part of the line). */
const SLACK = 0.12;

export function TimeLine({ grade, text, onDone }: Props) {
  const stages = useMemo<Thing[][]>(() => (grade <= 1 ? [['banana'], ['can'], ['bottle']] : [['banana', 'paper'], ['wood', 'can'], ['bottle', 'net']]), [grade]);
  const [stage, setStage] = useState(0);
  /** Where each placed thing is shown (0-1 on the line): first where it was dropped, then where it belongs. */
  const [at, setAt] = useState<Partial<Record<Thing, number>>>({});
  const [real, setReal] = useState<Thing[]>([]);
  const [picked, setPicked] = useState<Thing | null>(null);
  const [say, setSay] = useState(`${fmt(text.how, { scale: text.scales[0] })}`);
  const [bad, setBad] = useState(false);
  const [done, setDone] = useState(false);
  const line = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  const max = SCALE[stage];
  const mine = stages[stage];
  const left = mine.filter((t) => at[t] === undefined);
  const shown = stages.slice(0, stage + 1).flat();
  const lives = stage === 1 ? 1 : stage === 2 ? SCALE[2] / SCALE[1] : 0;
  /** Where a thing really belongs on this line: the middle of its time, or the end for what never goes. */
  const home = (t: Thing) => {
    const s = STAYS[t];
    return s.hi === Infinity ? 1 : Math.min(1, (s.lo + s.hi) / 2 / max);
  };

  const place = (t: Thing, clientX: number) => {
    if (!mine.includes(t) || at[t] !== undefined || done) return;
    const r = line.current!.getBoundingClientRect();
    const f = Math.max(0, Math.min(1, (clientX - r.left) / r.width));
    const s = STAYS[t];
    const lo = s.lo / max - SLACK;
    const hi = s.hi === Infinity ? 99 : s.hi / max + SLACK;
    const verdict = f < lo ? text.longer : f > hi ? text.shorter : text.close;
    play('plop');
    setPicked(null);
    setAt((a) => ({ ...a, [t]: f }));
    setBad(false);
    // Then it slides to where it belongs, and its time shows.
    timers.current.push(
      window.setTimeout(() => {
        play(f < lo || f > hi ? 'whoosh' : 'good');
        setReal((r2) => [...r2, t]);
        setAt((a) => ({ ...a, [t]: home(t) }));
        const last = mine.every((m) => m === t || at[m] !== undefined);
        const more = s.hi === Infinity ? ` ${text.crumbs}` : '';
        if (!last) return setSay(`${fmt(verdict, { thing: text.things[t], takes: text.takes[t] })}${more}`);
        if (stage < SCALE.length - 1) return setSay(`${fmt(verdict, { thing: text.things[t], takes: text.takes[t] })}${more} ${fmt(text.zoomAsk, { scale: text.scales[stage + 1] })}`);
        play('win', { at: 0.6 });
        setSay(`${fmt(verdict, { thing: text.things[t], takes: text.takes[t] })}${more} ${text.done}`);
        setDone(true);
      }, 700),
    );
  };
  const { ghost, over, grab } = usePlasticDrag({
    onDrop: (id, to, p) => to === 'line' && place(id as Thing, p.x),
    onTap: (id) => {
      setPicked(id as Thing);
      play('tap');
    },
  });

  const zoom = () => {
    play('whoosh');
    setStage(stage + 1);
    setSay(fmt(text.zoom, { scale: text.scales[stage + 1], before: text.scales[stage] }));
  };

  /** A thing's time on the line: a soft band from when it starts to go to when it is gone. */
  const band = (t: Thing) => {
    const s = STAYS[t];
    const a = Math.min(1, s.lo / max);
    const b = s.hi === Infinity ? 1.02 : Math.min(1.02, s.hi / max);
    return { left: `${a * 100}%`, width: `${Math.max(0.6, (b - a) * 100)}%` };
  };

  return (
    <div className={done ? 'sci pk tl is-done' : 'sci pk tl'} style={{ backgroundImage: `url(${artUrl('kruimel-lab')})` }}>
      <header className="cp__head">
        <h2>{text.title}</h2>
        <button className="icon-btn" onClick={() => onDone(done)} aria-label={text.back}>
          ✕
        </button>
      </header>
      <p className={bad ? 'cp__say is-bad' : 'cp__say'} key={say}>
        {say}
      </p>
      <div className="tl__board">
        <div className="tl__scale">{text.scales[stage]}</div>
        <div className="tl__rows">
          {shown.map((t) => (
            <div key={t} className="tl__row">
              {real.includes(t) && <span className={STAYS[t].hi === Infinity ? 'tl__band is-forever' : 'tl__band'} style={band(t)} />}
              {real.includes(t) && STAYS[t].hi === Infinity && (
                <span className="tl__crumbs">
                  {Array.from({ length: 9 }, (_, i) => (
                    <i key={i} style={{ left: `${(i * 13) % 100}%`, top: `${(i * 41) % 90}%`, animationDelay: `${i * 0.08 + 0.6}s` }} />
                  ))}
                </span>
              )}
              {at[t] !== undefined && (
                <span className="tl__thing" style={{ left: `${(real.includes(t) ? home(t) : (at[t] ?? 0)) * 100}%` }}>
                  <Art id={STAYS[t].art} />
                </span>
              )}
            </div>
          ))}
        </div>
        <div
          ref={line}
          data-drop="line"
          className={['tl__line', (over === 'line' || picked) && 'is-over'].filter(Boolean).join(' ')}
          onClick={(e) => picked && place(picked, e.clientX)}
        >
          {text.marks[stage].map((m, i, all) => (
            <span key={m} className="tl__mark" style={{ left: `${(i / (all.length - 1)) * 100}%` }}>
              <b>{m}</b>
            </span>
          ))}
          {/* A human life is as long as this: one on the second line, five side by side on the last. */}
          {stage > 0 &&
            Array.from({ length: lives }, (_, i) => <Art key={i} id="kid-1" className="tl__life" style={{ left: `${((i + 0.5) / lives) * 100}%` }} />)}
        </div>
      </div>
      {!done && left.length > 0 && (
        <div className="tl__tray">
          {left.map((t) => (
            <div key={t} className={['fc__card', picked === t && 'is-picked', ghost?.id === t && 'is-away'].filter(Boolean).join(' ')} onPointerDown={grab(t)}>
              <Art id={STAYS[t].art} />
              <span>{text.things[t]}</span>
            </div>
          ))}
        </div>
      )}
      {!done && left.length === 0 && real.length === shown.length && stage < SCALE.length - 1 && (
        <button className="btn btn--big btn--green btn--pulse sci__go" onClick={zoom}>
          {text.zoomOut}
        </button>
      )}
      {ghost && (
        <div className="pk__ghost" style={{ left: ghost.x, top: ghost.y }}>
          <Art id={STAYS[ghost.id as Thing].art} />
        </div>
      )}
      {done && (
        <button className="btn btn--big btn--green btn--pulse sci__go" onClick={() => onDone(true)}>
          {text.back}
        </button>
      )}
    </div>
  );
}
