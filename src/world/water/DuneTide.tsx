import { useEffect, useRef, useState } from 'react';
import { Art, artUrl } from '../../components/Art';
import { fmt, useT } from '../../i18n';
import { isles as NL } from '../../i18n/nl-isles';
import { play } from '../../lib/sound';
import { clamp, DuneCanvas, fit, INK, soft, stand, useArt, type Painter } from './DuneCanvas';
import type { ScreenProps } from './kit';

// The tide gate: read two things and decide. A cut through the river mouth: the sea on the left with the tide
// gauge in it, the gate, and behind it the harbour and the street of the town. The street lies as high as the
// red line on the gauge. Each round you read how high the sea stands (the gauge) and what the wind will do
// (Sami's forecast: a storm pushes the water up two marks), and you say: leave the gate open, or shut it.
// Then the tide comes and you see what your choice does: an open gate lets the fish and the boat through, but
// also the sea when it reaches the red line (water in the street, to the ankles); a shut gate keeps the street
// dry, but shut for nothing it keeps the fish and the boat out. A wrong choice is played again; after a second
// one the sum is counted out on the gauge and only the right button is left. Nothing moves on by a timer.

/** The rounds: the mark the sea stands at, and how many marks the wind pushes it up. The last is "tonight". */
const ROUNDS: { tide: number; push: number }[] = [
  { tide: 2, push: 0 },
  { tide: 4, push: 2 },
  { tide: 4, push: 0 },
  { tide: 2, push: 2 },
  { tide: 3, push: 2 },
];
/** The mark of the red line: the street lies this high. */
const RED = 5;
/** How long the doors take, when the water starts to rise and how long that takes, and when the round is over (seconds). */
const DOOR = 0.8;
const RISE_AT = 0.9;
const RISE = 2.4;
const OVER = 4;

/** The drawing: 440 tall, and 800 wide on a wide screen or 520 on a narrow one. A mark is `UNIT` tall, mark 0 is the bed. */
const VH = 440;
const BED = 384;
const UNIT = 44;
const yOf = (mark: number) => BED - mark * UNIT;
const WATER = '#5cc0f0';

/** The picture is fitted to the height: on a wider screen the sea and the street simply go on to both sides. */
const EDGE = 320;

type Scene = { tide: number; push: number; shut: boolean | null; run: number; over: boolean; help: boolean; red: string };

function paintScene(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, sc: Scene, art: Record<string, HTMLImageElement>) {
  const wide = w / h > 1.45;
  const VW = wide ? 800 : 520;
  const gaugeX = wide ? 100 : 62;
  const gateX = wide ? 340 : 218;
  const quayX = wide ? 574 : 372;
  const homes: [string, number, number][] = wide ? [['huis-a', 648, 168], ['house', 746, 128]] : [['huis-a', 452, 150]];
  ctx.save();
  fit(ctx, w, h, VW, VH);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // What the choice and the tide have done so far.
  const running = sc.shut !== null;
  const run = sc.over ? 99 : sc.run;
  const door = sc.shut ? soft(clamp(run / DOOR)) : 0;
  const rise = running ? soft(clamp((run - RISE_AT) / RISE)) : 0;
  const storm = sc.push > 0 ? rise : 0;
  const sea = sc.tide + sc.push * rise;
  const inside = sc.shut ? sc.tide : sea;
  const total = sc.tide + sc.push;
  const flood = !sc.shut && total >= RED ? clamp((rise - 0.75) / 0.25) : 0;
  const through = running && !sc.shut && total < RED ? clamp((run - RISE_AT) / (RISE + 0.6)) : 0;

  // Sky: it darkens when the storm comes.
  ctx.fillStyle = `rgba(70,84,110,${0.5 * storm})`;
  ctx.fillRect(-EDGE, -400, VW + 2 * EDGE, 400 + VH + 40);

  // The ground: the sandy bed of the sea and the harbour, the quay wall, and the street as high as the red line.
  ctx.fillStyle = '#e7cf8e';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(-EDGE, VH + 10);
  ctx.lineTo(-EDGE, BED);
  ctx.lineTo(quayX, BED);
  ctx.lineTo(quayX, VH + 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#b3bac3';
  ctx.beginPath();
  ctx.moveTo(quayX, VH + 10);
  ctx.lineTo(quayX, yOf(RED));
  ctx.lineTo(VW + EDGE, yOf(RED));
  ctx.lineTo(VW + EDGE, VH + 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Stones in the wall.
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(31,51,80,.35)';
  ctx.beginPath();
  for (let y = yOf(RED) + 26; y < VH; y += 26) {
    ctx.moveTo(quayX + 2, y);
    ctx.lineTo(VW + EDGE, y);
  }
  ctx.stroke();
  ctx.fillStyle = '#d9dee4';
  ctx.fillRect(quayX + 2, yOf(RED) + 2, VW + EDGE - quayX, 8);

  // The houses on the street.
  for (const [id, x, tall] of homes) stand(ctx, art[id], x, yOf(RED), tall, { sink: 0.09 });

  // The tide gauge: a white pole with a number at every mark, and a red band where the street begins.
  const top = yOf(6.6);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.5;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.roundRect(gaugeX - 11, top, 22, BED - top + 6, 5);
  ctx.fill();
  ctx.fillStyle = '#e8483f';
  ctx.fillRect(gaugeX - 11, yOf(RED) - 7, 22, 14);
  ctx.beginPath();
  ctx.roundRect(gaugeX - 11, top, 22, BED - top + 6, 5);
  ctx.stroke();
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath();
  ctx.roundRect(gaugeX - 14, top - 9, 28, 12, 4);
  ctx.fill();
  ctx.stroke();

  // The fish in the sea. Through an open gate they swim up the river; a shut one stops them.
  const wave = (x: number, level: number, amp: number) => yOf(level) + Math.sin(x * 0.05 + t * 2.2) * amp + Math.sin(x * 0.021 - t * 1.3) * amp * 0.6;
  for (let k = 0; k < 2; k++) {
    const home = gaugeX + 70 + k * 56;
    const wait = sc.shut ? Math.min(gateX - 40 - k * 34, home + 60 * clamp(run / 2)) : home;
    const x = wait + (quayX - 60 - k * 46 - wait) * soft(through) + Math.sin(t * 1.6 + k * 2) * 7;
    const y = Math.min(BED - 26, yOf(Math.min(sc.tide, 2) * 0.5) - 14 + k * 26) + Math.sin(t * 2.1 + k) * 4;
    stand(ctx, art.vis, x, y + 22, 46, { sink: 0.25, rot: Math.sin(t * 3 + k) * 0.06 });
  }

  // The water: the sea up to the gate, and the harbour behind it.
  const amp = 2.5 + 5 * storm;
  const water = (from: number, to: number, level: number, a: number) => {
    ctx.beginPath();
    ctx.moveTo(from, BED);
    for (let x = from; x <= to; x += 8) ctx.lineTo(x, wave(x, level, a));
    ctx.lineTo(to, wave(to, level, a));
    ctx.lineTo(to, BED);
    ctx.closePath();
    ctx.fillStyle = 'rgba(92,192,240,.62)';
    ctx.fill();
    ctx.beginPath();
    for (let x = from; x <= to; x += 8) (x === from ? ctx.moveTo : ctx.lineTo).call(ctx, x, wave(x, level, a));
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.stroke();
  };
  water(-EDGE, gateX + 11, sea, amp);
  water(gateX + 11, quayX, inside, sc.shut ? 2 : amp * 0.7);

  // Water in the street: to the ankles, no deeper.
  if (flood > 0) {
    ctx.fillStyle = 'rgba(92,192,240,.7)';
    ctx.beginPath();
    ctx.roundRect(quayX - 2, yOf(RED) - 13 * flood, VW + EDGE - quayX, 13 * flood + 2, 4);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = quayX; x <= VW + EDGE; x += 8) (x === quayX ? ctx.moveTo : ctx.lineTo).call(ctx, x, yOf(RED) - 13 * flood + Math.sin(x * 0.08 + t * 3) * 1.6);
    ctx.stroke();
  }

  // The boat in the harbour: it sails out to sea when the gate is open and the weather is calm. (In a storm that stays under the red line only the fish go through.)
  const boatX = (gateX + quayX) / 2 + 14 - ((gateX + quayX) / 2 - gaugeX - 110) * (sc.push > 0 ? 0 : soft(through));
  const boatLevel = boatX > gateX ? inside : sea;
  stand(ctx, art.punter, boatX, wave(boatX, boatLevel, 2) + 4, wide ? 150 : 118, { sink: 0.36, flip: true, rot: Math.sin(t * 1.8) * 0.03 });

  // The numbers of the gauge, over the water so they can always be read.
  ctx.font = '700 23px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  for (let m = 1; m <= 6; m++) {
    ctx.fillStyle = INK;
    ctx.fillRect(gaugeX - 11, yOf(m) - 1.5, 13, 3);
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#ffffff';
    ctx.strokeText(String(m), gaugeX + 17, yOf(m) + 1);
    ctx.fillStyle = m === RED ? '#c9302a' : INK;
    ctx.fillText(String(m), gaugeX + 17, yOf(m) + 1);
  }

  // The red line, from the gauge to the street.
  ctx.setLineDash([12, 10]);
  ctx.strokeStyle = '#e8483f';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(gaugeX + 40, yOf(RED));
  ctx.lineTo(quayX, yOf(RED));
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#ffffff';
  ctx.strokeText(sc.red, gaugeX + 44, yOf(RED) - 14);
  ctx.fillStyle = '#c9302a';
  ctx.fillText(sc.red, gaugeX + 44, yOf(RED) - 14);

  // Counting along (after a second miss), and while the wind pushes: one arrow for every mark the water goes up.
  if (sc.push > 0 && (sc.help || (running && rise < 1))) {
    const ax = gaugeX - 34;
    for (let k = 0; k < sc.push; k++) {
      const y0 = yOf(sc.tide + k) - 5;
      const y1 = yOf(sc.tide + k + 1) + 7;
      const beat = 0.75 + 0.25 * Math.sin(t * 5 - k);
      ctx.strokeStyle = `rgba(31,51,80,${beat})`;
      ctx.fillStyle = `rgba(31,51,80,${beat})`;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(ax, y0);
      ctx.lineTo(ax, y1 + 10);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(ax, y1 - 2);
      ctx.lineTo(ax - 11, y1 + 13);
      ctx.lineTo(ax + 11, y1 + 13);
      ctx.closePath();
      ctx.fill();
    }
    if (sc.help && !running) {
      // Where the water will come.
      ctx.setLineDash([6, 8]);
      ctx.strokeStyle = '#2f86c8';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(gaugeX - 46, yOf(total));
      ctx.lineTo(gateX - 6, yOf(total));
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  // The gate: two posts with the door between them. Open, the door lies down in the bed; shut, it stands up higher than any tide.
  const doorTop = yOf(6.5);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.5;
  ctx.fillStyle = '#2f7d5b';
  ctx.save();
  ctx.beginPath();
  ctx.rect(gateX - 20, -200, 62, 200 + BED);
  ctx.clip();
  const lift = (BED - doorTop) * door;
  ctx.beginPath();
  ctx.roundRect(gateX + 2, BED - lift, 18, BED - doorTop + 10, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#bfe3c9';
  ctx.fillRect(gateX + 5, BED - lift + 4, 12, 5);
  ctx.restore();
  for (const x of [gateX - 8, gateX + 20]) {
    ctx.fillStyle = '#8f98a3';
    ctx.beginPath();
    ctx.roundRect(x, doorTop - 26, 10, BED - doorTop + 30, 4);
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = '#c3cad2';
  ctx.beginPath();
  ctx.roundRect(gateX - 14, doorTop - 40, 50, 18, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#e8483f';
  ctx.fillRect(gateX - 4, doorTop - 35, 10, 8);
  ctx.fillRect(gateX + 16, doorTop - 35, 10, 8);

  // The storm itself: rain on the wind.
  if (storm > 0.05) {
    ctx.strokeStyle = `rgba(255,255,255,${0.55 * storm})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let k = 0; k < 48; k++) {
      const x = ((k * 97 + t * 420) % (VW + 2 * EDGE)) - EDGE;
      const y = (k * 53 + t * 620) % VH;
      ctx.moveTo(x, y);
      ctx.lineTo(x + 9, y + 18);
    }
    ctx.stroke();
  }
  ctx.restore();
}

type Phase = 'intro' | 'ask' | 'run' | 'result';

export function DuneTide({ engine, debug, onClose }: ScreenProps) {
  const t = useT();
  const s = (t.isles.water.water ?? NL.water.water!).parts.dune.tide;
  const [spec] = useState(() => engine.duneTideSpec());
  const art = useArt(['huis-a', 'house', 'vis', 'punter']);
  const [round, setRound] = useState(0);
  const [phase, setPhase] = useState<Phase>('intro');
  const [shut, setShut] = useState<boolean | null>(null);
  const [misses, setMisses] = useState(0);
  const [finished, setFinished] = useState(false);
  const runAt = useRef(0);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const r = ROUNDS[round];
  const last = round === ROUNDS.length - 1;
  const total = r.tide + r.push;
  const must = total >= RED;
  const right = shut === must;
  const help = misses >= 2;
  const vars = { n: r.tide, m: r.push, sum: total, red: RED };

  const say =
    phase === 'intro' ? (spec.again ? s.again : s.intro)
    : phase === 'result' ? (right ? (last && !spec.again ? s.end : shut ? s.shutGood : s.openGood) : shut ? s.shutBad : s.openBad)
    : help ? `${fmt(r.push > 0 ? s.count : s.countCalm, vars)} ${fmt(must ? s.over : s.under, vars)}`
    : last ? s.real : s.ask;
  const bad = phase === 'result' && !right;

  const choose = (close: boolean) => {
    if (phase !== 'ask') return;
    setShut(close);
    setPhase('run');
    runAt.current = performance.now();
    // The doors, and then the tide.
    if (close) {
      play('creak', { dur: DOOR });
      play('thump', { at: DOOR });
    } else play('tap');
    play('lap', { at: RISE_AT });
    if (r.push > 0) play('whoosh', { at: RISE_AT + 0.2 });
    const good = close === must;
    timer.current = window.setTimeout(() => {
      if (good) play(last ? 'win' : 'good');
      else {
        play('bad');
        if (!close) play('slosh', { at: 0.1 });
      }
      if (good && last) setFinished(true);
      setPhase('result');
    }, OVER * 1000);
  };
  const retry = () => {
    play('tap');
    setMisses(misses + 1);
    setShut(null);
    setPhase('ask');
  };
  const next = () => {
    play('tap');
    setRound(round + 1);
    setMisses(0);
    setShut(null);
    setPhase('ask');
  };
  const close = (ok: boolean) => {
    engine.duneTideDone(ok);
    onClose();
  };

  const paint: Painter = (ctx, w, h, time) =>
    paintScene(ctx, w, h, time, { tide: r.tide, push: r.push, shut: phase === 'run' || phase === 'result' ? shut : null, run: (performance.now() - runAt.current) / 1000, over: phase === 'result', help: help && phase === 'ask', red: s.red }, art);

  return (
    <div className="sci wdune" style={{ backgroundImage: `url(${artUrl('duinzee')})` }}>
      <header className="cp__head">
        <h2>{s.title}</h2>
        <button className="icon-btn" onClick={() => close(finished)} aria-label={s.back}>
          ✕
        </button>
      </header>

      <p className={bad ? 'cp__say is-bad' : 'cp__say'} key={say}>
        {say}
      </p>

      <div className="wdune-tide">
        {/* Sami's forecast: what the wind will do tonight. */}
        <div className={r.push > 0 ? 'wdune-cast is-storm' : 'wdune-cast'} key={round}>
          <Art id="kid-1" className="wdune-cast__who" />
          <div className="wdune-cast__text">
            <b>{s.forecast}</b>
            <span>{r.push > 0 ? fmt(s.storm, vars) : s.calm}</span>
          </div>
          <Art id={r.push > 0 ? 'wx-storm' : 'sun'} className="wdune-cast__wx" />
          <span className="wdune-cast__push" aria-hidden="true">
            {Array.from({ length: r.push }, (_, k) => (
              <i key={k} />
            ))}
          </span>
        </div>
        <div className="wdune-scene">
          <DuneCanvas paint={paint} className="wdune-scene__pic" />
        </div>
      </div>

      <div className="wdune-foot">
        {phase === 'intro' && (
          <button className="btn btn--big btn--green btn--pulse" onClick={() => { play('tap'); setPhase('ask'); }}>
            {s.start}
          </button>
        )}
        {phase === 'ask' && (
          <>
            <button className={help && !must ? 'btn btn--big is-hint' : 'btn btn--big'} onClick={() => choose(false)} disabled={help && must}>
              {s.open}
            </button>
            <button className={help && must ? 'btn btn--big btn--coral is-hint' : 'btn btn--big btn--coral'} onClick={() => choose(true)} disabled={help && !must}>
              {s.shut}
            </button>
          </>
        )}
        {phase === 'result' && !right && (
          <button className="btn btn--big btn--green btn--pulse" onClick={retry}>
            {s.retry}
          </button>
        )}
        {phase === 'result' && right && !last && (
          <button className="btn btn--big btn--green btn--pulse" onClick={next}>
            {s.next}
          </button>
        )}
        {phase === 'result' && right && last && (
          <button className="btn btn--big btn--green btn--pulse" onClick={() => close(true)}>
            {s.done}
          </button>
        )}
      </div>
      {debug && !finished && (
        <button className="btn btn--ghost cp__debug" onClick={() => close(true)}>
          Debug: klaar
        </button>
      )}
    </div>
  );
}
