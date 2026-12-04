import './BeeHotel.css';
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Art } from '../components/Art';
import { fmt, useT } from '../i18n';
import { isles as NL } from '../i18n/nl-isles';
import { play, type SoundName } from '../lib/sound';
import { HintButton, move, spot, useDemo } from './useDemo';

// Inside the insect hotel on Boereneiland: the hotel opens up like a doll's house. Its six rooms have the
// lights off, and you only see a shadow. Tap a room: the light goes on and whoever lives there says hello
// (tap again for more). Meanwhile things happen by themselves: someone hops, the bee sneezes pollen,
// the spider bounces on its thread, and now and then a bumblebee flies by to have a look.
// A room where there is more to hear shows a little mark. Once you met everyone, one question: who eats the
// aphids? Tap the room of someone who does (three of them do). A wrong room just answers kindly. Then the
// wrap-up, and the way back.

type Props = { onDone: () => void };

/** Who may live in the hotel, by picture; every visit they are shuffled over the rooms. */
const WHO = ['metselbij', 'metselbij-slaap', 'oorworm', 'gaasvlieg', 'spinnetje', 'g-ladybug'];
/** The ones that eat aphids (the lacewing's children do): any of them is right for the last question. */
const EATS_APHIDS = ['oorworm', 'gaasvlieg', 'g-ladybug'];
/** What you hear of each of them: the bees buzz, wings flutter, little feet tick on the wood. */
const SOUND: Record<string, SoundName> = { metselbij: 'buzz', 'metselbij-slaap': 'buzz', oorworm: 'tok', gaasvlieg: 'flutter', spinnetje: 'tok', 'g-ladybug': 'flutter' };
/** The rooms, as parts of the square picture (see bijenhotel-binnen): left, top, width, height. */
const ROOMS: [number, number, number, number][] = [
  [20, 28.5, 28.5, 20], [51.3, 28.5, 28.5, 20],
  [20, 52, 28.5, 19.5], [51.3, 52, 28.5, 19.5],
  [20, 75, 28.5, 20], [51.3, 75, 28.5, 20],
];

const shuffle = <T,>(list: T[]) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

export function BeeHotel({ onDone }: Props) {
  const t = useT();
  const h = (t.isles.boer.farm ?? NL.boer.farm!).hotel;
  const rooms = useMemo(() => shuffle(WHO), []);
  const [say, setSay] = useState(h.intro);
  /** How often each room was tapped: 0 is still dark. */
  const [taps, setTaps] = useState<number[]>(() => rooms.map(() => 0));
  /** The room that jumps right now (tapped, or by itself), and a counter so the same room can jump again. */
  const [hop, setHop] = useState<{ room: number; n: number } | null>(null);
  /** A bumblebee flying by; `n` restarts its flight. */
  const [visitor, setVisitor] = useState<{ n: number; high: boolean } | null>(null);
  const [puff, setPuff] = useState<{ room: number; n: number } | null>(null);
  const n = useRef(0);
  const met = taps.filter((k) => k > 0).length;
  /** Meeting everyone, then the one question, then the end (the wrap-up is said, the way back shows). */
  const [phase, setPhase] = useState<'meet' | 'ask' | 'end'>('meet');
  /** Wrong rooms tapped for the question: after two, the right rooms light up. */
  const [misses, setMisses] = useState(0);
  const askTimer = useRef(0);
  useEffect(() => () => window.clearTimeout(askTimer.current), []);

  // The bee sneezes its pollen out; a bumblebee comes buzzing by.
  useEffect(() => {
    if (puff) play('pop', { vol: 0.6, at: 0.2 });
  }, [puff]);
  useEffect(() => {
    if (visitor) play('buzz', { vol: 0.5, rate: 0.8 });
  }, [visitor]);
  /** Whoever lives in the room lets itself be heard (the sleeping bee softly). */
  const hear = (who: string, at = 0) => play(SOUND[who] ?? 'tap', { at, vol: who === 'metselbij-slaap' ? 0.5 : 1, rate: who === 'metselbij-slaap' ? 0.8 : 1 });

  const tap = (i: number) => {
    const who = rooms[i];
    const lines = h.residents[who] ?? [];
    setHop({ room: i, n: ++n.current });
    // The question: who eats the aphids? Whoever you tap answers for themselves.
    if (phase === 'ask') {
      const reply = h.answers[who] ?? '';
      if (EATS_APHIDS.includes(who)) {
        play('win');
        setPhase('end');
        setSay(`${reply} ${h.done}`);
      } else {
        hear(who);
        setMisses((k) => k + 1);
        setSay(`${reply} ${h.askAgain}`);
        // The second miss: the right rooms light up, and the hand taps one.
        if (misses + 1 === 2) show(roomTap(rooms.findIndex((k) => EATS_APHIDS.includes(k))));
      }
      return;
    }
    // The first time the light goes on.
    if (taps[i] === 0) play('click');
    hear(who, taps[i] === 0 ? 0.12 : 0);
    if (who === 'metselbij' && taps[i] % lines.length === 2) setPuff({ room: i, n: n.current });
    const line = lines[taps[i] % lines.length] ?? '';
    setSay(line);
    const next = taps.map((k, j) => (j === i ? k + 1 : k));
    setTaps(next);
    // Everyone met: the question comes once this line was read (another tap first: it waits for that line).
    if (phase === 'meet' && next.every((k) => k > 0)) {
      window.clearTimeout(askTimer.current);
      askTimer.current = window.setTimeout(() => {
        play('good');
        setPhase('ask');
        setSay(h.ask);
      }, Math.min(7000, 2000 + line.length * 55));
    }
  };

  // Things happen by themselves every few seconds.
  useEffect(() => {
    let alive = true;
    let timer = 0;
    const tick = () => {
      if (!alive) return;
      const r = Math.random();
      if (r < 0.3) setVisitor({ n: ++n.current, high: Math.random() < 0.5 });
      else {
        const room = Math.floor(Math.random() * rooms.length);
        if (rooms[room] === 'metselbij' && Math.random() < 0.5) setPuff({ room, n: ++n.current });
        else setHop({ room, n: ++n.current });
      }
      timer = window.setTimeout(tick, 2200 + Math.random() * 2200);
    };
    timer = window.setTimeout(tick, 1500);
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, [rooms]);

  // The hand shows how: a tap on a dark room. For the question, the ? lights up who eats aphids and taps one.
  const roomTap = (k: number) => (k < 0 ? null : move(spot(`[data-room="${k}"]`)));
  const { show, ghost } = useDemo(phase === 'meet' ? 'meet' : null, () => roomTap(taps.findIndex((k) => k === 0)));
  const hint = () => {
    play('chime');
    if (phase === 'ask') {
      setMisses((k) => Math.max(k, 2));
      setSay(h.ask);
      show(roomTap(rooms.findIndex((who) => EATS_APHIDS.includes(who))));
      return;
    }
    setSay(h.intro);
    // Everyone met already: the room with more to hear.
    const dark = taps.findIndex((k) => k === 0);
    show(roomTap(dark >= 0 ? dark : taps.findIndex((k, i) => k < (h.residents[rooms[i]]?.length ?? 0))));
  };

  return (
    <div className="bh">
      <header className="cp__head bh__head">
        <h2>{h.title}</h2>
        <span className="ic__btns">
          {phase !== 'end' && <HintButton onClick={hint} label={t.common.hint} />}
          <button className="icon-btn" onClick={onDone} aria-label={h.back}>
            ✕
          </button>
        </span>
      </header>

      <p className={phase === 'ask' && misses > 0 && say.endsWith(h.askAgain) ? 'cp__say bh__say is-bad' : 'cp__say bh__say'} key={say}>
        {say}
      </p>

      {/* Once the wrap-up is said, the way back takes the place of the bar (below, it would cover the bottom rooms). */}
      {phase === 'end' ? (
        <button className="btn btn--big btn--green btn--pulse bh__back" onClick={onDone}>
          {h.back}
        </button>
      ) : (
        <div className="bh__meter">
          <div className="cp__bar">
            <i style={{ width: `${(met / rooms.length) * 100}%` }} />
          </div>
          <span>{fmt(h.count, { n: met, of: rooms.length })}</span>
        </div>
      )}

      <div className={phase === 'end' ? 'bh__stage is-done' : 'bh__stage'}>
        <img className="bh__hotel" src={`${import.meta.env.BASE_URL}art/bijenhotel-binnen.webp`} alt="" draggable={false} />
        {ROOMS.map(([x, y, w, ht], i) => {
          const who = rooms[i];
          const lit = taps[i] > 0;
          const jumping = hop?.room === i;
          return (
            <button
              key={i}
              className={['bh__room', lit && 'is-lit', phase === 'ask' && misses >= 2 && EATS_APHIDS.includes(who) && 'is-hint'].filter(Boolean).join(' ')}
              style={{ left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${ht}%` }}
              onPointerDown={() => tap(i)}
              aria-label={lit ? who : '?'}
              data-room={i}
            >
              {who === 'spinnetje' && <span className="bh__thread" />}
              <span key={jumping ? hop!.n : 'still'} className={['bh__who', `bh__who--${who}`, jumping && 'is-hop'].filter(Boolean).join(' ')}>
                <Art id={who} />
              </span>
              {who === 'metselbij-slaap' && (
                <span className="bh__zzz" aria-hidden>
                  <i>z</i>
                  <i>z</i>
                  <i>Z</i>
                </span>
              )}
              {puff?.room === i && (
                <span key={puff.n} className="bh__puff" aria-hidden>
                  {Array.from({ length: 7 }, (_, k) => (
                    <i key={k} style={{ '--k': k } as CSSProperties} />
                  ))}
                </span>
              )}
              {/* There is more to hear in this room: tap again. (Not during the question: then a tap is an answer.) */}
              {lit && phase !== 'ask' && taps[i] < (h.residents[who]?.length ?? 0) && (
                <span className="bh__more" aria-hidden>
                  …
                </span>
              )}
              {!lit && <span className="bh__dark" />}
            </button>
          );
        })}
        {visitor && (
          <button
            key={visitor.n}
            className={visitor.high ? 'bh__visitor is-high' : 'bh__visitor'}
            onPointerDown={() => {
              play('buzz');
              setSay(h.visitor);
            }}
            onAnimationEnd={() => setVisitor(null)}
            aria-label="bee"
          >
            <Art id="bee" />
          </button>
        )}
      </div>
      {ghost}
    </div>
  );
}
