import { useRef, useState } from 'react';
import { Art } from '../components/Art';
import { useT } from '../i18n';
import { isles as NL } from '../i18n/nl-isles';
import { play } from '../lib/sound';
import type { GlassSpec } from './ice';
import { over, useDrag, useRun } from './sciDrag';

// The ice cube test in IJseiland's experiment hut: does melting ice make the sea rise?
//
// Round 0, the glasses: the "sea" is a glass of water, the "land" a glass with a big stone in it that sticks
// out above the water. Drag an ice cube into the sea (it floats) and one onto the stone (it lies on the land).
// Tap each glass to mark where the water is, guess in which glass it will go up, and switch on the lamp.
// The floating cube melts and the sea stays where it was; the cube on the stone runs off into the water and
// the land glass goes up.
// Round 1, the map: a glacier on land and a floe in the sea. Which one makes the sea rise?

type Props = { spec: GlassSpec; onDone: (rounds: number) => void; debug?: boolean };
type Glass = 'sea' | 'land';
type Step = 'place' | 'mark' | 'guess' | 'lamp' | 'watch' | 'done' | 'map' | 'mapDone';

/** Where the water stands in each glass (part of its height), before; and how much the land glass gains. */
const WATER = 0.42;
const FLOAT_UP = 0.04;
/** Stays below the top of the stone, so the land never ends up under water. */
const LAND_UP = 0.1;
const MELT = 5;

export function Glass({ spec, onDone, debug }: Props) {
  const t = useT();
  const g = (t.isles.ijs.ice ?? NL.ijs.ice!).glass;
  const [step, setStep] = useState<Step>(spec.round >= 1 ? 'map' : 'place');
  const [say, setSay] = useState(spec.round >= 1 ? g.map : g.place);
  const [bad, setBad] = useState(false);
  /** Rounds done, counted from the very start of the test. */
  const [rounds, setRounds] = useState(spec.round);
  const [cubes, setCubes] = useState<Record<Glass, boolean>>({ sea: false, land: false });
  const [marks, setMarks] = useState<Record<Glass, boolean>>({ sea: false, land: false });
  const [shake, setShake] = useState<string | null>(null);
  const els = useRef<Record<Glass, HTMLDivElement | null>>({ sea: null, land: null });
  const placed = cubes.sea ? (cubes.land ? 2 : 1) : cubes.land ? 1 : 0;

  const put = (into: Glass) => {
    if (cubes[into]) {
      // This glass has its cube: say so, instead of the cube just going back to the tray.
      play('tap');
      setShake(into);
      setSay(g.taken);
      window.setTimeout(() => setShake(null), 450);
      return;
    }
    // Into the water it plops; on the stone it only clinks.
    play('ice-clink');
    if (into === 'sea') play('plop', { vol: 0.5 });
    const next = { ...cubes, [into]: true };
    setCubes(next);
    if (next.sea && next.land) {
      setStep('mark');
      setSay(g.mark);
    } else setSay(g.place);
  };
  /** The cubes in the tray: either goes in either glass. */
  const { drag, grab, chosen, setChosen } = useDrag<number>((_, x, y) => {
    const into = (['sea', 'land'] as Glass[]).find((k) => over(els.current[k], x, y));
    if (into) put(into);
  });

  const q = useRun(step === 'watch', MELT, () => {
    play('drip');
    play('win', { at: 0.15 });
    setStep('done');
    setSay(g.done.join(' '));
    setRounds((r) => Math.max(r, 1));
  });
  const melted = step === 'done' ? 1 : step === 'watch' ? q : 0;
  /** The water in a glass, as a part of its height. */
  const level = (k: Glass) => WATER + (cubes[k] && k === 'sea' ? FLOAT_UP : 0) + (k === 'land' ? melted * LAND_UP : 0);
  const markAt = (k: Glass) => WATER + (k === 'sea' ? FLOAT_UP : 0);

  const tapGlass = (k: Glass) => {
    if (step === 'place' && chosen !== null) {
      setChosen(null);
      return put(k);
    }
    if (step === 'mark' && !marks[k]) {
      play('write');
      const next = { ...marks, [k]: true };
      setMarks(next);
      if (next.sea && next.land) {
        setStep('guess');
        setSay(g.guess);
      }
      return;
    }
    if (step === 'guess') {
      const right = k === 'land';
      play(right ? 'good' : 'tap');
      setBad(!right);
      setSay(`${right ? g.right : g.wrong} ${g.lamp}`);
      setStep('lamp');
    }
  };

  const pickMap = (k: 'glacier' | 'floe') => {
    if (step !== 'map') return;
    if (k === 'floe') {
      play('bad');
      setBad(true);
      setShake(k);
      setSay(g.mapWrong);
      window.setTimeout(() => setShake(null), 450);
      return;
    }
    play('win');
    setBad(false);
    setStep('mapDone');
    setSay(`${g.mapRight} ${g.mapDone.join(' ')}`);
    setRounds(2);
  };

  const cube = (k: Glass) => {
    const m = melted;
    if (!cubes[k] || m >= 1) return null;
    // Floating, the cube sits low in the water; on the stone it rests on top (it is drawn inside the stone's
    // box, so it always lands on it). Melting, it gets smaller.
    const s = 1 - m * 0.85;
    const bottom = k === 'sea' ? `${(level('sea') - 0.17) * 100}%` : '90%';
    return (
      <span className={k === 'land' ? 'gl__cube gl__cube--land' : 'gl__cube'} style={{ bottom, transform: `translateX(-50%) scale(${s})` }}>
        <Art id="ijsblok" />
      </span>
    );
  };

  const glasses = step !== 'map' && step !== 'mapDone';
  return (
    <div className="sci sci--hut">
      <header className="cp__head">
        <h2>{g.title}</h2>
        <button className="icon-btn" onClick={() => onDone(rounds)} aria-label={g.back}>
          ✕
        </button>
      </header>
      <p className={bad ? 'cp__say is-bad' : 'cp__say'} key={say}>
        {say}
      </p>

      {glasses && (
        <div className="gl__bench">
          {(step === 'watch' || step === 'done') && (
            <div className="gl__lamp">
              <Art id="warmtelamp" />
            </div>
          )}
          {(['sea', 'land'] as Glass[]).map((k) => (
            <div key={k} className="gl__stand">
              <div
                ref={(el) => {
                  els.current[k] = el;
                }}
                className={['gl__glass', shake === k && 'is-shake', ((step === 'place' && !cubes[k] && chosen !== null) || (step === 'mark' && !marks[k]) || step === 'guess') && 'is-open'].filter(Boolean).join(' ')}
                onClick={() => tapGlass(k)}
              >
                <i className="gl__water" style={{ height: `${level(k) * 100}%` }} />
                {k === 'land' && (
                  <span className="gl__stone">
                    <Art id="steen" />
                    {/* Melt water running off the stone into the glass. */}
                    {step === 'watch' && <i className="gl__trickle" />}
                    {cube('land')}
                  </span>
                )}
                {k === 'sea' && cube('sea')}
                {marks[k] && <i className="gl__mark" style={{ bottom: `${markAt(k) * 100}%` }} />}
              </div>
              <span className="gl__name">{k === 'sea' ? g.sea : g.land}</span>
            </div>
          ))}
        </div>
      )}

      {step === 'place' && (
        <div className="gl__tray">
          {[0, 1].map((i) =>
            i < placed ? (
              <span key={i} className="gl__chip is-gone" />
            ) : (
              <button
                key={i}
                className={['gl__chip', drag?.item === i && drag.moved && 'is-lifted', chosen === i && 'is-chosen'].filter(Boolean).join(' ')}
                onPointerDown={grab(i)}
                style={{ touchAction: 'none' }}
              >
                <Art id="ijsblok" />
              </button>
            ),
          )}
        </div>
      )}

      {!glasses && (
        <div className="gl__map">
          <svg viewBox="0 0 400 260" className="gl__mapsvg" aria-hidden>
            <rect width="400" height="260" fill="#5fb3e4" />
            <path d="M330 70 q10 -4 20 0 M300 120 q10 -4 20 0 M350 170 q10 -4 20 0" stroke="#bfe3f6" strokeWidth="3" fill="none" strokeLinecap="round" />
            {/* The land, with mountains; the glacier flows from them down to the coast. */}
            <path d="M0 0 H262 C252 50 284 100 246 150 C206 200 112 218 0 228 Z" fill="#f4fbff" stroke="#1f3350" strokeWidth="3" strokeLinejoin="round" />
            <path d="M30 82 L82 26 L132 82 Z M112 92 L166 36 L214 96 Z" fill="#8f9cab" stroke="#1f3350" strokeWidth="3" strokeLinejoin="round" />
            <path d="M66 44 L82 26 L98 44 L88 40 L82 48 L76 40 Z M150 54 L166 36 L182 56 L172 52 L166 60 L160 52 Z" fill="#fff" stroke="#1f3350" strokeWidth="2" strokeLinejoin="round" />
            <path d="M104 84 C124 104 150 126 182 150 C198 162 214 170 228 172 L214 196 C186 192 150 172 120 142 C102 124 92 104 90 88 Z" fill="#bfe3f6" stroke="#1f3350" strokeWidth="3" strokeLinejoin="round" />
            <path d="M112 104 C132 124 160 148 196 170 M104 116 C120 136 146 160 178 180" stroke="#7fb9dc" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          </svg>
          <button className={['gl__pick gl__pick--glacier', shake === 'glacier' && 'is-shake'].filter(Boolean).join(' ')} onClick={() => pickMap('glacier')}>
            <span>{g.glacier}</span>
          </button>
          <button className={['gl__pick gl__pick--floe', shake === 'floe' && 'is-shake'].filter(Boolean).join(' ')} onClick={() => pickMap('floe')}>
            <Art id="ijsschots" />
            <span>{g.floe}</span>
          </button>
        </div>
      )}

      {step === 'lamp' && (
        <button
          className="btn btn--big btn--green btn--pulse sci__go"
          onClick={() => {
            play('click');
            setBad(false);
            setStep('watch');
            setSay(g.watch);
          }}
        >
          {g.switch}
        </button>
      )}
      {step === 'done' && (
        <button
          className="btn btn--big btn--green btn--pulse sci__go"
          onClick={() => {
            setStep('map');
            setSay(g.map);
          }}
        >
          {g.next}
        </button>
      )}
      {step === 'mapDone' && (
        <button className="btn btn--big btn--green btn--pulse sci__go" onClick={() => onDone(2)}>
          {g.back}
        </button>
      )}
      {debug && step === 'place' && (
        <button
          className="btn btn--ghost cp__debug"
          onClick={() => {
            setCubes({ sea: true, land: true });
            setMarks({ sea: true, land: true });
            setStep('guess');
            setSay(g.guess);
          }}
        >
          Debug: set up
        </button>
      )}
      {drag && drag.moved && (
        <div className="gl__chip sci__ghost" style={{ left: drag.x, top: drag.y }}>
          <Art id="ijsblok" />
        </div>
      )}
    </div>
  );
}
