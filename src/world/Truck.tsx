import './css/quiz.css';
import './Truck.css';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import { Art, artUrl } from '../components/Art';
import { fmt, useT } from '../i18n';
import { isles as NL } from '../i18n/nl-isles';
import { play } from '../lib/sound';
import { H, HOME, TRIPS, W, type By, type P, type Trip } from './foodTrips';

// Inside the lorry on Boereneiland: crates of food from far away, and a map of the world. Tap a crate and
// watch its trip to the island: the plane, the ship or the lorry, and the puffs of dirty air it leaves on the
// way. Then drag the crate to where it belongs: 'that grows here too' or 'that cannot grow here'.
// At the end one question: which trip made the air dirtiest? Not the longest one (the apples, by ship) but
// the beans by plane. What you grew yourself and sold at the market comes from the island now: 0 km.

const VEHICLE: Record<By, string> = { plane: 'plane', boat: 'vrachtschip', truck: 'vrachtwagen' };
/** Seconds the trip takes on screen: the ship is slow, the plane quick. */
const secs = (t: Trip) => (t.by === 'plane' ? 2.2 : t.by === 'truck' ? 2.6 : 3 + t.km / 6000);
/** The three for the last question: the farthest (ship), the dirtiest (plane), and a lorry. */
const QUIZ = ['g-apple', 'bonen', 'tomaat'];

/** A smooth line through the points (Catmull-Rom as cubic Béziers); two points make a plane's arc. */
function pathOf(pts: P[]): string {
  if (pts.length === 2) {
    const [[x1, y1], [x2, y2]] = pts;
    const len = Math.hypot(x2 - x1, y2 - y1);
    // Bend it to the left of the way it flies (upwards when flying north-west).
    const cx = (x1 + x2) / 2 + ((y2 - y1) / len) * len * 0.25;
    const cy = (y1 + y2) / 2 - ((x2 - x1) / len) * len * 0.25;
    return `M${x1},${y1} Q${cx},${cy} ${x2},${y2}`;
  }
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const [p1, p2] = [pts[i], pts[i + 1]];
    const p3 = pts[i + 2] ?? p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0]},${p2[1]}`;
  }
  return d;
}

/** 19000 as 19.000 or 19,000, the way the chosen language writes it. */
const num = (n: number) => n.toLocaleString(typeof document === 'undefined' ? 'nl' : document.documentElement.lang || 'nl');

const shuffle = <T,>(list: T[]) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

type Props = {
  /** What you sold at the market already: those come from the island now. */
  sold: string[];
  debug?: boolean;
  /** `finished` when every crate was sorted and the last question answered. */
  onDone: (finished: boolean) => void;
};
type Drag = { art: string; x: number; y: number; sx: number; sy: number; moved: boolean; over: 'here' | 'far' | null };
/** The vehicle on its way: where, which way it looks, how far along (0-1). */
type Ride = { art: string; t: number; x: number; y: number; left: boolean; done: boolean; n: number };

export function Truck({ sold, debug, onDone }: Props) {
  const t = useT();
  const k = (t.isles.boer.farm ?? NL.boer.farm!).truck ?? NL.boer.farm!.truck!;
  const crates = useMemo(() => shuffle(TRIPS), []);
  const [say, setSay] = useState<{ text: string; bad?: boolean }>({ text: k.intro });
  /** Where each crate went: 'here', 'far', or still in the lorry. */
  const [put, setPut] = useState<Record<string, 'here' | 'far'>>({});
  const [ride, setRide] = useState<Ride | null>(null);
  const [quiz, setQuiz] = useState<'ask' | 'right' | null>(null);
  const [drag, setDragState] = useState<Drag | null>(null);
  const dragRef = useRef<Drag | null>(null);
  const setDrag = (d: Drag | null) => {
    dragRef.current = d;
    setDragState(d);
  };
  const pathRef = useRef<SVGPathElement>(null);
  const hereRef = useRef<HTMLDivElement>(null);
  const farRef = useRef<HTMLDivElement>(null);
  const rides = useRef(0);
  const putRef = useRef(put);
  putRef.current = put;
  const sayRef = useRef(say);
  sayRef.current = say;

  const trip = ride ? TRIPS.find((tr) => tr.art === ride.art)! : null;
  const food = (art: string) => k.foods[art];
  // Not in the last question: that is about the trips from far away, so there every crate shows its trip and smoke.
  const local = (art: string) => !quiz && sold.includes(art) && !!TRIPS.find((tr) => tr.art === art)?.grows;
  const left = crates.filter((c) => !put[c.art]);
  const sortedAll = left.length === 0;
  /** Nothing sorted yet: then the child is still told what to do with a crate (once is enough). */
  const firstCrate = Object.keys(put).length === 0;
  const firstCrateRef = useRef(firstCrate);
  firstCrateRef.current = firstCrate;
  /** 'Grow it yourself and sell it' is said once, after the first crate that grows here. */
  const sellSaid = useRef(false);

  /** Tap a crate: its trip plays on the map. */
  const show = (art: string) => {
    if (ride?.art === art && !ride.done) return;
    const tr = TRIPS.find((x) => x.art === art)!;
    const f = food(art);
    // From the island itself: just a tap. From far away: you hear what brings it.
    if (local(art)) play('tap');
    else play(tr.by === 'plane' ? 'plane' : tr.by === 'boat' ? 'horn' : 'vroom', { vol: 0.8 });
    if (local(art)) {
      setRide({ art, t: 1, x: HOME[0], y: HOME[1], left: false, done: true, n: ++rides.current });
      setSay({ text: `${fmt(k.local, { thing: f.name })}${firstCrate ? ` ${k.drag}` : ''}` });
      return;
    }
    setRide({ art, t: 0, x: tr.route[0][0], y: tr.route[0][1], left: false, done: false, n: ++rides.current });
    setSay({ text: fmt(k.trip, { thing: f.name, land: f.land, km: num(tr.km), by: k.by[tr.by] }) });
  };

  // The vehicle moves along the route; when it arrives the fact about this trip is told.
  useEffect(() => {
    if (!ride || ride.done) return;
    const tr = TRIPS.find((x) => x.art === ride.art)!;
    const n = ride.n;
    const start = performance.now();
    let raf = 0;
    let lastX = ride.x;
    const step = (now: number) => {
      const path = pathRef.current;
      if (!path) return;
      const p = Math.min(1, (now - start) / 1000 / secs(tr));
      const len = path.getTotalLength();
      const pt = path.getPointAtLength(len * p);
      const ahead = path.getPointAtLength(Math.min(len, len * p + 4));
      const goingLeft = ahead.x < pt.x - 0.01 ? true : ahead.x > pt.x + 0.01 ? false : lastX > pt.x;
      lastX = pt.x;
      setRide((r) => (r && r.n === n ? { ...r, t: p, x: pt.x, y: pt.y, left: goingLeft, done: p >= 1 } : r));
      if (p < 1) raf = requestAnimationFrame(step);
      else {
        play('good');
        const f = food(tr.art);
        // Sorted while it was still on its way: what was said about that stays.
        // So does a wrong answer: it is read first, the fact can wait for the next tap.
        if (!putRef.current[tr.art] && !sayRef.current.bad) setSay({ text: firstCrateRef.current ? `${f.fact} ${k.drag}` : f.fact });
      }
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ride?.n]);

  /** The puffs of smoke along the way, placed once the route of this trip is drawn. */
  const [puffs, setPuffs] = useState<{ at: number; x: number; y: number }[]>([]);
  useLayoutEffect(() => {
    const path = pathRef.current;
    if (!trip || local(trip.art) || !path) return setPuffs([]);
    const len = path.getTotalLength();
    setPuffs(
      Array.from({ length: trip.smoke }, (_, i) => {
        const at = (i + 0.6) / (trip.smoke + 0.2);
        const pt = path.getPointAtLength(len * at);
        return { at, x: pt.x + (i % 2 ? 9 : -9), y: pt.y - 14 - (i % 3) * 5 };
      }),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trip?.art, quiz !== null]);
  const puffsNow = ride ? puffs.filter((p) => p.at <= ride.t) : [];

  const sort = (art: string, where: 'here' | 'far') => {
    const tr = TRIPS.find((x) => x.art === art)!;
    const f = food(art);
    const right = (where === 'here') === tr.grows;
    if (!right) {
      play('bad');
      setSay({ text: f.wrong, bad: true });
      return;
    }
    play('win');
    const next = { ...put, [art]: where };
    setPut(next);
    const done = crates.every((c) => next[c.art]);
    const sell = tr.grows && !sellSaid.current;
    if (sell && !done) sellSaid.current = true;
    setSay({ text: done ? `${f.right} ${k.quiz}` : `${f.right}${sell ? ` ${k.sell}` : ''}` });
    if (done) setQuiz('ask');
  };

  const answer = (art: string) => {
    if (quiz !== 'ask') return;
    if (art === 'bonen') {
      play('win');
      setQuiz('right');
      setSay({ text: k.quizRight });
      setRide({ art, t: 1, x: HOME[0], y: HOME[1], left: false, done: true, n: ++rides.current });
    } else {
      play('bad');
      setSay({ text: k.quizWrong[art] ?? k.quizWrong.other, bad: true });
      // Show that trip again, with its smoke.
      setRide({ art, t: 1, x: HOME[0], y: HOME[1], left: false, done: true, n: ++rides.current });
    }
  };

  // Dragging a crate out of the lorry to one of the two sides.
  const grab = (art: string, e: ReactPointerEvent) => {
    if (sortedAll) return;
    // Picking up the crate whose trip is on the map already does not start it over.
    if (ride?.art !== art) show(art);
    setDrag({ art, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false, over: null });
  };
  useEffect(() => {
    if (!drag) return;
    const near = (el: HTMLElement | null, x: number, y: number) => {
      const r = el?.getBoundingClientRect();
      return !!r && x > r.left - 16 && x < r.right + 16 && y > r.top - 16 && y < r.bottom + 16;
    };
    const overOf = (x: number, y: number) => (near(hereRef.current, x, y) ? 'here' : near(farRef.current, x, y) ? 'far' : null);
    const move = (ev: PointerEvent) => {
      const d = dragRef.current;
      if (d) setDrag({ ...d, x: ev.clientX, y: ev.clientY, moved: d.moved || Math.hypot(ev.clientX - d.sx, ev.clientY - d.sy) > 8, over: overOf(ev.clientX, ev.clientY) });
    };
    const up = (ev: PointerEvent) => {
      const d = dragRef.current;
      setDrag(null);
      if (!d || !d.moved) return;
      const over = overOf(ev.clientX, ev.clientY);
      if (over) sort(d.art, over);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drag !== null]);

  /** Tap fallback: with a crate's trip on the map, tapping a side puts it there. */
  const tapSide = (where: 'here' | 'far') => {
    if (ride && !put[ride.art] && !sortedAll) sort(ride.art, where);
  };

  const pct = (x: number, y: number): CSSProperties => ({ left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%` });
  const showRoute = trip && !local(trip.art);
  const vehicle = trip && !local(trip.art) && !ride!.done;

  const crate = (art: string, cls = '') => (
    <span className={`tk__crate ${cls}`}>
      <Art id="kist" className="tk__kist" />
      <Art id={art} className="tk__food" />
      {local(art) && <span className="tk__local">0 km</span>}
    </span>
  );

  return (
    <div className="tk">
      <header className="cp__head tk__head">
        <h2>{k.title}</h2>
        <button className="icon-btn" onClick={() => onDone(quiz === 'right')} aria-label={k.back}>
          ✕
        </button>
      </header>

      <p className={say.bad ? 'cp__say is-bad' : 'cp__say'} key={say.text}>
        {say.text}
      </p>

      <div className="tk__stage">
        <div className="tk__map">
          <img className="tk__world" src={artUrl('wereldkaart')} alt="" draggable={false} />
          <svg className="tk__lines" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden>
            {showRoute && <path ref={pathRef} key={trip.art} className={`tk__route tk__route--${trip.by}`} d={pathOf(trip.route)} />}
          </svg>
          <span className="tk__home" style={pct(...HOME)}>
            <Art id="boerderij" />
            <b>{k.home}</b>
          </span>
          {showRoute && (
            <span className="tk__from" style={pct(...trip.route[0])}>
              <Art id={trip.art} />
            </span>
          )}
          {puffsNow.map((p, i) => (
            <span key={`${trip!.art}${i}`} className="tk__puff" style={pct(p.x, p.y)}>
              <Art id="smoke" />
            </span>
          ))}
          {vehicle && (
            <span className={`tk__ride tk__ride--${trip.by}${ride!.left ? ' is-left' : ''}`} style={pct(ride!.x, ride!.y)}>
              <Art id={VEHICLE[trip.by]} />
            </span>
          )}
          {trip && ride!.done && (
            <div className="tk__ticket">
              <Art id={trip.art} />
              {local(trip.art) ? (
                <span className="tk__km">0 km</span>
              ) : (
                <>
                  <Art id={VEHICLE[trip.by]} className="tk__by" />
                  <span className="tk__km">{num(trip.km)} km</span>
                  <span className="tk__smokes">
                    {Array.from({ length: trip.smoke }, (_, i) => (
                      <Art key={i} id="smoke" />
                    ))}
                  </span>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {quiz ? (
        <div className="tk__bed tk__bed--quiz">
          {QUIZ.map((art) => (
            <button key={art} className={quiz === 'right' && art === 'bonen' ? 'tk__pick is-right' : 'tk__pick'} onClick={() => answer(art)} disabled={quiz === 'right'}>
              {crate(art)}
              <Art id={VEHICLE[TRIPS.find((x) => x.art === art)!.by]} className="tk__pickBy" />
              <span className="tk__km">{num(TRIPS.find((x) => x.art === art)!.km)} km</span>
            </button>
          ))}
          {quiz === 'right' && (
            <button className="btn btn--big btn--green btn--pulse" onClick={() => onDone(true)}>
              {k.back}
            </button>
          )}
        </div>
      ) : (
        <div className="tk__bed">
          <div ref={hereRef} className={['tk__side tk__side--here', drag?.over === 'here' && 'is-over'].filter(Boolean).join(' ')} onClick={() => tapSide('here')}>
            <span className="tk__sideHead">
              <Art id="boerderij" />
              <b>{k.here}</b>
            </span>
            <span className="tk__pile">
              {crates.filter((c) => put[c.art] === 'here').map((c) => (
                <Art key={c.art} id={c.art} />
              ))}
            </span>
          </div>

          <div className="tk__load">
            {left.map((c) => (
              <button
                key={c.art}
                className={['tk__slot', ride?.art === c.art && 'is-on', drag?.art === c.art && drag.moved && 'is-lifted'].filter(Boolean).join(' ')}
                onPointerDown={(e) => grab(c.art, e)}
                style={{ touchAction: 'none' }}
                aria-label={food(c.art).name}
              >
                {crate(c.art)}
              </button>
            ))}
          </div>

          <div ref={farRef} className={['tk__side tk__side--far', drag?.over === 'far' && 'is-over'].filter(Boolean).join(' ')} onClick={() => tapSide('far')}>
            <span className="tk__sideHead">
              <Art id="g-palm" />
              <b>{k.far}</b>
            </span>
            <span className="tk__pile">
              {crates.filter((c) => put[c.art] === 'far').map((c) => (
                <Art key={c.art} id={c.art} />
              ))}
            </span>
          </div>
        </div>
      )}

      {debug && !quiz && (
        <button className="btn btn--ghost tk__debug" onClick={() => { const all = Object.fromEntries(TRIPS.map((x) => [x.art, x.grows ? 'here' : 'far'])) as Record<string, 'here' | 'far'>; setPut(all); setQuiz('ask'); setSay({ text: k.quiz }); }}>
          Debug: sorteer alles
        </button>
      )}

      {drag && drag.moved && (
        <div className="tk__ghost" style={{ left: drag.x, top: drag.y }}>
          {crate(drag.art)}
        </div>
      )}
    </div>
  );
}
