import './BuildSnowman.css';
import { useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import { artUrl } from '../components/Art';
import { useT } from '../i18n';
import { isles as NL } from '../i18n/nl-isles';
import { play } from '../lib/sound';
import { keepsHalfway } from '../state/halfway';
import type { SnowmanSpec } from './ice';
import { useDrag } from './sciDrag';
import { BALL, BALLS, KINDS, R_MAX, R_MIN, ROOM, TINTS, centres, kindOf, place, sizeFor, tinted, type Kind, type Part, type Snowman as Man, type Tint } from './snowmanKit';

// Build your own snowman on IJseiland.
//
// First you roll three snowballs: drag a ball through the snow and it grows the further it rolls, leaving its
// track behind. Let it go on the pile (a dashed ring shows where it lands and how big it is there) and the
// next ball appears. Then you dress it: drag coal, a carrot, branches, a hat, a scarf and more from the tray
// onto the snowman, as many as you like. Each thing takes the size of the ball it lands on, a hat sits down
// on the head and a scarf goes round a neck, so the pieces always fit. Drag a thing off the snowman to take
// it away again. Who finds dragging hard taps: a tap on the ball makes it grow, a tap on the ring puts it on
// the pile, and a tap on a thing and then on the snowman puts it there.
//
// What you made stands on the island afterwards (the engine draws it, see ice.ts and snowmanKit.ts).

type Props = { spec: SnowmanSpec; onDone: (man: Man | null) => void; debug?: boolean };

type Piece = Part & { key: number };
/** The ball you are rolling: where its middle is (as parts of the scene), how big it is, how far it turned (degrees). */
type Rolling = { fx: number; fy: number; r: number; turn: number };
/** A piece of track in the snow, as parts of the scene; `r` the ball's radius there. */
type Track = { x1: number; y1: number; x2: number; y2: number; r: number };

const COLOURS: Record<Tint, string> = { '': '#ee3b34', blauw: '#2f86ee', groen: '#35c860', geel: '#ffc928' };
const START: Rolling = { fx: 0.15, fy: 0.76, r: R_MIN, turn: 0 };
/** Where the snowman stands in the scene, and where the snow field begins (parts of the scene's height). */
const GROUND = 0.86;
const FIELD = 0.52;
const MOST = 40;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** What was built when the screen was closed halfway. */
let kept: Man | null = null;
keepsHalfway(() => {
  kept = null;
});

export function BuildSnowman({ spec, onDone, debug }: Props) {
  const t = useT();
  const s = (t.isles.ijs.ice ?? NL.ijs.ice!).snowman;
  const begin = kept ?? spec.man;
  const [balls, setBalls] = useState<number[]>(() => begin?.balls ?? []);
  const keys = useRef(1);
  const [pieces, setPieces] = useState<Piece[]>(() => (begin?.parts ?? []).map((p) => ({ ...p, key: keys.current++ })));
  const [ball, setBallState] = useState<Rolling>(START);
  const ballRef = useRef(ball);
  const setBall = (b: Rolling) => {
    ballRef.current = b;
    setBallState(b);
  };
  const [rolling, setRolling] = useState(false);
  const [tracks, setTracks] = useState<Track[]>([]);
  const [tint, setTint] = useState<Tint>('');
  const [note, setNote] = useState<string | null>(null);
  const [landed, setLanded] = useState(-1);

  // The scene is as big as there is room for; everything in it is measured from its size.
  const scene = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = scene.current!;
    const measure = () => setBox({ w: el.clientWidth, h: el.clientHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const gy = box.h * GROUND;
  const cx = box.w / 2;
  /** Pixels for one ball radius: the tallest snowman with a hat on fits, and it is never wider than the scene. */
  const u = Math.max(6, Math.min((gy - box.h * 0.02) / ROOM, box.w / 4.4));
  const geo = useRef({ u, cx, gy });
  geo.current = { u, cx, gy };
  const toUnits = (sx: number, sy: number): [number, number] => {
    const r = scene.current!.getBoundingClientRect();
    return [(sx - r.left - cx) / u, (gy - (sy - r.top)) / u];
  };

  const dressing = balls.length >= BALLS;
  const keep = (b: number[], p: Piece[]) => {
    kept = b.length ? { balls: b, parts: p.map(({ key: _key, ...part }) => part) } : null;
  };

  // ---------- rolling ----------

  /** How big the ball you are rolling may get, and how big it has to be to go on the pile. */
  const size = sizeFor(balls);
  const sizeRef = useRef(size);
  sizeRef.current = size;
  const fits = (r: number) => r >= size.lo - 0.001;
  const full = () => (balls.length ? s.full : s.big);

  const stack = () => {
    if (!fits(ballRef.current.r)) {
      play('flip');
      setNote(s.small);
      if (ballRef.current.fy < FIELD) setBall({ ...ballRef.current, fy: FIELD });
      return;
    }
    const next = [...balls, ballRef.current.r];
    setBalls(next);
    setLanded(next.length - 1);
    keep(next, pieces);
    setBall(START);
    setNote(null);
    play(next.length >= BALLS ? 'win' : 'good');
  };
  /** The ball is over the pile: let go here and it lands on it. */
  const overPile = (b: Rolling) => Math.abs((b.fx * box.w - cx) / u) < 1.5;

  const grabBall = (e: ReactPointerEvent) => {
    e.preventDefault();
    const rect = scene.current!.getBoundingClientRect();
    const b0 = ballRef.current;
    // The ball stays under the finger where it was taken hold of.
    const off = { x: b0.fx * rect.width - (e.clientX - rect.left), y: b0.fy * rect.height - (e.clientY - rect.top) };
    const from = { x: e.clientX, y: e.clientY };
    let moved = false;
    let tick = b0.r;
    setRolling(true);
    const move = (ev: PointerEvent) => {
      const b = ballRef.current;
      const { u: px, cx: mid } = geo.current;
      const fx = clamp((ev.clientX - rect.left + off.x) / rect.width, 0.05, 0.95);
      // Over the pile the ball may be lifted up onto it; elsewhere it stays down in the snow.
      const lift = Math.abs((fx * rect.width - mid) / px) < 1.6;
      const fy = clamp((ev.clientY - rect.top + off.y) / rect.height, lift ? 0.12 : FIELD, 0.9);
      const dx = (fx - b.fx) * rect.width;
      const dy = (fy - b.fy) * rect.height;
      const d = Math.hypot(dx, dy);
      if (d < 1) return;
      if (Math.hypot(ev.clientX - from.x, ev.clientY - from.y) > 8) moved = true;
      // Only rolling through the snow makes it grow, not lifting it through the air.
      const snow = fy >= FIELD && b.fy >= FIELD;
      const far = clamp(rect.width * 1.6, 600, 1500);
      const { lo, hi } = sizeRef.current;
      const r = snow ? Math.min(hi, b.r + (d / far) * (R_MAX - R_MIN)) : b.r;
      if (r - tick > 0.1) {
        tick = r;
        play('tap');
      }
      if (r >= lo && b.r < lo) play('good');
      if (r >= hi && b.r < hi) setNote(full());
      const foot = (q: Rolling) => q.fy + (q.r * px * 0.8) / rect.height;
      if (snow) setTracks((list) => [...list.slice(-500), { x1: b.fx, y1: foot(b), x2: fx, y2: foot({ ...b, fy, r }), r }]);
      setBall({ fx, fy, r, turn: b.turn + (((dx >= 0 ? 1 : -1) * d) / (b.r * px)) * (180 / Math.PI) });
    };
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      setRolling(false);
      const b = ballRef.current;
      if (!moved) {
        // A tap: it rolls on the spot and grows a little.
        const { lo, hi } = sizeRef.current;
        const r = Math.min(hi, b.r + 0.12);
        play(r >= lo && b.r < lo ? 'good' : 'tap');
        if (r >= hi && b.r < hi) setNote(full());
        return setBall({ ...b, r, turn: b.turn + 120 });
      }
      if (overPile(b)) return stack();
      // Let go in the air beside the pile: back down into the snow.
      if (b.fy < FIELD) setBall({ ...b, fy: FIELD });
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };

  // ---------- dressing ----------

  /** What is being dragged or was tapped: `t:<art>` from the tray, `p:<key>` a thing on the snowman. */
  const artOf = (item: string) => (item.startsWith('t:') ? item.slice(2) : pieces.find((p) => `p:${p.key}` === item)?.art);
  const put = (item: string, sx: number, sy: number) => {
    const art = artOf(item);
    if (!art) return;
    const mine = item.startsWith('p:');
    const p = place(balls, art, ...toUnits(sx, sy));
    let next = mine ? pieces.filter((q) => `p:${q.key}` !== item) : pieces;
    if (p) {
      // One hat on a head and one scarf round a neck: a new one takes the place of the old one.
      if (p.top) next = next.filter((q) => !q.top);
      if (p.neck !== undefined) next = next.filter((q) => q.neck !== p.neck);
      next = [...next, { ...p, key: keys.current++ }].slice(-MOST);
      play('good');
      setNote(null);
    } else {
      play('flip');
      setNote(mine ? null : s.off);
    }
    setPieces(next);
    keep(balls, next);
  };
  const { drag, grab, chosen, setChosen } = useDrag<string>(put);
  const dragArt = drag?.moved ? artOf(drag.item) : undefined;
  /** Where the thing in the air would land: it shows there already, as big as it will be. */
  const land = dragArt && drag ? place(balls, dragArt, ...toUnits(drag.x, drag.y)) : null;

  const again = () => {
    play('flip');
    setBalls([]);
    setPieces([]);
    setTracks([]);
    setBall(START);
    setChosen(null);
    setNote(null);
    kept = null;
  };
  const done = () => {
    kept = null;
    play('win');
    onDone({ balls, parts: pieces.map(({ key: _key, ...part }) => part) });
  };

  const say = !dressing ? note ?? s.roll[balls.length] : chosen ? s.tap : note ?? (pieces.length ? s.more : spec.thaw ? `${s.dress} ${s.thaw}` : s.dress);
  const cs = centres(balls);
  /** Where the ball you are rolling would land on the pile. */
  const nextY = centres([...balls, ball.r])[balls.length];

  const at = (x: number, y: number, w: number, flip?: boolean): CSSProperties => ({
    left: x * u,
    top: -y * u,
    width: w * u,
    transform: `translate(-50%, -50%)${flip ? ' scaleX(-1)' : ''}`,
  });
  /** A thing on the snowman. A scarf is two pictures: its back goes behind the ball above, its front is what you take hold of. */
  const front = (p: Part, k: Kind): CSSProperties => ({ ...at(p.x, p.y, p.w, p.flip), ...(p.neck !== undefined && k.wrap !== undefined ? { clipPath: `inset(${k.wrap * 100}% 0 0 0)` } : {}) });
  const shown: (Part & { key: number | string; ghost?: boolean })[] = [...pieces.filter((p) => !(drag?.moved && drag.item === `p:${p.key}`)), ...(land ? [{ ...land, key: 'land', ghost: true }] : [])];
  const ballTop = ball.fy * box.h + ball.r * u * 0.8 > gy;
  /** Nothing on the snowman yet: the screen guide points at the first thing in the tray and shows it going onto the belly. */
  const firstDress = dressing && pieces.length === 0 && !chosen && !drag;

  return (
    <div className={dressing ? 'sci sci--glacier sm is-dress' : 'sci sci--glacier sm'}>
      <header className="cp__head">
        <h2>{s.title}</h2>
        <button className="icon-btn" onClick={() => onDone(null)} aria-label={s.back}>
          ✕
        </button>
      </header>
      <p className="cp__say" key={say}>
        {say}
      </p>

      <div className="sm__body">
        <div
          className="sm__scene"
          ref={scene}
          onClick={(e) => {
            if (!dressing || !chosen) return;
            put(chosen, e.clientX, e.clientY);
            setChosen(null);
          }}
        >
          <img className="sm__far sm__far--berg" src={artUrl('berg-twee')} alt="" draggable={false} />
          <img className="sm__far sm__far--berg2" src={artUrl('berg')} alt="" draggable={false} />
          <img className="sm__far sm__far--den" src={artUrl('sneeuwden')} alt="" draggable={false} />
          <img className="sm__far sm__far--den2" src={artUrl('sneeuwden')} alt="" draggable={false} />
          <img className="sm__far sm__far--den3" src={artUrl('sneeuwden')} alt="" draggable={false} />

          {/* The tracks the balls rolled through the snow. */}
          <svg className="sm__tracks" viewBox={`0 0 ${Math.max(1, box.w)} ${Math.max(1, box.h)}`} preserveAspectRatio="none">
            {tracks.map((k, i) => (
              <line key={i} x1={k.x1 * box.w} y1={k.y1 * box.h} x2={k.x2 * box.w} y2={k.y2 * box.h} strokeWidth={k.r * u * 1.25} />
            ))}
          </svg>

          <div className="sm__man" style={{ left: cx, top: gy }}>
            <i className="sm__shade" style={{ width: (balls[0] ?? 0.9) * u * 2.3, height: (balls[0] ?? 0.9) * u * 0.5 }} />
            {balls.map((r, i) => [
              <img key={`b${i}`} className={landed === i ? 'sm__ball is-new' : 'sm__ball'} src={artUrl(BALL)} alt="" draggable={false} style={at(0, cs[i], r * 2)} data-to={firstDress && i === 1 ? '' : undefined} />,
              ...shown.filter((p) => p.neck === i).map((p) => <img key={`n${p.key}`} className={p.ghost ? 'sm__back is-land' : 'sm__back'} src={artUrl(p.art)} alt="" draggable={false} style={at(p.x, p.y, p.w)} />),
            ])}
            {/* Where the ball you are rolling lands, and how big it is there. A tap on it puts the ball on the pile. */}
            {/* The sizer: the big circle is as big as this ball may get, the dotted one as small as it may be. */}
            {!dressing && (
              <>
                <i className="sm__aim" style={{ ...at(0, centres([...balls, size.hi])[balls.length], size.hi * 2), height: size.hi * 2 * u }} />
                <i className="sm__aim sm__aim--lo" style={{ ...at(0, centres([...balls, size.lo])[balls.length], size.lo * 2), height: size.lo * 2 * u }} />
              </>
            )}
            {!dressing && (
              <button
                className={['sm__ring', fits(ball.r) && 'is-fits', rolling && overPile(ball) && 'is-over'].filter(Boolean).join(' ')}
                style={{ ...at(0, nextY, ball.r * 2), height: ball.r * 2 * u }}
                onClick={() => !rolling && stack()}
                aria-label={s.spot}
                // Big enough: the screen guide shows the ball going onto the pile (before that, a tap that grows it).
                data-to={fits(ball.r) && !rolling ? '' : undefined}
              >
                {balls.length === 0 && <span>{s.spot}</span>}
              </button>
            )}
            {shown.map((p) => {
              const k = kindOf(p.art);
              if (!k) return null;
              if (p.ghost) return <img key={p.key} className="sm__part is-land" src={artUrl(p.art)} alt="" draggable={false} style={front(p, k)} />;
              const id = `p:${p.key}`;
              return (
                <button
                  key={p.key}
                  className={chosen === id ? 'sm__part is-picked' : 'sm__part'}
                  style={{ ...front(p, k), touchAction: 'none' }}
                  // With a thing from the tray tapped, a tap here puts that thing on top of this one.
                  onPointerDown={chosen && chosen !== id ? undefined : grab(id)}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!chosen || chosen === id) return;
                    put(chosen, e.clientX, e.clientY);
                    setChosen(null);
                  }}
                  aria-label={s.names[k.id]}
                >
                  <img src={artUrl(p.art)} alt="" draggable={false} />
                </button>
              );
            })}
          </div>

          {!dressing && (
            <button
              className={rolling ? 'sm__roll is-rolling' : 'sm__roll'}
              style={{ left: ball.fx * box.w, top: ball.fy * box.h, width: ball.r * 2 * u, zIndex: ballTop ? 6 : 2, touchAction: 'none' }}
              onPointerDown={grabBall}
              aria-label={s.ball}
              data-use={rolling ? undefined : 'ball'}
              data-use-art={BALL}
            >
              <img src={artUrl(BALL)} alt="" draggable={false} style={{ transform: `rotate(${ball.turn}deg)` }} />
            </button>
          )}
        </div>

        {dressing && (
          <div className="sm__side">
            <div className="sm__dots" role="group" aria-label={s.colour}>
              {TINTS.map((c) => (
                <button key={c} className={c === tint ? 'sm__dot is-on' : 'sm__dot'} style={{ background: COLOURS[c] }} onClick={() => {
                    play('tap');
                    setTint(c);
                  }} aria-label={s.colours[c || 'rood']} />
              ))}
            </div>
            <div className="sm__tray">
              {KINDS.map((k) => {
                const art = tinted(k, tint);
                const id = `t:${art}`;
                return (
                  <button
                    key={k.id}
                    className={['sm__item', drag?.moved && drag.item === id && 'is-lifted', chosen === id && 'is-chosen'].filter(Boolean).join(' ')}
                    onPointerDown={grab(id)}
                    style={{ touchAction: 'none' }}
                    aria-label={s.names[k.id]}
                    data-use={firstDress && k === KINDS[0] ? k.id : undefined}
                    data-use-art={art}
                  >
                    <img src={artUrl(art)} alt="" draggable={false} />
                  </button>
                );
              })}
            </div>
            <div className="sm__foot">
              <button className="btn btn--ghost" onClick={again}>
                {s.again}
              </button>
              <button className="btn btn--green btn--pulse" onClick={done}>
                {s.done}
              </button>
            </div>
          </div>
        )}
      </div>

      {debug && !dressing && (
        <button
          className="btn btn--ghost cp__debug"
          onClick={() => {
            const b = [1, 0.8, 0.6];
            setBalls(b);
            keep(b, pieces);
          }}
        >
          Debug: three balls
        </button>
      )}
      {/* In the air beside the snowman: the thing follows the finger at the size it has on the belly. */}
      {dragArt && drag && !land && <img className="sm__ghost sci__ghost" src={artUrl(dragArt)} alt="" draggable={false} style={{ left: drag.x, top: drag.y, width: (kindOf(dragArt)?.w || 1.6) * 0.8 * u }} />}
    </div>
  );
}
