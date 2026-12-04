import { useEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react';
import { artUrl } from '../../components/Art';
import { useT } from '../../i18n';
import { isles as NL } from '../../i18n/nl-isles';
import { play } from '../../lib/sound';
import { useDrag } from '../sciDrag';
import type { ScreenProps, Screens } from './kit';
import { BARREL_ROW, COLS, fits, HIGH, LEVELS, LOW, nearestFit, outcome, ROWS, type Piece, type Placed } from './rainGutter';
import './rain.css';

// The learning screens of catch the rain: the gutter run, rain barrels, the sedum roof, watering from what you saved.
// Each one is a component that gets { engine, debug, onClose } (see ./kit.ts) and is opened by the engine with
// `openScreen('rain.<name>')`.
//
// The gutter run: the wall of a house, seen from the front. The roof water comes down in one place and falls
// onto the street. You hang sloping gutter pieces on the wall (drag them from the row of pieces; or tap a piece
// and then a place) so that the water runs into the rain barrel, and what runs over when the barrel is full
// runs on into the garden. Water only goes down: a gutter carries it to its low end and there it falls again.
// "Let it rain" tests what you built: you watch the water go. After a second test that went wrong the places
// light up. Nothing moves on by itself: when the water has run, you press to build on or to finish.

/** The wall in the drawing: a place is this wide and this tall (the picture of the wall is laid out for it). */
const CW = 100;
const CH = 65;
const W = COLS * CW;
const H = ROWS * CH;
/** The whole drawing: the roof above the wall and the street below it (see .wrain__board for the picture). */
const TOP = 109;
const FULL = 629;
/** How fast the water runs (drawing units a second), and how long the barrel takes to fill. */
const SPEED = 430;
const FILL = 1.3;
const INK = '#1f3350';
const BLUE = '#3aa0e6';
const PLANTS = ['g-daisy', 'g-poppy', 'g-cornflower'];

type Pt = [number, number];
const toView = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * CW, y * CH]);
const lengthOf = (pts: Pt[]) => pts.slice(1).reduce((sum, [x, y], i) => sum + Math.hypot(x - pts[i][0], y - pts[i][1]), 0);
/** The first `far` units of a line. */
function cut(pts: Pt[], far: number): Pt[] {
  const out: Pt[] = [pts[0]];
  let left = far;
  for (let i = 1; i < pts.length && left > 0; i++) {
    const [ax, ay] = pts[i - 1];
    const [bx, by] = pts[i];
    const d = Math.hypot(bx - ax, by - ay);
    if (d <= left) out.push(pts[i]);
    else out.push([ax + ((bx - ax) * left) / d, ay + ((by - ay) * left) / d]);
    left -= d;
  }
  return out;
}
const line = (pts: Pt[]) => pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');

/** Seconds since `on` became true (a timer rather than animation frames: it keeps going in a tab that is not in front). */
function useClock(on: boolean): number {
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (!on) return;
    const t0 = performance.now();
    setNow(0);
    const id = window.setInterval(() => setNow((performance.now() - t0) / 1000), 33);
    return () => window.clearInterval(id);
  }, [on]);
  return on ? now : 0;
}

/**
 * A sloping gutter, drawn in its own row: `len` places long, its low end at the right (`dir` 1) or the left.
 * `roof`: the little tiled roof over a window, which is part of the house.
 */
function Gutter({ dir, len, roof, ghost }: { dir: 1 | -1; len: number; roof?: boolean; ghost?: boolean }) {
  const hi: Pt = dir > 0 ? [4, HIGH * CH] : [len * CW - 4, HIGH * CH];
  const lo: Pt = dir > 0 ? [len * CW + 9, LOW * CH] : [-9, LOW * CH];
  const at = (q: number): Pt => [hi[0] + (lo[0] - hi[0]) * q, hi[1] + (lo[1] - hi[1]) * q];
  const turn = (Math.atan2(lo[1] - hi[1], lo[0] - hi[0]) * 180) / Math.PI;
  const [up, down] = roof ? [15, 8] : [9, 15];
  const shape = `${hi[0]},${hi[1] - up} ${lo[0]},${lo[1] - up} ${lo[0]},${lo[1] + down} ${hi[0]},${hi[1] + down}`;
  if (ghost) return <polygon points={shape} className="wrain__ghostshape" />;
  return (
    <g className={roof ? 'wrain__roofpiece' : 'wrain__gutter'}>
      {/* The hooks it hangs on. */}
      {!roof && [0.18, 0.82].map((q) => <rect key={q} x={at(q)[0] - 5} y={at(q)[1] - 23} width={10} height={22} rx={3} fill={INK} />)}
      <polygon points={shape} fill={roof ? '#d2603f' : '#aebbc4'} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
      {roof ? (
        [0.2, 0.4, 0.6, 0.8].map((q) => <line key={q} x1={at(q)[0]} y1={at(q)[1] - up} x2={at(q)[0]} y2={at(q)[1] + down} stroke={INK} strokeWidth={2.5} />)
      ) : (
        <>
          {/* The light on its rim, and arrows that point the way the water will run: down. */}
          <line x1={at(0.04)[0]} y1={at(0.04)[1] - 4} x2={at(0.96)[0]} y2={at(0.96)[1] - 4} stroke="#eef4f7" strokeWidth={4} strokeLinecap="round" />
          {(len > 2 ? [0.3, 0.52, 0.74] : [0.36, 0.66]).map((q) => (
            <path key={q} d="M-9,-6 L0,0 L-9,6" transform={`translate(${at(q)[0]} ${at(q)[1] + 6}) rotate(${turn})`} fill="none" stroke="#56697a" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
          ))}
        </>
      )}
    </g>
  );
}

function GutterRun({ engine, debug, onClose }: ScreenProps) {
  const t = useT();
  const s = (t.isles.water.water ?? NL.water.water!).parts.rain.gutter;
  const [spec] = useState(() => engine.rain.gutterSpec());
  const level = LEVELS[spec.house % LEVELS.length];
  const [placed, setPlaced] = useState<Placed[]>([]);
  const [phase, setPhase] = useState<'build' | 'run' | 'end'>('build');
  const [say, setSay] = useState(s.intro[spec.house % s.intro.length]);
  const [bad, setBad] = useState(false);
  const [misses, setMisses] = useState(0);
  const [won, setWon] = useState(false);
  const wall = useRef<SVGRectElement>(null);
  const tray = useRef<HTMLDivElement>(null);
  const kindOf = (id: string) => level.tray.find((p) => p.id === id)!;
  const building = phase === 'build';

  /** Where the roof water lands when nothing is built: the drain in the street. */
  const drain = useMemo(() => outcome(level, []).roof.col, [level]);
  const test = useMemo(() => outcome(level, placed), [level, placed]);
  const roofLine = useMemo(() => toView(test.roof.pts), [test]);
  const overLine = useMemo(() => (test.over ? toView(test.over.pts) : null), [test]);
  const t1 = lengthOf(roofLine) / SPEED;
  const t2 = overLine ? FILL : 0;
  const t3 = overLine ? lengthOf(overLine) / SPEED : 0;
  const total = t1 + t2 + t3;
  const clock = useClock(phase === 'run');
  const now = phase === 'end' ? total : phase === 'run' ? Math.min(clock, total) : 0;
  const filled = overLine ? Math.min(1, Math.max(0, (now - t1) / FILL)) : 0;
  const landed = phase !== 'build' && now >= t1;

  // ---------- building ----------

  /** The place on the wall under a point of the screen, for a piece that is `len` long and held by its middle. */
  const placeAt = (x: number, y: number, len: number): { c: number; r: number } | null => {
    const box = wall.current?.getBoundingClientRect();
    if (!box) return null;
    const c = (x - box.left) / (box.width / COLS) - len / 2;
    const r = (y - box.top) / (box.height / ROWS);
    if (c < -len || c > COLS || r < -0.8 || r > ROWS + 0.5) return null;
    return { c: Math.round(c), r: Math.min(ROWS - 1, Math.max(0, Math.floor(r))) };
  };
  const hang = (id: string, x: number, y: number) => {
    if (!building) return;
    const kind = kindOf(id);
    const want = placeAt(x, y, kind.len);
    const was = placed.some((p) => p.id === id);
    if (!want) {
      // Let go beside the wall: back in the row of pieces.
      if (was) {
        play('tok');
        setPlaced(placed.filter((p) => p.id !== id));
      }
      return;
    }
    const at = fits(level, placed, kind, want.c, want.r) ? want : nearestFit(level, placed, kind, want.c, want.r);
    if (!at) {
      play('hmm');
      setBad(true);
      setSay(s.noFit);
      return;
    }
    play('clank');
    setBad(false);
    setPlaced([...placed.filter((p) => p.id !== id), { id, ...at }]);
  };
  const { drag, grab, chosen, setChosen } = useDrag<string>(hang);
  /** A tap instead of a drag: first a piece, then a place on the wall (or the row of pieces, to take it off). */
  const tapWall = (e: ReactMouseEvent) => {
    if (!chosen || !building) return;
    hang(chosen, e.clientX, e.clientY);
    setChosen(null);
  };
  const tapTray = () => {
    if (!chosen || !building || !placed.some((p) => p.id === chosen)) return;
    play('tok');
    setPlaced(placed.filter((p) => p.id !== chosen));
    setChosen(null);
  };
  /** While you drag: where the piece would hang if you let go now. */
  const hover = useMemo(() => {
    if (!drag?.moved || !building) return null;
    const kind = level.tray.find((p) => p.id === drag.item)!;
    const want = placeAt(drag.x, drag.y, kind.len);
    if (!want) return null;
    const at = fits(level, placed, kind, want.c, want.r) ? want : nearestFit(level, placed, kind, want.c, want.r);
    return at ? { kind, ...at } : null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drag, building, placed, level]);

  // ---------- testing ----------

  const rain = () => {
    if (!building) return;
    setChosen(null);
    setBad(false);
    setSay(s.running);
    play('pour', { dur: Math.max(0.6, t1) });
    setPhase('run');
  };
  // The water reaches the barrel: it gurgles full.
  const inBarrel = phase === 'run' && !!overLine && clock >= t1;
  useEffect(() => {
    if (!inBarrel) return;
    play('gurgle');
    play('pour', { at: FILL, dur: Math.max(0.5, t3) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inBarrel]);
  // The water has run: say what happened. Nothing goes on until you press.
  useEffect(() => {
    if (phase !== 'run' || clock < total) return;
    setPhase('end');
    const how = test.result;
    if (how === 'right') {
      play('win');
      setWon(true);
      setSay(s.right);
      return;
    }
    if (how === 'drain' && !placed.length) {
      // Nothing was built yet: that is looking, not a mistake.
      play('gurgle');
      setSay(s.drain);
      return;
    }
    const n = misses + 1;
    setMisses(n);
    play(how === 'past' ? 'drip' : how === 'drain' ? 'gurgle' : 'splash');
    play('bad', { at: 0.25 });
    setBad(true);
    setSay(n >= 2 ? `${s[how]} ${s.way}` : s[how]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, clock, total]);
  const build = () => {
    play('tap');
    setBad(false);
    setSay(misses >= 2 ? s.way : s.intro[spec.house % s.intro.length]);
    setPhase('build');
  };
  const done = (ok: boolean) => {
    engine.rain.gutterDone(ok);
    onClose();
  };

  // ---------- the picture ----------

  const bx = level.barrel * CW + CW / 2;
  const [g0, g1] = level.garden;
  const gardenWet = phase === 'end' && (test.result === 'right' || test.result === 'past');
  const puddle = phase !== 'build' && landed && test.roof.end === 'street' ? test.roof.col : phase === 'end' && test.over?.end === 'street' ? test.over.col : -1;
  const showWay = misses >= 2 && building;
  const water = (pts: Pt[], far: number, key: string) => {
    const part = cut(pts, far);
    if (part.length < 2) return null;
    return (
      <g key={key}>
        <polyline points={line(part)} fill="none" stroke={BLUE} strokeWidth={10} strokeLinecap="round" strokeLinejoin="round" />
        <polyline points={line(part)} className="wrain__flow" fill="none" stroke="#c9ecff" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
      </g>
    );
  };
  const pieceBox = (kind: Piece) => `-14 0 ${kind.len * CW + 28} ${CH + 6}`;

  return (
    <div className="sci sci--town wrain" style={{ ['--cols' as string]: COLS }}>
      <header className="cp__head">
        <h2>{s.title}</h2>
        <button className="icon-btn" onClick={() => done(won)} aria-label={s.back}>
          ✕
        </button>
      </header>

      <p className={bad ? 'cp__say is-bad' : 'cp__say'} key={say}>
        {say}
      </p>

      <div className="wrain__main">
        <div className={`wrain__board is-${phase}`} style={{ backgroundImage: `url(${artUrl('gootmuur')})` }}>
          <svg viewBox={`0 ${-TOP} ${W} ${FULL}`} className="wrain__svg">
            {/* The drain in the street, where the roof water always went. */}
            <g transform={`translate(${drain * CW + CW / 2} ${H + 24})`}>
              <ellipse rx={40} ry={11} fill="#8f8b84" stroke={INK} strokeWidth={4} />
              <ellipse rx={30} ry={6.5} fill="#2b3442" />
              {[-16, 0, 16].map((dx) => <line key={dx} x1={dx} y1={-6} x2={dx} y2={6} stroke="#8f8b84" strokeWidth={4} />)}
            </g>
            {/* The hooks in the wall: every place a gutter can hang. */}
            {building &&
              Array.from({ length: COLS * ROWS }, (_, k) => {
                const [c, r] = [k % COLS, Math.floor(k / COLS)];
                return <circle key={k} cx={c * CW + CW / 2} cy={r * CH + CH / 2} r={4} className="wrain__peg" />;
              })}
            {level.windows.map((w, k) => (
              <image key={k} href={artUrl('gootraam')} x={w.c * CW + 8} y={w.r * CH + 4} width={2 * CW - 16} height={2 * CH - 6} preserveAspectRatio="xMidYMid meet" />
            ))}
            {/* The spout under the roof gutter: here the water comes down. */}
            <g transform={`translate(${level.source * CW + CW / 2} 0)`}>
              <rect x={-13} y={-40} width={26} height={30} rx={5} fill="#aebbc4" stroke={INK} strokeWidth={5} />
              <rect x={-17} y={-14} width={34} height={10} rx={4} fill="#93a3ae" stroke={INK} strokeWidth={4} />
              {building && <ellipse className="wrain__drip" cx={0} cy={8} rx={6} ry={8} fill={BLUE} stroke={INK} strokeWidth={2.5} />}
            </g>
            {/* The garden: a bed of earth along the street, with plants that are waiting for water. */}
            <g className={gardenWet ? 'wrain__garden is-wet' : 'wrain__garden'}>
              <rect x={g0 * CW + 6} y={H - 4} width={(g1 - g0 + 1) * CW - 12} height={30} rx={13} fill={gardenWet ? '#6b4a2c' : '#a47a4c'} stroke={INK} strokeWidth={4} />
              {Array.from({ length: (g1 - g0 + 1) * 2 }, (_, k) => (
                <image key={k} className="wrain__plant" style={{ animationDelay: `${k * 0.09}s` }} href={artUrl(PLANTS[k % PLANTS.length])} x={g0 * CW + k * 50} y={H - 58} width={50} height={70} preserveAspectRatio="xMidYMax meet" />
              ))}
              <text className="wrain__tag" x={((g0 + g1 + 1) * CW) / 2} y={H + 58} textAnchor="middle">
                {s.garden}
              </text>
            </g>
            {/* The barrel on its stand, with the spout it runs over through and a glass that shows how full it is. */}
            <g>
              <line x1={bx + level.spill * 38} y1={BARREL_ROW * CH + 24} x2={bx + level.spill * 74} y2={BARREL_ROW * CH + 27} stroke={INK} strokeWidth={15} strokeLinecap="round" />
              <line x1={bx + level.spill * 38} y1={BARREL_ROW * CH + 24} x2={bx + level.spill * 74} y2={BARREL_ROW * CH + 27} stroke="#aebbc4" strokeWidth={8} strokeLinecap="round" />
              <image href={artUrl('regenton')} x={bx - 92} y={H + 6 - 164} width={184} height={184} />
              <rect x={bx - 9} y={H - 92} width={18} height={62} rx={7} fill="#f4fbff" stroke={INK} strokeWidth={4} />
              <rect x={bx - 6} y={H - 33 - 56 * filled} width={12} height={56 * filled} rx={4} fill={BLUE} />
              <text className="wrain__tag" x={bx} y={H + 58} textAnchor="middle">
                {s.barrel}
              </text>
            </g>
            {/* A puddle where the water came down on the street. */}
            {puddle >= 0 && puddle !== drain && <ellipse className="wrain__puddle" cx={puddle * CW + CW / 2} cy={H + 22} rx={62} ry={13} fill={BLUE} stroke={INK} strokeWidth={3} />}
            {/* The little roof that belongs to the house. */}
            {level.fixed.map((f, k) => (
              <g key={k} transform={`translate(${f.c * CW} ${f.r * CH})`}>
                <Gutter dir={f.dir} len={f.len} roof />
              </g>
            ))}
            {/* After two tests that went wrong: the places light up. */}
            {showWay &&
              level.answer
                .filter((a) => !placed.some((p) => p.id === a.id && p.c === a.c && p.r === a.r))
                .map((a) => (
                  <g key={a.id} className="wrain__way" transform={`translate(${a.c * CW} ${a.r * CH})`}>
                    <Gutter dir={kindOf(a.id).dir} len={kindOf(a.id).len} ghost />
                  </g>
                ))}
            {hover && (
              <g className="wrain__hover" transform={`translate(${hover.c * CW} ${hover.r * CH})`}>
                <Gutter dir={hover.kind.dir} len={hover.kind.len} ghost />
              </g>
            )}
            {/* The wall takes a tap (for a piece that was tapped first). */}
            <rect ref={wall} x={0} y={0} width={W} height={H} fill="transparent" onClick={tapWall} />
            {placed.map((p) => {
              const kind = kindOf(p.id);
              const lifted = drag?.item === p.id && drag.moved;
              return (
                <g
                  key={p.id}
                  transform={`translate(${p.c * CW} ${p.r * CH})`}
                  className={['wrain__placed', chosen === p.id && 'is-picked', lifted && 'is-lifted', !building && 'is-fixed'].filter(Boolean).join(' ')}
                  onPointerDown={building ? grab(p.id) : undefined}
                >
                  {/* A big place to take hold of. */}
                  <rect x={0} y={0} width={kind.len * CW} height={CH} fill="transparent" />
                  <Gutter dir={kind.dir} len={kind.len} />
                </g>
              );
            })}
            {/* The water: from the roof, and what runs over from the barrel. */}
            {phase !== 'build' && water(roofLine, now * SPEED, 'roof')}
            {phase !== 'build' && overLine && now > t1 + t2 && water(overLine, (now - t1 - t2) * SPEED, 'over')}
          </svg>
          {phase !== 'build' && <i className="wrain__rain" />}
        </div>

        <div className="wrain__side">
          <div className={['wrain__tray', chosen && placed.some((p) => p.id === chosen) && 'is-ready', !building && 'is-off'].filter(Boolean).join(' ')} ref={tray} onClick={tapTray}>
            <h3>{s.tray}</h3>
            <div className="wrain__pieces">
              {level.tray.map((kind) => {
                const out = placed.some((p) => p.id === kind.id);
                const lifted = drag?.item === kind.id && drag.moved;
                return (
                  <button
                    key={kind.id}
                    className={['wrain__piece', (out || lifted) && 'is-out', chosen === kind.id && !out && 'is-picked'].filter(Boolean).join(' ')}
                    style={{ ['--len' as string]: kind.len }}
                    onPointerDown={building && !out ? grab(kind.id) : undefined}
                    disabled={!building}
                    aria-label={s.tray}
                  >
                    <svg viewBox={pieceBox(kind)}>
                      <Gutter dir={kind.dir} len={kind.len} />
                    </svg>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="wrain__foot">
            {building && (
              <button className={placed.length ? 'btn btn--big btn--green btn--pulse' : 'btn btn--big btn--green'} onClick={rain}>
                {s.test}
              </button>
            )}
            {phase === 'end' && !won && (
              <button className="btn btn--big btn--green btn--pulse" onClick={build}>
                {s.build}
              </button>
            )}
            {phase === 'end' && won && (
              <button className="btn btn--big btn--green btn--pulse" onClick={() => done(true)}>
                {s.done}
              </button>
            )}
          </div>
        </div>
      </div>

      {drag?.moved && (
        <div className="sci__ghost wrain__held" style={{ left: drag.x, top: drag.y, ['--len' as string]: kindOf(drag.item).len }}>
          <svg viewBox={pieceBox(kindOf(drag.item))}>
            <Gutter dir={kindOf(drag.item).dir} len={kindOf(drag.item).len} />
          </svg>
        </div>
      )}
      {debug && building && (
        <button
          className="btn btn--ghost cp__debug"
          onClick={() => {
            setPlaced(level.answer);
            setChosen(null);
          }}
        >
          Debug: goten
        </button>
      )}
    </div>
  );
}

export const RAIN_SCREENS: Screens = { 'rain.gutter': GutterRun };
