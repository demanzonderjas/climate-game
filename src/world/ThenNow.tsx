import './ThenNow.css';
import {
  useState,
  type CSSProperties,
  type MouseEvent as ReactMouseEvent,
} from "react";
import { keepsHalfway } from "../state/halfway";
import { artUrl } from "../components/Art";
import { fmt, useT } from "../i18n";
import { isles as NL } from "../i18n/nl-isles";
import { play } from "../lib/sound";
import type { AgainSpec } from "./ice";

// The photo wall by IJseiland's station: spot the difference, then and now.
//
// Two pictures of the same icy bay: long ago, and today. Six things changed because the earth got warmer:
// the glacier shrank, the sea ice is mostly gone, the polar bear is stuck on land, the snow on the mountain
// has gone, there are pools of meltwater on the ice and grass where there was snow. Tap a difference in
// either picture: it is circled in both, the ring you tapped lights up, and a note pops up beside it that
// says what it means. Tap a ring again later to read its note once more.

type Props = {
  spec: AgainSpec;
  onDone: (all: boolean) => void;
  debug?: boolean;
};

/** A round patch of a picture that counts as a difference: x, y and how far a tap may miss. */
type Zone = [number, number, number];
/** The two photos (public/art/baai-toen.webp and baai-nu.webp) are 3:2; everything here is measured on this grid. */
const W = 400;
const H = 267;
/**
 * Where each difference is in the photos. A difference can cover several patches, and not the same ones then
 * and now: the whole stretch the glacier gave up, the water where a floe used to be, the whole shore that went
 * from snow to earth. The first patch is where the ring is drawn.
 */
const DIFFS: { key: string; then: Zone[]; now: Zone[] }[] = [
  {
    key: "glacier",
    then: [
      [200, 160, 46],
      [150, 168, 30],
    ],
    now: [
      [205, 170, 46],
      [140, 182, 30],
    ],
  },
  {
    key: "floes",
    then: [
      [358, 232, 42],
      [305, 167, 28],
      [372, 172, 32],
    ],
    now: [
      [330, 225, 46],
      [254, 212, 38],
      [305, 168, 28],
      [372, 180, 32],
    ],
  },
  { key: "bear", then: [[254, 204, 34]], now: [[76, 196, 30]] },
  {
    key: "snow",
    then: [
      [296, 66, 54],
      [352, 92, 34],
    ],
    now: [
      [296, 62, 54],
      [352, 92, 34],
    ],
  },
  { key: "pools", then: [[104, 120, 32]], now: [[102, 124, 34]] },
  {
    key: "green",
    then: [
      [150, 232, 44],
      [58, 232, 46],
    ],
    now: [
      [150, 232, 44],
      [40, 240, 34],
    ],
  },
];
/** The polar bear is laid over the photos: on a floe then, on the bare shore now (x, y, width, height). */
const BEAR = { then: [226, 164, 56, 48], now: [48, 158, 56, 48] } as const;
/** After this many taps beside everything, a ring blinks round a difference still to find. */
const HINT_AFTER = 3;

/** The difference at a point of a picture: where patches overlap, the one whose middle is nearest wins. */
function diffAt(now: boolean, x: number, y: number): string | null {
  let best: string | null = null;
  let bd = 1;
  for (const f of DIFFS) {
    for (const [fx, fy, r] of now ? f.now : f.then) {
      const d = Math.hypot(x - fx, y - fy) / r;
      if (d < bd) {
        bd = d;
        best = f.key;
      }
    }
  }
  return best;
}

/** What was found so far, kept when the screen is closed halfway (emptied once everything is found). */
let kept: string[] = [];
keepsHalfway(() => {
  kept = [];
});

type BayProps = {
  now: boolean;
  found: string[];
  hint: string | null;
  /** The difference that is picked: its ring lights up in both photos. */
  sel: string | null;
  /** What the picked difference means, in the photo that was tapped: the note beside its ring. */
  note: string | null;
  miss: [number, number] | null;
  onTap: (x: number, y: number) => void;
  onClose: () => void;
};

/** One photo of the bay; `now` is how it looks today. */
function Bay({ now, found, hint, sel, note, miss, onTap, onClose }: BayProps) {
  const tap = (e: ReactMouseEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    onTap(
      ((e.clientX - r.left) / r.width) * W,
      ((e.clientY - r.top) / r.height) * H,
    );
  };
  const [bx, by, bw, bh] = now ? BEAR.now : BEAR.then;
  const ringOf = (d: (typeof DIFFS)[number]) => {
    const [x, y, r] = (now ? d.now : d.then)[0];
    return [x, y, Math.min(r, 34)] as const;
  };
  const picked = DIFFS.find((d) => d.key === sel);
  // The note sits above its ring, or below it for a ring in the top half of the photo.
  const [nx, ny, nr] = picked ? ringOf(picked) : [0, 0, 0];
  const up = ny > H / 2;
  return (
    <div className="tn__frame">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className={sel ? "tn__bay has-sel" : "tn__bay"}
        onClick={tap}
      >
        <image
          href={artUrl(now ? "baai-nu" : "baai-toen")}
          width={W}
          height={H}
          preserveAspectRatio="xMidYMid slice"
        />
        {/* The polar bear: hunting from the ice then; stuck on the shore now. */}
        <ellipse
          cx={bx + bw / 2}
          cy={by + bh - 3}
          rx={bw * 0.36}
          ry="5"
          fill="#1f3350"
          opacity="0.18"
        />
        <image
          href={artUrl(now ? "polarbear-sad" : "polarbear")}
          x={bx}
          y={by}
          width={bw}
          height={bh}
        />
        {DIFFS.filter((d) => found.includes(d.key) || d.key === hint).map(
          (d) => {
            const [x, y, r] = ringOf(d);
            const cls = !found.includes(d.key)
              ? "tn__ring is-hint"
              : d.key === sel
                ? "tn__ring is-sel"
                : "tn__ring";
            return <circle key={d.key} cx={x} cy={y} r={r} className={cls} />;
          },
        )}
        {miss && (
          <circle cx={miss[0]} cy={miss[1]} r={14} className="tn__miss" />
        )}
      </svg>
      {note && picked && (
        <div
          key={picked.key}
          className={up ? "tn__tip is-up" : "tn__tip is-down"}
          style={
            {
              "--x": `${(nx / W) * 100}%`,
              "--y": `${((up ? ny - nr : ny + nr) / H) * 100}%`,
            } as CSSProperties
          }
        >
          <p className="tn__pop" role="status" onClick={onClose}>
            {note}
          </p>
        </div>
      )}
    </div>
  );
}

export function ThenNow({ spec, onDone, debug }: Props) {
  const t = useT();
  const c = (t.isles.ijs.ice ?? NL.ijs.ice!).thenNow;
  const [found, setFound] = useState<string[]>(() =>
    spec.again
      ? DIFFS.map((d) => d.key)
      : kept.filter((k) => DIFFS.some((d) => d.key === k)),
  );
  const [say, setSay] = useState(spec.again ? c.done.join(" ") : c.intro);
  const [miss, setMiss] = useState<{
    now: boolean;
    at: [number, number];
  } | null>(null);
  /** Taps beside everything since the last find, and the difference a blinking ring points out after a few. */
  const [misses, setMisses] = useState(0);
  const [hint, setHint] = useState<string | null>(null);
  /** The difference that is picked, and the photo it was tapped in: that is where its note pops up. */
  const [sel, setSel] = useState<{ key: string; now: boolean } | null>(null);
  const all = found.length >= DIFFS.length;

  const tap = (now: boolean) => (x: number, y: number) => {
    const key = diffAt(now, x, y);
    if (key && found.includes(key)) {
      // A ring that is already there: its note again, or away with it on a second tap.
      play("tap");
      return setSel(sel?.key === key && sel.now === now ? null : { key, now });
    }
    if (all) return setSel(null);
    if (!key) {
      setSel(null);
      // Looking for differences is trying things out: a soft tick, never a wrong-answer buzz.
      play("tap");
      setMiss({ now, at: [x, y] });
      window.setTimeout(() => setMiss(null), 600);
      const n = misses + 1;
      setMisses(n);
      if (n >= HINT_AFTER) {
        setHint(DIFFS.find((d) => !found.includes(d.key))?.key ?? null);
        setSay(c.hint);
      } else setSay(c.miss);
      return;
    }
    const next = [...found, key];
    setFound(next);
    setMisses(0);
    setHint(null);
    setSel({ key, now });
    // The ring pops up round it, then the answer.
    play("pop");
    if (next.length >= DIFFS.length) {
      kept = [];
      play("win", { at: 0.15 });
      setSay(c.done.join(" "));
    } else {
      kept = next;
      play("good", { at: 0.15 });
      setSay(c.intro);
    }
  };

  return (
    <div className="sci sci--camp tn">
      <header className="cp__head">
        <h2>{c.title}</h2>
        <button
          className="icon-btn"
          onClick={() => onDone(all)}
          aria-label={c.back}
        >
          ✕
        </button>
      </header>
      <p className={say === c.miss ? "cp__say is-bad" : "cp__say"} key={say}>
        {say}
      </p>
      <div className="tn__wall">
        {[false, true].map((now) => (
          <figure
            key={String(now)}
            className={`tn__photo ${now ? "is-now" : "is-then"}${sel?.now === now ? " has-note" : ""}`}
          >
            <i className="tn__pin" />
            <Bay
              now={now}
              found={found}
              hint={hint}
              sel={sel?.key ?? null}
              note={sel && sel.now === now ? c.found[sel.key] : null}
              miss={miss && miss.now === now ? miss.at : null}
              onTap={tap(now)}
              onClose={() => setSel(null)}
            />
            <figcaption>{now ? c.now : c.then}</figcaption>
          </figure>
        ))}
      </div>
      {!all && (
        <div className="cp__meter">
          <div className="cp__bar">
            <i style={{ width: `${(found.length / DIFFS.length) * 100}%` }} />
          </div>
          <span>{fmt(c.count, { n: found.length, of: DIFFS.length })}</span>
        </div>
      )}
      {all && (
        <button
          className="btn btn--big btn--green btn--pulse sci__go"
          onClick={() => onDone(true)}
        >
          {c.back}
        </button>
      )}
      {debug && !all && (
        <button
          className="btn btn--ghost cp__debug"
          onClick={() => {
            kept = [];
            setHint(null);
            setSel(null);
            setFound(DIFFS.map((d) => d.key));
          }}
        >
          Debug: find all
        </button>
      )}
    </div>
  );
}
