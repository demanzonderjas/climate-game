import { Fragment, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import { Art } from '../../components/Art';
import { fmt, useT } from '../../i18n';
import nl from '../../i18n/water/nl-drought';
import { play } from '../../lib/sound';
import type { ScreenProps } from './kit';
import { WEIR_MAX, WEIR_MIN, WEIR_OUT, WEIR_TOP, weirAdvice, weirAnswer, weirLevels, weirRound, weirStates } from './droughtLevels';

// The weir puzzle of Waterland's dry summer: the polder cut through along its ditch. Three stretches of ditch
// in a row, each with a field beside it and a weir at its end; the water comes in on the left and runs off
// into the canal on the right. You drag each weir up and down (or tap above or below its wheel), and the
// water moves with it: in the ditch, and in the ground of the field beside it, which is wet as high as the
// ditch stands. A field is right when the roots of its plants stand in the wet ground and its own ground
// stays above the water. Three rounds, one at each weir in the polder (see droughtLevels.ts).
//
// Nothing here is right or wrong at a press: you see at once what the water does. After two tries that
// did not help, the screen says which weir to move and which way; after four, a yellow line shows how high.

/** How many steps of height the picture has above the top of the scale: room for what grows on the highest field. */
const HEADROOM = 4;

export function DroughtWeirs({ engine, debug, onClose }: ScreenProps) {
  const t = useT();
  const s = (t.isles.water.water?.parts.drought ?? nl).weirs;
  const spec = useMemo(() => engine.drought.weirsSpec(), [engine]);
  const round = useMemo(() => weirRound(spec.round, spec.young), [spec]);
  const text = s.rounds[Math.min(spec.round, s.rounds.length - 1)];
  const [crests, setCrests] = useState(round.start);
  /** Tries that did not help: no field more is right, and the weirs are no nearer to where they have to be. */
  const [misses, setMisses] = useState(0);
  const [held, setHeld] = useState(-1);
  const scene = useRef<HTMLDivElement>(null);
  const drag = useRef<{ weir: number; y: number; moved: boolean; from: number[]; bottom: number; step: number } | null>(null);
  const now = useRef(crests);
  now.current = crests;

  const levels = weirLevels(crests);
  const states = weirStates(round, crests);
  // Water that lies over a field is drawn a little above its ground, so you see the field is under water;
  // and so is the rest of that same water, in the stretches beside it.
  const shown = levels.map((lv) => lv + (levels.some((other, j) => other === lv && states[j] === 'flood') ? 0.4 : 0));
  // While a wheel is held the screen keeps its layout: being solved shrinks the picture for the big button
  // and changes the words above it, and a picture that moves under the finger moves the weir (and back).
  const solved = held < 0 && states.every((st) => st === 'ok');
  const advice = solved ? null : weirAdvice(round, crests);
  const marks = !solved && misses >= 4 ? weirAnswer(round, crests) : null;
  const say = solved
    ? text.right
    : marks
      ? s.help.marks
      : misses >= 2 && advice
        ? fmt(advice.state === 'dry' ? s.help.dryUp : s.help.floodDown, { field: advice.field + 1, weir: advice.weir + 1 })
        : misses >= 1
          ? s.notYet
          : text.ask;

  /** The weir for the screen's guide (data-use): the one the help asks for; before any weir moved, the first. */
  const asked = solved || held >= 0 ? -1 : misses >= 2 && advice ? advice.weir : crests.every((v, i) => v === round.start[i]) ? 0 : -1;

  const good = (list: number[]) => weirStates(round, list).filter((st) => st === 'ok').length;

  /** Where the picture stands on the screen: the bottom of its water (above the ditch bed) and one step of height. */
  const measure = (): { bottom: number; step: number } | null => {
    const el = scene.current;
    if (!el) return null;
    const r = el.getBoundingClientRect();
    const floor = parseFloat(getComputedStyle(el).getPropertyValue('--floor')) || 0;
    return { bottom: r.bottom - floor, step: (r.height - floor) / (WEIR_TOP + HEADROOM) };
  };
  /** How high in the picture a place on the screen is, in steps: during a drag, in the picture as it was when it began. */
  const heightAt = (clientY: number): number => {
    const m = drag.current ?? measure();
    return m ? (m.bottom - clientY) / m.step : WEIR_MIN;
  };
  const setWeir = (weir: number, to: number) => {
    const c = Math.max(WEIR_MIN, Math.min(WEIR_MAX, Math.round(to)));
    if (now.current[weir] === c) return;
    // Each step is a tooth of the ratchet; water that starts to stand over a field sloshes.
    play('tick');
    const next = now.current.map((v, i) => (i === weir ? c : v));
    const wet = (list: number[]) => weirStates(round, list).filter((st) => st === 'flood').length;
    if (wet(next) > wet(now.current)) play('slosh', { vol: 0.5 });
    now.current = next;
    setCrests(next);
  };
  /** A weir was let go: did that help? */
  const settle = (from: number[]) => {
    const list = now.current;
    if (list.every((v, i) => v === from[i])) return;
    if (weirStates(round, list).every((st) => st === 'ok')) return void play('win');
    // It helped when a field more is right, or when the weirs stand nearer to where they have to be.
    const goal = weirAnswer(round, from);
    const off = (crests: number[]) => crests.reduce((sum, v, i) => sum + Math.abs(v - goal[i]), 0);
    if (good(list) > good(from)) play('good');
    else if (off(list) >= off(from)) setMisses((n) => n + 1);
  };

  const press = (weir: number) => (e: ReactPointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const m = measure();
    if (!m) return;
    drag.current = { weir, y: e.clientY, moved: false, from: [...now.current], ...m };
    setHeld(weir);
  };
  const move = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    if (!d.moved && Math.abs(e.clientY - d.y) < 6) return;
    d.moved = true;
    setWeir(d.weir, heightAt(e.clientY));
  };
  const release = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    // A tap: one step up when it was above the wheel, one step down when below.
    if (!d.moved) setWeir(d.weir, now.current[d.weir] + (heightAt(e.clientY) > now.current[d.weir] ? 1 : -1));
    drag.current = null;
    setHeld(-1);
    settle(d.from);
  };

  const close = (ok: boolean) => {
    engine.drought.weirsDone(ok);
    onClose();
  };
  const up = (n: number): CSSProperties => ({ bottom: `calc(var(--floor) + var(--u) * ${n})` });
  const tall = (n: number): CSSProperties => ({ height: `calc(var(--u) * ${n})` });

  return (
    <div className="sci wdr wdr--weirs">
      <header className="cp__head">
        <h2>{s.title}</h2>
        <button className="icon-btn" onClick={() => close(false)} aria-label={s.back}>
          ✕
        </button>
      </header>

      <p className={!solved && misses >= 1 ? 'cp__say is-bad' : 'cp__say'} key={say}>
        {say}
      </p>

      <div className={solved ? 'wdr-w is-solved' : 'wdr-w'} ref={scene} style={{ ['--steps' as string]: WEIR_TOP + HEADROOM }}>
        {crests.map((crest, i) => {
          const ground = round.fields[i];
          const level = levels[i];
          const state = states[i];
          const here = shown[i];
          const after = i + 1 < levels.length ? levels[i + 1] : WEIR_OUT;
          const below = i + 1 < shown.length ? shown[i + 1] : WEIR_OUT;
          return (
            <Fragment key={i}>
              {/* A stretch of ditch, and behind it the bank of its field: the ground is wet as high as the water stands. */}
              <div className={`wdr-w__part is-${state}`}>
                {i === 0 && (
                  <>
                    {/* Where the water comes in: a thin stream out of a pipe, down to the water of the first stretch. */}
                    <i className="wdr-w__pipe" style={up(WEIR_TOP + 0.3)} />
                    <i className="wdr-w__fall wdr-w__fall--in" style={{ ...up(here), ...tall(WEIR_TOP + 0.3 - here) }} />
                  </>
                )}
                <div className="wdr-w__soil" style={{ ...up(0), ...tall(ground) }}>
                  {/* The roots: from the ground down, as deep as they go. */}
                  <svg className="wdr-w__roots" style={tall(round.roots + 0.25)} viewBox="0 0 60 100" preserveAspectRatio="none" aria-hidden>
                    <path d="M30 0 C26 30 34 55 29 100 M20 0 C12 28 20 50 13 88 M40 0 C48 26 40 52 47 92 M30 30 C22 44 24 58 20 72 M30 42 C38 54 36 66 40 78" />
                  </svg>
                </div>
                <Art id={round.plants[i]} className="wdr-w__plant" style={up(ground - 0.15)} />
                <i className="wdr-w__water" style={{ ...up(0), ...tall(here) }} />
                <span className="wdr-w__state" style={up(0.3)}>
                  <b>{i + 1}</b>
                  {s.states[state]}
                </span>
              </div>
              <div
                className={['wdr-w__weir', held === i && 'is-held', !solved && advice?.weir === i && misses >= 2 && 'is-asked'].filter(Boolean).join(' ')}
                onPointerDown={solved ? undefined : press(i)}
                onPointerMove={move}
                onPointerUp={release}
                onPointerCancel={release}
                data-use={asked === i ? 'weir' : undefined}
              >
                <i className="wdr-w__rail" />
                <i className="wdr-w__board" style={{ ...up(0), ...tall(crest) }} />
                {marks && marks[i] !== crest && <i className="wdr-w__mark" style={up(marks[i])} />}
                {/* What runs over the weir falls down to the water after it. */}
                {level > after && <i className="wdr-w__fall" style={{ ...up(below), ...tall(here - below) }} />}
                <span className="wdr-w__wheel" style={up(crest)}>
                  <Art id="handwiel" />
                  <b>{i + 1}</b>
                </span>
              </div>
            </Fragment>
          );
        })}
        <div className="wdr-w__out">
          <i className="wdr-w__water" style={{ ...up(0), ...tall(WEIR_OUT) }} />
        </div>
        <span className="wdr-w__sign">{s.signs.inflow}</span>
        <span className="wdr-w__sign wdr-w__sign--out">{s.signs.canal}</span>
      </div>

      {solved && (
        <button className="btn btn--big btn--green btn--pulse sci__go" onClick={() => close(true)}>
          {s.done}
        </button>
      )}
      {debug && !solved && (
        <button className="btn btn--ghost cp__debug" onClick={() => setCrests(weirAnswer(round, crests))}>
          Debug: {weirAnswer(round, crests).join(' ')}
        </button>
      )}
    </div>
  );
}
