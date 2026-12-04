import { useRef, useState } from 'react';
import { Art, artUrl } from '../../components/Art';
import { play } from '../../lib/sound';
import { over, useDrag } from '../sciDrag';
import type { WarmText } from './warm';
import './warm.css';

// The sour-sea test (job 6, warm), predict then test: two jars of sea water on Lani's bench. Drag the colour drop
// into each: the water turns blue (blue is fine, yellow is sour). Then guess: what happens to the right-hand jar
// when air with extra CO2 is pumped through it? Pump both (press the pumps down): the jar with plain air stays
// blue, the jar with CO2 turns green and then yellow. The sea swallows CO2 from the air, and turns a little sour.

type Props = { text: WarmText['sour']; onDone: (ok: boolean) => void; debug?: boolean };

/** Strokes it takes for the CO2 jar to turn yellow, and how many the air jar needs to show it stays blue. */
const SOUR_STROKES = 6;
const AIR_STROKES = 3;

export function WarmSour({ text, onDone, debug }: Props) {
  const [dropped, setDropped] = useState([false, false]);
  const [guess, setGuess] = useState<'stays' | 'turns' | null>(null);
  const [strokes, setStrokes] = useState([0, 0]);
  const [push, setPush] = useState(-1);
  const pushing = useRef(-1);
  const [bubbles, setBubbles] = useState<{ id: number; jar: number; x: number }[]>([]);
  const jars = [useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null)];
  const sour = Math.min(1, strokes[1] / SOUR_STROKES);
  const phase = !dropped.every(Boolean) ? 'drop' : !guess ? 'ask' : strokes[1] < SOUR_STROKES || strokes[0] < AIR_STROKES ? 'pump' : 'seen';

  const { drag, grab } = useDrag<'drop'>((_, x, y) => {
    const k = jars.findIndex((j) => over(j.current, x, y, 20));
    if (k < 0 || dropped[k]) return play('hmm', { vol: 0.5 });
    play('drip');
    play('plop', { at: 0.15 });
    setDropped((d) => d.map((v, i) => v || i === k));
  });
  const aim = drag?.moved ? jars.findIndex((j) => over(j.current, drag.x, drag.y, 20)) : -1;

  const pressed = (k: number) => {
    if (phase !== 'pump') return;
    pushing.current = k;
    setPush(k);
    play('pump');
  };
  const released = (k: number) => {
    if (pushing.current !== k) return;
    pushing.current = -1;
    setPush(-1);
    play('bubble', { vol: 0.6 });
    const id = Date.now();
    setBubbles((b) => [...b.slice(-10), ...[0, 1, 2].map((j) => ({ id: id + j, jar: k, x: 30 + Math.random() * 40 }))]);
    setStrokes((s) => s.map((v, i) => (i === k ? v + 1 : v)));
    if (k === 1 && strokes[1] + 1 === SOUR_STROKES) play('sparkle', { at: 0.3 });
  };

  const say =
    phase === 'drop' ? text.drop
    : phase === 'ask' ? text.ask
    : phase === 'pump' ? (strokes[0] + strokes[1] === 0 ? text.pump : text.pumpMore)
    : `${text.seen} ${guess === 'turns' ? text.guessRight : text.guessWrong} ${text.why}`;

  const jar = (k: number) => (
    <div ref={jars[k]} className={['wm-sour__jar', !dropped[k] && 'is-clear', aim === k && 'is-aim'].filter(Boolean).join(' ')}>
      <Art id="proefpot-blauw" className="wm-sour__blue" />
      {k === 1 && <Art id="proefpot-geel" className="wm-sour__yellow" style={{ opacity: sour }} />}
      {bubbles
        .filter((b) => b.jar === k)
        .map((b) => (
          <i key={b.id} className="wm-sour__bubble" style={{ left: `${b.x}%`, animationDelay: `${(b.id % 3) * 0.15}s` }} />
        ))}
    </div>
  );
  const pump = (k: number) => (
    <Art
      id="luchtpomp"
      className={push === k ? 'wm-sour__pump is-push' : 'wm-sour__pump'}
      label={k ? text.co2 : text.air}
      style={{ opacity: phase === 'pump' || phase === 'seen' ? 1 : 0.6 }}
    />
  );

  return (
    <div className="sci wm wm-sour" style={{ backgroundImage: `url(${artUrl('riflab-warm')})` }}>
      <header className="cp__head">
        <h2>{text.title}</h2>
        <button className="icon-btn" onClick={() => onDone(phase === 'seen')} aria-label={text.back}>
          ✕
        </button>
      </header>
      <p className="cp__say" key={say}>
        {say}
      </p>
      <div className="wm__stage wm-sour__bench">
        {phase === 'drop' && (
          <div className={drag?.moved ? 'wm-sour__drop is-lifted' : 'wm-sour__drop'} onPointerDown={grab('drop')}>
            <Art id="kleurdruppel" />
          </div>
        )}
        {[0, 1].map((k) => (
          <div key={k} className="wm-sour__set">
            <div onPointerDown={() => pressed(k)} onPointerUp={() => released(k)} onPointerLeave={() => released(k)} onPointerCancel={() => released(k)}>
              {pump(k)}
            </div>
            {k === 1 && <Art id="co2-fles" className="wm-sour__bottle" />}
            {jar(k)}
            <span className="wm__tag">{k ? text.co2 : text.air}</span>
          </div>
        ))}
      </div>
      {phase === 'ask' && (
        <div className="wm-sour__guess">
          <button
            className="btn btn--big"
            onClick={() => {
              play('tap');
              setGuess('stays');
            }}
          >
            {text.stays}
          </button>
          <button
            className="btn btn--big"
            onClick={() => {
              play('tap');
              setGuess('turns');
            }}
          >
            {text.turns}
          </button>
        </div>
      )}
      {phase === 'seen' && (
        <button className="btn btn--big btn--green btn--pulse sci__go" onClick={() => onDone(true)}>
          {text.done}
        </button>
      )}
      {drag?.moved && <Art id="kleurdruppel" className="sci__ghost wm__ghost" style={{ left: drag.x, top: drag.y }} />}
      {debug && phase !== 'seen' && (
        <button
          className="btn btn--ghost cp__debug"
          onClick={() => {
            setDropped([true, true]);
            setGuess('turns');
            setStrokes([AIR_STROKES, SOUR_STROKES]);
          }}
        >
          Debug: done
        </button>
      )}
    </div>
  );
}
