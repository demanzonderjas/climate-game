import './Albedo.css';
import { useRef, useState } from "react";
import { Art } from "../components/Art";
import { useT } from "../i18n";
import { isles as NL } from "../i18n/nl-isles";
import { play } from "../lib/sound";
import type { AgainSpec } from "./ice";
import { over, useDrag, useRun } from "./sciDrag";
import { mid } from "./GhostHand";
import { HintButton, carryPic, move, spot, useDemo } from "./useDemo";

// The blanket test in IJseiland's experiment hut: predict, then test.
//
// Two heaps of ice cubes lie on the lab bench under a heat lamp (the sun). Drag a black blanket over one
// heap and a white blanket over the other, guess under which one the ice melts fastest, and switch the
// lamp on. Both blankets get the same light, but the black one sinks down as the ice under it melts and
// water runs out from under it. Lift the blankets: under black only a little ice is left in a big puddle,
// under white nearly the whole heap. Dark soaks up warmth, white bounces light back: that is why soot
// makes snow melt faster.

type Props = {
  spec: AgainSpec;
  onDone: (ok: boolean) => void;
  debug?: boolean;
};
type Cloth = "black" | "white";
type Step = "cover" | "guess" | "lamp" | "watch" | "lift" | "done";

/** Seconds the lamp shines. */
const SHINE = 6;
/** The cubes of a heap, bottom row first: left, bottom (parts of the heap's width and height). */
const CUBES: [number, number][] = [
  [0, 0],
  [0.34, 0],
  [0.68, 0],
  [0.17, 0.3],
  [0.51, 0.3],
  [0.34, 0.6],
];
/** The folded blankets waiting in the tray. */
const FOLDED: Record<Cloth, string> = { black: "deken-zwart", white: "deken" };
/** How much of a heap melts by the end, under each blanket. */
const MELTS: Record<Cloth, number> = { black: 0.85, white: 0.2 };

export function Albedo({ onDone, debug }: Props) {
  const t = useT();
  const a = (t.isles.ijs.ice ?? NL.ijs.ice!).albedo;
  const [step, setStep] = useState<Step>("cover");
  const [say, setSay] = useState(a.lay);
  const [bad, setBad] = useState(false);
  /** Which blanket covers each heap (heap 0 on the left), and whether it was lifted off again. */
  const [cover, setCover] = useState<(Cloth | null)[]>([null, null]);
  const [lifted, setLifted] = useState<boolean[]>([false, false]);
  const heaps = useRef<(HTMLDivElement | null)[]>([]);
  /** The heap the mouse is over while you can pick one (never set by touch). */
  const [hover, setHover] = useState<number | null>(null);
  const used = (c: Cloth) => cover.includes(c);

  const lay = (c: Cloth, k: number) => {
    if (cover[k] || used(c)) return;
    play("rustle");
    const next = cover.map((s, i) => (i === k ? c : s));
    setCover(next);
    if (next.every(Boolean)) {
      setStep("guess");
      setSay(a.guess);
    }
  };
  const { drag, grab, chosen, setChosen } = useDrag<Cloth>((c, x, y) => {
    const k = heaps.current.findIndex((el) => over(el, x, y, 30));
    if (k >= 0) lay(c, k);
  });

  const guess = (k: number) => {
    if (step !== "guess") return;
    setHover(null);
    const right = cover[k] === "black";
    play(right ? "good" : "tap");
    setBad(!right);
    setSay(`${right ? a.right : a.wrong} ${a.lamp}`);
    setStep("lamp");
  };
  const q = useRun(step === "watch", SHINE, () => {
    play("good");
    setStep("lift");
    setSay(a.lift);
  });
  const shine = () => {
    if (step !== "lamp") return;
    play("click");
    // The ice starts to melt: a few drops fall while the lamp shines, sooner and sooner.
    for (const at of [0.9, 2.1, 3.2, 4.2, 5.1]) play("drip", { at, vol: 0.5 });
    setBad(false);
    setStep("watch");
    setSay(a.watch);
  };
  const lift = (k: number) => {
    if (step !== "lift" || lifted[k]) return;
    play("rustle");
    setHover(null);
    const next = lifted.map((v, i) => v || i === k);
    setLifted(next);
    if (next.every(Boolean)) {
      play("win", { at: 0.15 });
      setStep("done");
      setSay(a.done.join(" "));
    }
  };

  /** The lamp shines only while you watch; after that the melting is done. */
  const lit = step === "watch";
  const heat =
    step === "watch" ? q : step === "lift" || step === "done" ? 1 : 0;
  /** How much of heap k has melted so far (0 to 1). */
  const melted = (k: number) => (cover[k] ? MELTS[cover[k]!] * heat : 0);
  const clothName = (c: Cloth) => (c === "black" ? a.black : a.white);

  // The hand shows how: a blanket onto a bare heap; later, lifting a blanket off.
  const { show, ghost } = useDemo(
    step === "cover" || step === "lift" ? step : null,
    () => {
      if (step === "cover") {
        const c = (["black", "white"] as Cloth[]).find((k) => !used(k));
        const k = cover.findIndex((v) => !v);
        return c && k >= 0
          ? move(spot(`.al__fold--${c}`), mid(heaps.current[k]), carryPic(FOLDED[c]))
          : null;
      }
      const k = lifted.findIndex((v) => !v);
      return step === "lift" && k >= 0 ? move(mid(heaps.current[k])) : null;
    },
  );
  const hint = () => {
    play("chime");
    setBad(false);
    setSay(step === "cover" ? a.lay : step === "guess" ? a.guess : a.lift);
    show();
  };
  const hintable = step === "cover" || step === "guess" || step === "lift";

  return (
    <div className="sci sci--hut">
      <header className="cp__head">
        <h2>{a.title}</h2>
        <span className="ic__btns">
          {hintable && <HintButton onClick={hint} label={t.common.hint} />}
          <button
            className="icon-btn"
            onClick={() => onDone(step === "done")}
            aria-label={a.back}
          >
            ✕
          </button>
        </span>
      </header>
      <p className={bad ? "cp__say is-bad" : "cp__say"} key={say}>
        {say}
      </p>

      <div className="al__lab">
        <div className="al__rig">
          {/* The lamp hangs over the middle of the bench; switched on, a cone of warm light falls on both heaps. */}
          <div className={lit ? "al__lamp is-on" : "al__lamp"}>
            <Art id="warmtelamp" />
          </div>
          {lit && <i className="al__beam" />}
          <div className="al__bench">
            {[0, 1].map((k) => {
              const c = cover[k];
              const m = melted(k);
              /** Cubes still there: the top ones go first. */
              const left = Math.max(1, Math.ceil(CUBES.length * (1 - m)));
              const covered = !!c && !lifted[k];
              const pick =
                step === "guess" || (step === "lift" && !lifted[k]);
              const hot = pick && hover === k;
              return (
                <div
                  key={k}
                  ref={(el) => {
                    heaps.current[k] = el;
                  }}
                  className={[
                    "al__heap",
                    !c && chosen && "is-ready",
                    !c && "is-open",
                    pick && "is-pick",
                    hot && "is-hover",
                    pick && hover !== null && !hot && "is-other",
                    step === "lift" && "is-lift",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  onPointerEnter={(e) => {
                    if (!pick || e.pointerType === "touch") return;
                    setHover(k);
                    play("tok", { vol: 0.5 });
                  }}
                  onPointerLeave={() =>
                    setHover((h) => (h === k ? null : h))
                  }
                  onClick={() => {
                    if (!c && chosen) return lay(chosen, k);
                    if (step === "guess") return guess(k);
                    if (step === "lift") return lift(k);
                  }}
                >
                  {/* Melt water runs out over the bench. */}
                  <i
                    className="al__puddle"
                    style={{
                      transform: `translateX(-50%) scale(${0.2 + m * 1.35}, ${0.3 + m * 1.1})`,
                      opacity: m > 0.02 ? 1 : 0,
                    }}
                  />
                  {CUBES.slice(0, left).map(([x, y], i) => (
                    <span
                      key={i}
                      className="al__cube"
                      style={{
                        left: `${x * 100}%`,
                        bottom: `${y * 100 * (1 - m * 0.3)}%`,
                        transform: `scale(${1 - m * 0.35})`,
                      }}
                    >
                      <Art id="ijsblok" />
                    </span>
                  ))}
                  {/* The blanket: draped over the heap, it sinks as the ice under it melts. */}
                  {covered && (
                    <span
                      className={`al__blanket al__blanket--${c}`}
                      style={{ height: `${110 - m * 72}%` }}
                    >
                      <i />
                    </span>
                  )}
                  {c && <span className="al__name">{clothName(c)}</span>}
                  {/* What a click here would do: your guess, or lifting this blanket. */}
                  {hot && c && (
                    <span className="al__tip">
                      {step === "guess" ? a.pick[c] : a.peek}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {step === "cover" && (
        <div className="al__tray">
          {(["black", "white"] as Cloth[]).map((c) =>
            used(c) ? (
              <span key={c} className="al__fold is-gone" />
            ) : (
              <button
                key={c}
                className={[
                  "al__fold",
                  `al__fold--${c}`,
                  drag?.item === c && drag.moved && "is-lifted",
                  chosen === c && "is-chosen",
                ]
                  .filter(Boolean)
                  .join(" ")}
                onPointerDown={grab(c)}
                style={{ touchAction: "none" }}
                aria-label={clothName(c)}
              >
                <Art id={FOLDED[c]} />
                <span>{clothName(c)}</span>
              </button>
            ),
          )}
        </div>
      )}
      {step === "lamp" && (
        <button
          className="btn btn--big btn--green btn--pulse sci__go"
          onClick={shine}
        >
          {a.switch}
        </button>
      )}
      {step === "done" && (
        <button
          className="btn btn--big btn--green btn--pulse sci__go"
          onClick={() => onDone(true)}
        >
          {a.back}
        </button>
      )}
      {debug && step === "cover" && (
        <button
          className="btn btn--ghost cp__debug"
          onClick={() => {
            setCover(["black", "white"]);
            setChosen(null);
            setStep("guess");
            setSay(a.guess);
          }}
        >
          Debug: cover
        </button>
      )}
      {!drag && ghost}
      {drag && drag.moved && (
        <div
          className={`al__fold al__fold--${drag.item} sci__ghost`}
          style={{ left: drag.x, top: drag.y }}
        >
          <Art id={FOLDED[drag.item]} />
        </div>
      )}
    </div>
  );
}
