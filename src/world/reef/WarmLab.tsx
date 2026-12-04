import { useRef, useState, type ReactNode } from 'react';
import { artUrl } from '../../components/Art';
import { IconCheck } from '../../components/Icons';
import { fmt } from '../../i18n';
import { play } from '../../lib/sound';
import { WARM_LAB, type WarmLabKey, type WarmText } from './warm';
import './warm.css';

// Inside Lani's lab (job 6, warm): one room (riflab-proeven) with every experiment at its own place, tapped where
// it stands: the coral in the aquarium up close, the chart on the wall, the sour-sea jars on the table, the snail on
// the shelf. They go in order: the next one glows with the yellow arrow (ScreenGuide), the ones done carry a big
// green tick and "Klaar", the later ones wait with their number. An experiment that ends comes back here, not out
// on the island. Done ones can be done again.

type State = { done: Record<WarmLabKey, boolean>; next: WarmLabKey | null };
type Props = {
  text: WarmText;
  state: () => State;
  /** The experiment's own screen; `back` when it ends (after the engine heard how). */
  experiment: (k: WarmLabKey, back: () => void) => ReactNode;
  onClose: () => void;
};

/** Where each experiment stands in the picture (riflab-proeven, 1080 × 603), in percent: left, top, width, height. */
const SPOTS: Record<WarmLabKey, [number, number, number, number]> = {
  close: [1, 16, 28, 70],
  chart: [34, 27, 32.5, 35],
  sour: [62.5, 66, 25, 27],
  shell: [80, 48, 18, 19],
};
/** What each one says it ends with (warm.hints), told inside the lab when it was done for the first time. */
const DONE_SAY: Record<WarmLabKey, keyof WarmText['hints']> = { chart: 'chartDone', close: 'closeDone', sour: 'sourDone', shell: 'warmDone' };

export function WarmLab({ text, state, experiment, onClose }: Props) {
  const [open, setOpen] = useState<WarmLabKey | null>(null);
  const [now, setNow] = useState(state);
  const L = text.lab;
  const first = (s: State) => (s.next ? L.pick : L.allDone);
  const [say, setSay] = useState(() => first(now));
  const [shake, setShake] = useState<WarmLabKey | null>(null);
  const before = useRef<State>(now);

  if (open) {
    return experiment(open, () => {
      const s = state();
      setNow(s);
      setOpen(null);
      // Done for the first time: what it taught, and on to the next. Otherwise just back in the room.
      if (s.done[open] && !before.current.done[open]) setSay(`${text.hints[DONE_SAY[open]]}${s.next ? '' : ` ${L.allDone}`}`);
      else setSay(first(s));
    });
  }

  const go = (k: WarmLabKey) => {
    if (!now.done[k] && now.next !== k) {
      play('hmm');
      setShake(k);
      window.setTimeout(() => setShake(null), 450);
      return setSay(fmt(L.later, { name: text.labels[now.next ?? k] }));
    }
    play('door');
    before.current = now;
    setOpen(k);
  };

  return (
    <div className="sci wl">
      <header className="cp__head">
        <h2>{L.title}</h2>
        <button className="icon-btn" onClick={onClose} aria-label={L.back}>
          ✕
        </button>
      </header>
      <p className="cp__say" key={say}>
        {say}
      </p>
      <div className="wl__room" style={{ backgroundImage: `url(${artUrl('riflab-proeven')})` }}>
        {WARM_LAB.map((k, i) => {
          const [x, y, w, h] = SPOTS[k];
          const done = now.done[k];
          const next = now.next === k;
          const cls = ['wl__spot', done && 'is-done', next && 'is-next', !done && !next && 'is-later', shake === k && 'is-shake'].filter(Boolean).join(' ');
          return (
            <button
              key={k}
              className={cls}
              style={{ left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%` }}
              onClick={() => go(k)}
              data-use={next ? k : undefined}
              aria-label={`${i + 1}. ${text.labels[k]}${done ? `: ${L.done}` : ''}`}
            >
              {done && (
                <span className="wl__tick" aria-hidden>
                  <IconCheck />
                </span>
              )}
              <span className="wl__tag">
                <b className="wl__num">{done ? <IconCheck /> : i + 1}</b>
                {text.labels[k]}
                {done && <em>{L.done}</em>}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
