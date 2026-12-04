import './SeaMap.css';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { artUrl } from '../components/Art';
import { fmt, useT } from '../i18n';
import { play } from '../lib/sound';
import { useWindowSize } from '../lib/useWindowSize';
import { type Look } from './draw';
import { playerKid, useDollReady } from './doll';
import type { Hud } from './engine';
import type { P } from './geo';

// The sea with all the islands on it. This is where you choose where to sail, and
// where you see your boat make the trip. Every island is a little illustrated world
// (`map-<id>` in the art manifest) that fades from its sick picture to its healthy
// one as you heal it.
//
// Pointing at an island (mouse or keyboard) lifts it up, draws the route the boat
// would take and shows what is going on there; a click sails. With a finger the
// first tap does the pointing and the second tap sails.

const ART = ['kanjer', 'stad', 'boer', 'ijs', 'water', 'koraal'];

type Layout = {
  w: number;
  h: number;
  /** How big an island picture is, in map units. */
  size: number;
  /** The middle of every island. */
  at: P[];
  /** Open water where a fish leaps now and then: x, y and which way it goes. */
  fish: [number, number, number][];
};

/** Side by side on a wide screen, one below the other on a tall one. */
const WIDE: Layout = {
  w: 1200, h: 760, size: 205,
  at: [[125, 525], [310, 200], [505, 525], [695, 200], [890, 525], [1075, 205]],
  fish: [[40, 110, 1], [600, 350, 1], [310, 720, -1], [1150, 420, -1], [500, 70, 1]],
};
const TALL: Layout = {
  w: 640, h: 1200, size: 190,
  at: [[175, 1050], [465, 870], [175, 690], [465, 510], [175, 330], [465, 150]],
  fish: [[470, 1130, 1], [330, 610, -1], [150, 110, 1], [320, 420, 1], [330, 960, 1]],
};
const FISH_COLOURS = [['#ff9f43', '#ff6b5e'], ['#ffd23f', '#ff9f43'], ['#5ec8f2', '#3a7bd5'], ['#ff8fb1', '#e85d8a'], ['#7bd389', '#3aa25e']];

const SAIL_MS = 3400;

/**
 * The boat picture (art id `boat-world`, 640 × 640, keel at y 607) over the boat's spot, and the part
 * below its rail: drawn again over your face so you stand in the boat. See drawBoat in draw.ts.
 */
const BOAT = (() => {
  const k = 0.18;
  const x = -320 * k;
  const y = 8 - 607 * k;
  const rail = [[-20, 421], [200, 421], [200, 446], [349, 443], [660, 376], [660, 660], [-20, 660]];
  return { k, x, y, size: 640 * k, seat: x + 270 * k, rail: y + 446 * k, hull: rail.map(([px, py]) => `${x + px * k},${y + py * k}`).join(' ') };
})();
/** How tall the kid on board is, on the map. */
const KID = 48;

/** A gentle bend between two docks, so the boat sails around the islands instead of over them. */
function bendOf(a: P, b: P): P {
  return [(a[0] + b[0]) / 2 + (b[1] - a[1]) * 0.22, (a[1] + b[1]) / 2 + (a[0] - b[0]) * 0.22 + 46];
}

type Props = {
  hud: Hud;
  look: Look;
  /** Every island's name and what is the matter there. */
  names: { name: string; about: string }[];
  /** A trip that is under way: the boat sails it and then `onArrived` is called. */
  trip: { from: number; to: number } | null;
  onSail: (to: number) => void;
  onArrived: () => void;
  onClose: () => void;
  /** An island to point at as soon as the map opens (the next one, when you came from the corner button). */
  hint?: number | null;
};

export function SeaMap({ hud, look, names, trip, onSail, onArrived, onClose, hint = null }: Props) {
  useDollReady();
  const t = useT();
  const w = t.world.boat;
  const { vw, vh } = useWindowSize();
  const map = vw > vh * 1.05 ? WIDE : TALL;
  const S = map.size;
  // As big as the window allows.
  const width = Math.floor(Math.min(vw - 20, ((vh - 140) * map.w) / map.h, 1400));
  const u = width / map.w;

  /** The island the mouse (or keyboard) is on, and the one a finger tapped once. */
  const [hover, setHover] = useState<number | null>(null);
  const [picked, setPicked] = useState<number | null>(hint);
  /** A locked island that was tapped shakes its head. */
  const [nope, setNope] = useState<number | null>(null);
  const finger = useRef(false);

  // The trip: how far along it is, from 0 to 1.
  const [along, setAlong] = useState(0);
  const arrived = useRef(onArrived);
  arrived.current = onArrived;
  useEffect(() => {
    if (!trip) return;
    setAlong(0);
    setHover(null);
    setPicked(null);
    const start = performance.now();
    let frame = 0;
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      arrived.current();
    };
    const step = (now: number) => {
      const q = Math.min(1, (now - start) / SAIL_MS);
      setAlong(q);
      if (q >= 1) finish();
      else frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    // If the screen is not being drawn (the app is in the background), arrive anyway.
    const timer = window.setTimeout(finish, SAIL_MS + 1200);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, [trip]);

  /** Where the boat lies at an island: in the water at its right. */
  const dock = (i: number): P => [map.at[i][0] + S * 0.47, map.at[i][1] + S * 0.2];

  const focus = trip ? null : hover ?? picked;
  const canGo = (i: number | null): i is number => i !== null && i !== hud.isle && hud.isles[i].open;
  /** The route the boat sails now, or the one it would sail to the island you point at. */
  const goal = trip ? trip.to : canGo(focus) ? focus : null;
  const from = trip ? trip.from : hud.isle;
  let boat = dock(from);
  let heading = 1;
  let route = '';
  if (goal !== null) {
    const a = dock(from);
    const b = dock(goal);
    const bend = bendOf(a, b);
    route = `M${a[0]} ${a[1]} Q${bend[0]} ${bend[1]} ${b[0]} ${b[1]}`;
    heading = b[0] >= a[0] ? 1 : -1;
    if (trip) {
      const q = along * along * (3 - 2 * along);
      boat = [(1 - q) ** 2 * a[0] + 2 * (1 - q) * q * bend[0] + q * q * b[0], (1 - q) ** 2 * a[1] + 2 * (1 - q) * q * bend[1] + q * q * b[1]];
    }
  }
  const bob = trip ? Math.sin(along * 40) * 3 : 0;

  const sail = (i: number) => {
    if (trip || i === hud.isle) return;
    if (!hud.isles[i].open) {
      setNope(i);
      window.setTimeout(() => setNope((now) => (now === i ? null : now)), 500);
      play('hmm');
      // Point at it, so the line above the map says why it is locked (a finger has no hover).
      setPicked(i);
      return;
    }
    play('tap');
    onSail(i);
  };
  const tap = (i: number) => {
    if (trip) return;
    // A finger has no hover: the first tap shows the island, the second one sails.
    if (finger.current && picked !== i && i !== hud.isle && hud.isles[i].open) {
      setPicked(i);
      play('flip');
      return;
    }
    sail(i);
  };

  // What is going on at the island you point at is told in the line above the map, so the plate under it can stay small.
  const say = trip
    ? names[trip.to].about
    : focus === null
      ? w.body
      : `${names[focus].name}: ${
          hud.isles[focus].open
            ? names[focus].about
            : // Locked: say which island has to be healthy first.
              focus > 0
              ? fmt(t.world.doeboek.locked.isle, { isle: names[focus - 1].name })
              : w.locked
        }`;

  // A locked island: what is still missing is said in red.
  const locked = !trip && focus !== null && !hud.isles[focus].open;

  return (
    <div className="sea" onPointerDown={(e) => (finger.current = e.pointerType === 'touch')}>
      <header className="sea__head">
        <h2>{trip ? fmt(w.sailing, { isle: names[trip.to].name }) : w.title}</h2>
        {!trip && (
          <button className="icon-btn" onClick={onClose} aria-label={t.common.close}>
            ✕
          </button>
        )}
      </header>
      <p className={locked ? 'sea__say is-bad' : 'sea__say'}>{say}</p>
      <div
        className={trip ? 'sea__map sea__map--trip' : 'sea__map'}
        style={{ width, height: map.h * u, '--u': `${u}px` } as CSSProperties}
        onClick={(e) => e.target === e.currentTarget && setPicked(null)}
      >
        <svg className="sea__water" viewBox={`0 0 ${map.w} ${map.h}`}>
          <defs>
            <radialGradient id="sea-light" cx="50%" cy="45%" r="65%">
              <stop offset="0" stopColor="#7fd6ff" />
              <stop offset="0.6" stopColor="#3fb0ee" />
              <stop offset="1" stopColor="#2588d6" />
            </radialGradient>
            <radialGradient id="sea-shade">
              <stop offset="0" stopColor="#0d4f8c" stopOpacity="0.35" />
              <stop offset="1" stopColor="#0d4f8c" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width={map.w} height={map.h} rx={36} fill="url(#sea-light)" />
          {/* Sparkles on the water */}
          {Array.from({ length: 22 }, (_, i) => {
            const x = ((i * 389) % (map.w - 60)) + 30;
            const y = ((i * 211) % (map.h - 60)) + 30;
            return <path key={`s${i}`} d={`M${x} ${y} q12 -10 24 0 q12 10 24 0`} className="sea__wave" style={{ animationDelay: `${-i * 0.6}s` }} />;
          })}
          {/* Deeper water under every island, so they seem to float */}
          {map.at.map(([x, y], i) => (
            <ellipse key={`d${i}`} cx={x} cy={y + S * 0.12} rx={S * 0.62} ry={S * 0.5} fill="url(#sea-shade)" />
          ))}
          {/* Fish that leap out of the water and splash back in */}
          {map.fish.map(([x, y, dir], i) => {
            const [body, fin] = FISH_COLOURS[i % FISH_COLOURS.length];
            const timing = { animationDuration: `${5.5 + i * 1.3}s`, animationDelay: `${-i * 2.1}s` };
            return (
              <g key={`fish${i}`} transform={`translate(${x} ${y}) scale(${dir} 1)`}>
                <ellipse className="sea__splash sea__splash--out" rx={18} ry={6} style={timing} />
                <ellipse className="sea__splash sea__splash--in" cx={72} rx={22} ry={7} style={timing} />
                <g className="sea__fish" style={timing}>
                  <path d="M-12 0 L-24 -9 Q-20 0 -24 9 Z" fill={fin} />
                  <path d="M-4 -7 Q1 -15 7 -8 Z" fill={fin} />
                  <path d="M17 0 Q11 -10 -2 -9 Q-13 -8 -14 0 Q-13 8 -2 9 Q11 9 17 0 Z" fill={body} />
                  <circle cx={9} cy={-2} r={3} fill="#fff" />
                  <circle cx={10} cy={-2} r={1.6} fill="#1f3350" />
                </g>
              </g>
            );
          })}
          {/* The route: dashes that run towards where you will go */}
          {route && (
            <g key={route} className="sea__routeset">
              <path d={route} className="sea__route-bed" />
              <path d={route} className="sea__route" />
              <circle cx={dock(goal!)[0]} cy={dock(goal!)[1]} r={16} className="sea__target" />
            </g>
          )}
        </svg>

        {ART.map((art, i) => {
          const now = hud.isles[i];
          const [x, y] = map.at[i];
          const here = i === hud.isle && !trip;
          const going = trip?.to === i;
          const state = here ? 'here' : now.open ? 'open' : 'locked';
          const on = focus === i || going;
          const cls = ['isle', `isle--${state}`, on && 'isle--on', nope === i && 'isle--nope'].filter(Boolean).join(' ');
          const label = here ? `${names[i].name}: ${w.here}` : now.open ? `${names[i].name}: ${now.health >= 100 ? w.visit : w.sail}` : `${names[i].name}: ${w.locked}`;
          return (
            <button
              key={art}
              type="button"
              className={cls}
              style={{ left: (x - S / 2) * u, top: (y - S / 2) * u, width: S * u, height: S * u, '--bob': `${-i * 1.3}s` } as CSSProperties}
              aria-label={label}
              aria-disabled={!now.open || here || !!trip}
              tabIndex={trip ? -1 : 0}
              onPointerEnter={(e) => e.pointerType !== 'touch' && setHover(i)}
              onPointerLeave={() => setHover((h) => (h === i ? null : h))}
              onFocus={() => setHover(i)}
              onBlur={() => setHover((h) => (h === i ? null : h))}
              onClick={() => tap(i)}
            >
              <span className="isle__ring" />
              <span className="isle__float">
                {/* Both pictures fade, so the parts only one of them has (a chimney, a tree) come and go too. */}
                <img className="isle__art" src={artUrl(`map-${art}-sick`)} alt="" draggable={false} style={{ opacity: Math.min(1, 2 - now.health / 50) }} />
                <img className="isle__art" src={artUrl(`map-${art}`)} alt="" draggable={false} style={{ opacity: Math.min(1, now.health / 50) }} />
                {!now.open && <img className="isle__fog" src={artUrl('smoke')} alt="" draggable={false} />}
                {!now.open && <img className="isle__lock" src={artUrl('lock')} alt="" draggable={false} />}
                {here && <span className="isle__pin">{w.here}</span>}
              </span>
              <span className="isle__plate">
                <span className="isle__name">{names[i].name}</span>
                {now.open && (
                  <span className="isle__health" title={`${now.health}%`}>
                    <span style={{ width: `${now.health}%` }} />
                  </span>
                )}
                {on && !trip && now.open && !here && (
                  <span className={now.health >= 100 ? 'isle__go isle__go--visit' : 'isle__go'}>
                    {now.health >= 100 ? w.visit : w.sail} ›
                  </span>
                )}
              </span>
            </button>
          );
        })}

        {/* The boat, with you on board */}
        <svg className="sea__deck" viewBox={`0 0 ${map.w} ${map.h}`}>
          <g transform={`translate(${boat[0]} ${boat[1] + bob})`}>
            <g className={trip ? 'sea__boat' : 'sea__boat sea__boat--rest'}>
              <g transform={`rotate(${trip ? Math.sin(along * 26) * 3 : 0}) scale(${heading} 1)`} style={{ transition: 'transform .35s ease' }}>
                <ellipse cx={0} cy={8} rx={46} ry={8} className="sea__wake" />
                <image href={artUrl('boat-world')} x={BOAT.x} y={BOAT.y} width={BOAT.size} height={BOAT.size} />
                {/* The whole kid (a portrait is cropped too tight), feet in the hull so only head and shoulders show. */}
                <image href={playerKid(look)} x={BOAT.seat - KID * 0.475} y={BOAT.rail + KID * 0.45 - KID * 1.2} width={KID * 0.95} height={KID * 1.2} />
                {/* The hull again, over your shoulders: you stand in the boat. */}
                <clipPath id="sea-hull">
                  <polygon points={BOAT.hull} />
                </clipPath>
                <image href={artUrl('boat-world')} x={BOAT.x} y={BOAT.y} width={BOAT.size} height={BOAT.size} clipPath="url(#sea-hull)" />
              </g>
            </g>
          </g>
        </svg>
      </div>
    </div>
  );
}
