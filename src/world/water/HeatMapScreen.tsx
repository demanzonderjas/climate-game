import { useEffect, useMemo, useRef, useState } from 'react';
import { artUrl } from '../../components/Art';
import { fmt, useT } from '../../i18n';
import nl from '../../i18n/water/nl-heat';
import { play } from '../../lib/sound';
import { over, useDrag } from '../sciDrag';
import type { HeatMapSpec } from './heat';
import { HEAT_BANDS, heatBand, heatRgb, type HeatPlaceId } from './heatMap';
import type { ScreenProps } from './kit';
import './heat.css';

// The heat map: the village on paper, with the six places you measured left white. Every place shows its
// degrees. You look the degrees up in the key (five colours, each with its part of the scale) and drag that
// colour onto the place, or tap the colour and then the place. A wrong colour shakes off again; after a second
// miss on a place the right colour blinks in the key. When all six are coloured you see the pattern (stone and
// dark roofs hot; water, trees and plants cool), and one press colours the rest of the village the way the
// goggles see it: there the street to school and the playground glow, which is where the shade has to come.

/** How big the map can be drawn: the room its holder has. */
function useRoom() {
  const ref = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setRoom({ w: el.clientWidth, h: el.clientHeight });
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  return { ref, room };
}

/** The picture of the heat of the whole village: one pixel for every cell, drawn smoothly over the map. */
function fieldUrl(field: HeatMapSpec['field']): string {
  const pic = document.createElement('canvas');
  pic.width = field.cols;
  pic.height = field.rows;
  const ctx = pic.getContext('2d');
  if (!ctx) return '';
  const img = ctx.createImageData(field.cols, field.rows);
  field.deg.forEach((deg, i) => {
    const [r, g, b] = heatRgb(deg);
    img.data.set([r, g, b, 255], i * 4);
  });
  ctx.putImageData(img, 0, 0);
  // Drawn big and soft, so the colours flow into each other like through the goggles.
  const big = document.createElement('canvas');
  const UP = 8;
  big.width = field.cols * UP;
  big.height = field.rows * UP;
  const soft = big.getContext('2d');
  if (!soft) return pic.toDataURL();
  soft.imageSmoothingEnabled = true;
  soft.imageSmoothingQuality = 'high';
  soft.filter = 'blur(5px)';
  soft.drawImage(pic, -UP, -UP, big.width + UP * 2, big.height + UP * 2);
  return big.toDataURL();
}

const INK = '#1f3350';

export function HeatMapScreen({ engine, debug, onClose }: ScreenProps) {
  const t = useT();
  const all = t.isles.water.water?.parts.heat ?? nl;
  const s = all.map;
  const spec = useMemo(() => engine.heat.mapSpec(), [engine]);
  const heat = useMemo(() => fieldUrl(spec.field), [spec]);
  /** Which colour each place got (its place in the key). */
  const [filled, setFilled] = useState<Partial<Record<HeatPlaceId, number>>>({});
  const [step, setStep] = useState<'colour' | 'all' | 'rest'>('colour');
  const [say, setSay] = useState(s.intro);
  const [bad, setBad] = useState(false);
  const [shake, setShake] = useState<HeatPlaceId | null>(null);
  /** The colour of the key that blinks, after a second miss on a place. */
  const [help, setHelp] = useState<number | null>(null);
  const misses = useRef<Partial<Record<HeatPlaceId, number>>>({});
  const zones = useRef<Partial<Record<HeatPlaceId, SVGElement | null>>>({});
  const { ref, room } = useRoom();
  useEffect(() => {
    if (!shake) return;
    const id = window.setTimeout(() => setShake(null), 450);
    return () => window.clearTimeout(id);
  }, [shake]);

  const count = spec.places.filter((p) => filled[p.id] !== undefined).length;
  const complete = count === spec.places.length;

  const colour = (band: number, id: HeatPlaceId) => {
    const place = spec.places.find((p) => p.id === id);
    if (!place || step !== 'colour' || filled[id] !== undefined) return;
    const right = heatBand(place.deg);
    if (band === right) {
      play('good');
      play('pop', { at: 0.1 });
      const next = { ...filled, [id]: band };
      setFilled(next);
      setHelp(null);
      setBad(false);
      if (spec.places.every((p) => next[p.id] !== undefined)) {
        play('win', { at: 0.3 });
        setStep('all');
        setSay(s.all);
      } else setSay(fmt(s.right, { place: all.places[id], deg: place.deg, colour: s.colours[band] }));
      return;
    }
    play('bad');
    const n = (misses.current[id] = (misses.current[id] ?? 0) + 1);
    setShake(id);
    setBad(true);
    // After a second miss the key shows the way.
    if (n >= 2) {
      setHelp(right);
      setSay(fmt(s.hint, { deg: place.deg }));
    } else setSay(fmt(s.wrong, { deg: place.deg, colour: s.colours[band] }));
  };

  /** A colour is let go: on the place that lies under it (the nearest, when two are close). */
  const { drag, grab, chosen, setChosen } = useDrag<number>((band, x, y) => {
    let best: HeatPlaceId | null = null;
    let near = Infinity;
    for (const p of spec.places) {
      const el = zones.current[p.id];
      if (!el || filled[p.id] !== undefined || !over(el, x, y, 8)) continue;
      const r = el.getBoundingClientRect();
      const d = Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2));
      if (d < near) [best, near] = [p.id, d];
    }
    if (best) return colour(band, best);
    play('hmm');
    setBad(false);
    setSay(s.beside);
  });
  const tap = (id: HeatPlaceId) => {
    if (step !== 'colour' || filled[id] !== undefined) return;
    if (chosen === null) {
      play('tap');
      setBad(false);
      return setSay(s.intro);
    }
    colour(chosen, id);
    setChosen(null);
  };

  const close = () => {
    engine.heat.mapDone(complete);
    onClose();
  };

  // The map: the village, drawn to fill the room there is (a little taller or wider than it really is, if that helps).
  const { box } = spec;
  // (Less the room its wooden frame and its shadow take.)
  let kx = Math.max(1, room.w - 24) / box.w;
  let ky = Math.max(1, room.h - 40) / box.h;
  ky = Math.min(ky, kx * 2.2);
  kx = Math.min(kx, ky * 1.3);
  const w = Math.max(1, box.w * kx);
  const h = Math.max(1, box.h * ky);
  /** How big the pictures are drawn. */
  const ks = kx * Math.min(1.25, Math.sqrt(ky / kx));
  const X = (x: number) => (x - box.x) * kx;
  const Y = (y: number) => (y - box.y) * ky;
  const line = (pts: [number, number][]) => pts.map(([x, y]) => `${X(x).toFixed(1)},${Y(y).toFixed(1)}`).join(' ');
  const font = Math.max(12, Math.min(22, 34 * ks));
  const shown = step === 'rest';

  const zoneFill = (id: HeatPlaceId) => (filled[id] !== undefined ? HEAT_BANDS[filled[id]!].colour : '#fff');
  const zoneProps = (id: HeatPlaceId) => ({
    ref: (el: SVGElement | null) => {
      zones.current[id] = el;
    },
    className: ['wheat-m__zone', filled[id] !== undefined && 'is-done', shake === id && 'is-shake', (drag || chosen !== null) && filled[id] === undefined && 'is-open'].filter(Boolean).join(' '),
    fill: zoneFill(id),
    onClick: () => tap(id),
  });
  /** The degrees of a place: a white tag on the map. */
  const tag = (id: HeatPlaceId, x: number, y: number) => {
    const place = spec.places.find((p) => p.id === id);
    if (!place) return null;
    const text = `${place.deg}°`;
    const tw = font * 0.62 * text.length + font * 0.9;
    return (
      <g key={`tag-${id}`} className="wheat-m__tag" transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
        <rect x={-tw / 2} y={-font * 0.75} width={tw} height={font * 1.5} rx={font * 0.75} />
        <text y={font * 0.36} fontSize={font} textAnchor="middle">
          {text}
        </text>
      </g>
    );
  };
  const oval = (kind: string) => spec.ovals.filter((o) => o.kind === kind);
  const placeProp = (id: HeatPlaceId) => spec.props.find((p) => p.place === id);
  /** The round patch behind a picture you measured. */
  const halo = (id: HeatPlaceId) => {
    const p = placeProp(id);
    if (!p) return null;
    const r = Math.max(18, p.h * ks * 0.45 + 4);
    return <circle key={`halo-${id}`} cx={X(p.x)} cy={Y(p.y) - p.h * ks * 0.42} r={r} {...zoneProps(id)} />;
  };

  return (
    <div className="sci sci--town wheat wheat--map">
      <header className="cp__head">
        <h2>{s.title}</h2>
        <button className="icon-btn" onClick={close} aria-label={s.back}>
          ✕
        </button>
      </header>
      <p className={bad ? 'cp__say is-bad' : 'cp__say'} key={say}>
        {say}
      </p>

      <div className="wheat-m__main">
        <div className="wheat-m__room" ref={ref}>
          {room.w > 0 && (
            <svg className="wheat-m__map" width={w} height={h} viewBox={`0 0 ${w.toFixed(1)} ${h.toFixed(1)}`}>
              <rect width={w} height={h} fill="#f4ecd4" />
              {/* The heat of the whole village, once you ask for it. */}
              <image href={heat} width={w} height={h} preserveAspectRatio="none" className={shown ? 'wheat-m__heat is-on' : 'wheat-m__heat'} />
              <g className={shown ? 'wheat-m__land is-heat' : 'wheat-m__land'}>
                {spec.waters.map((wt, i) => (
                  <polyline key={i} points={line(wt.line)} fill="none" stroke="#a9d3ea" strokeWidth={wt.half * 2 * ks} strokeLinecap="round" />
                ))}
                {oval('yard').map((o, i) => (
                  <ellipse key={i} cx={X(o.x)} cy={Y(o.y)} rx={o.rx * kx} ry={o.ry * ky} fill="#e6dcc6" />
                ))}
                {oval('playground').map((o, i) => (
                  <ellipse key={i} cx={X(o.x)} cy={Y(o.y)} rx={o.rx * kx} ry={o.ry * ky} fill="#cfd3da" />
                ))}
                {spec.paths.map((pts, i) => (
                  <polyline key={i} points={line(pts)} fill="none" stroke="#dcc5a4" strokeWidth={30 * ks} strokeLinecap="round" strokeLinejoin="round" />
                ))}
              </g>
              {/* The two flat places: the square and the pond. */}
              {oval('square').map((o) => (
                <ellipse key="square" cx={X(o.x)} cy={Y(o.y)} rx={o.rx * kx} ry={o.ry * ky} {...zoneProps('square')} />
              ))}
              {oval('pond').map((o) => (
                <ellipse key="pond" cx={X(o.x)} cy={Y(o.y)} rx={o.rx * kx} ry={o.ry * ky} {...zoneProps('pond')} />
              ))}
              {(['tree', 'dark', 'green', 'slide'] as HeatPlaceId[]).map(halo)}
              {/* The buildings and the trees; the ones you measured stand out. */}
              {spec.props.map((p, i) => {
                const ph = p.h * ks;
                const pw = ph * 1.6;
                return (
                  <image
                    key={i}
                    href={artUrl(p.art)}
                    x={X(p.x) - pw / 2}
                    y={Y(p.y) - ph}
                    width={pw}
                    height={ph}
                    preserveAspectRatio="xMidYMax meet"
                    className={p.place ? 'wheat-m__prop is-place' : 'wheat-m__prop'}
                  />
                );
              })}
              {spec.places.map((p) => {
                const prop = placeProp(p.id);
                return prop ? tag(p.id, X(prop.x), Y(prop.y) + font * 0.5) : tag(p.id, X(p.at[0]), Y(p.at[1]));
              })}
            </svg>
          )}
        </div>

        {step === 'colour' ? (
          <div className="wheat-m__key" aria-label={s.legend}>
            <span className="wheat-m__end">{all.scale.cool}</span>
            {HEAT_BANDS.map((band, i) => {
              const from = i > 0 ? HEAT_BANDS[i - 1].to + 1 : 0;
              const range = i === 0 ? fmt(s.upTo, { to: band.to }) : i === HEAT_BANDS.length - 1 ? fmt(s.from, { from }) : fmt(s.between, { from, to: band.to });
              return (
                <button
                  key={band.id}
                  className={['wheat-m__pen', chosen === i && 'is-chosen', drag?.moved && drag.item === i && 'is-lifted', help === i && 'is-hint'].filter(Boolean).join(' ')}
                  style={{ '--c': band.colour } as React.CSSProperties}
                  onPointerDown={grab(i)}
                >
                  <i />
                  <b>{s.colours[i]}</b>
                  <small>{range}</small>
                </button>
              );
            })}
            <span className="wheat-m__end">{all.scale.hot}</span>
          </div>
        ) : (
          <div className="wheat-m__key is-end">
            {step === 'all' ? (
              <button
                className="btn btn--big btn--green btn--pulse"
                data-use="goggles"
                onClick={() => {
                  play('whoosh');
                  setStep('rest');
                  setBad(false);
                  setSay(spec.cooled ? s.lessonCool : s.lesson);
                }}
              >
                {s.rest}
              </button>
            ) : (
              <button className="btn btn--big btn--green btn--pulse" onClick={close}>
                {s.done}
              </button>
            )}
          </div>
        )}
      </div>

      {drag?.moved && <i className="wheat-m__blob sci__ghost" style={{ left: drag.x, top: drag.y, background: HEAT_BANDS[drag.item].colour, borderColor: INK }} />}
      {debug && step === 'colour' && (
        <button
          className="btn btn--ghost cp__debug"
          onClick={() => {
            setFilled(Object.fromEntries(spec.places.map((p) => [p.id, heatBand(p.deg)])));
            setStep('all');
            setSay(s.all);
            setBad(false);
          }}
        >
          Debug: kleur
        </button>
      )}
    </div>
  );
}
