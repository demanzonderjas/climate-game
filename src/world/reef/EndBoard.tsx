import { useMemo, useRef, useState } from 'react';
import { Art, artUrl } from '../../components/Art';
import { fmt } from '../../i18n';
import { play } from '../../lib/sound';
import { over, useDrag } from '../sciDrag';
import type { BoardSpec, EndingText } from './ending';
import './ending.css';

// Lani's count board (job 11): the first count and the second side by side, as bars of blocks, one pair per animal.
// The first count's bars stand on the board already (faded blocks). The child reads the tally marks of the second
// count on Lani's slate and builds its bars: drag a block from the pile onto an animal's "now" bar for every one
// counted (a tap on a bar adds one too, for who finds dragging hard). Then compare: which animal came back the
// most? Which animals were not there the first time? And from 8 on: how many more in all? Last, what it shows:
// counting shows what changed, and it changed because of everything together.

type Props = {
  spec: BoardSpec;
  text: EndingText;
  onDone: (ok: boolean) => void;
};
type Phase = 'build' | 'most' | 'new' | 'sum' | 'done';

/** Three numbers to choose from around the right one. */
function choicesFor(right: number): number[] {
  const set = new Set([right]);
  for (const d of [2, -2, 1, -1, 3]) {
    if (set.size >= 3) break;
    if (right + d > 0) set.add(right + d);
  }
  return [...set].sort((a, b) => a - b);
}

/** Tally marks: a stroke for each, the fifth across the four before it. */
function Tally({ n }: { n: number }) {
  const groups = Array.from({ length: Math.ceil(n / 5) }, (_, g) => Math.min(5, n - g * 5));
  return (
    <span className="eb__tally">
      {groups.map((m, g) => (
        <span key={g} className="eb__five">
          {Array.from({ length: Math.min(4, m) }, (_, i) => (
            <i key={i} />
          ))}
          {m === 5 && <i className="is-cross" />}
        </span>
      ))}
    </span>
  );
}

export function EndBoard({ spec, text, onDone }: Props) {
  const B = text.board;
  const names = text.names;
  const kinds = spec.kinds;
  const [built, setBuilt] = useState<number[]>(() => kinds.map(() => 0));
  const [phase, setPhase] = useState<Phase>('build');
  const [say, setSay] = useState(B.how);
  const [bad, setBad] = useState(false);
  const [shake, setShake] = useState<string | null>(null);
  const [picked, setPicked] = useState<number[]>([]);
  const bars = useRef<(HTMLDivElement | null)[]>([]);
  const rows = Math.max(4, ...spec.first, ...spec.second);
  const gain = spec.second.map((n, k) => n - spec.first[k]);
  const best = Math.max(...gain);
  const fresh = kinds.map((_, k) => k).filter((k) => spec.first[k] === 0 && spec.second[k] > 0);
  const total = [spec.first.reduce((a, b) => a + b, 0), spec.second.reduce((a, b) => a + b, 0)];
  const sumChoices = useMemo(() => choicesFor(total[1] - total[0]), [total[0], total[1]]);
  const name = (k: number) => names[kinds[k]] ?? kinds[k];

  const tell = (line: string, wrong = false) => {
    setSay(line);
    setBad(wrong);
  };
  const nudge = (id: string) => {
    setShake(id);
    window.setTimeout(() => setShake(null), 400);
  };

  /** After the bars: the questions, in turn (the sum only from grade 2 on, 8 years). */
  const after = (from: Phase) => {
    const order: Phase[] = ['most', ...(fresh.length ? (['new'] as Phase[]) : []), ...(spec.grade >= 2 ? (['sum'] as Phase[]) : []), 'done'];
    return order[order.indexOf(from) + 1] ?? 'done';
  };
  const ask = (p: Phase, before: string) => {
    setPhase(p);
    if (p === 'most') tell(`${before} ${B.most}`.trim());
    if (p === 'new') {
      setPicked([]);
      tell(`${before} ${B.newKinds}`.trim());
    }
    if (p === 'sum') tell(`${before} ${fmt(B.sum, { a: total[0], b: total[1] })}`.trim());
    if (p === 'done') {
      play('win');
      tell(`${before} ${B.why}`.trim());
    }
  };

  /** One more block on an animal's "now" bar. */
  const place = (k: number) => {
    if (phase !== 'build') return;
    if (built[k] >= spec.second[k]) {
      play('hmm');
      nudge(`bar${k}`);
      tell(B.tooMany, true);
      return;
    }
    const next = built.map((n, i) => (i === k ? n + 1 : n));
    setBuilt(next);
    play('tok');
    if (next[k] < spec.second[k]) {
      setBad(false);
      return;
    }
    play('good', { at: 0.1 });
    if (next.every((n, i) => n >= spec.second[i])) {
      play('chime', { at: 0.3 });
      ask('most', B.allBuilt);
    } else tell(fmt(B.built, { a: name(k), n: next[k] }));
  };

  const { drag, grab, chosen, setChosen } = useDrag<'block'>((_, x, y) => {
    const k = bars.current.findIndex((el) => over(el, x, y, 10));
    if (k >= 0) place(k);
    else play('pop');
  });

  /** A tap on an animal under its bars: the answer to the question at hand. */
  const pickKind = (k: number) => {
    if (phase === 'most') {
      if (gain[k] !== best) {
        play('hmm');
        nudge(`kind${k}`);
        return tell(B.mostWrong, true);
      }
      play('good');
      setPicked([k]);
      return ask(after('most'), fmt(B.mostRight, { a: name(k) }));
    }
    if (phase === 'new') {
      if (!fresh.includes(k)) {
        play('hmm');
        nudge(`kind${k}`);
        return tell(B.newWrong, true);
      }
      if (picked.includes(k)) return;
      const next = [...picked, k];
      setPicked(next);
      play('pop');
      if (fresh.every((f) => next.includes(f))) {
        play('good');
        ask(after('new'), B.newRight);
      } else setBad(false);
    }
  };

  const pickSum = (n: number) => {
    if (n !== total[1] - total[0]) {
      play('hmm');
      nudge(`sum${n}`);
      return tell(fmt(B.sumWrong, { a: total[0], b: total[1] }), true);
    }
    play('good');
    ask('done', fmt(B.sumRight, { n }));
  };

  const asking = phase === 'most' || phase === 'new';

  return (
    <div className="sci eb" style={{ backgroundImage: `url(${artUrl('riflab-binnen')})` }}>
      <header className="cp__head">
        <h2>{B.title}</h2>
        <button className="icon-btn" onClick={() => onDone(phase === 'done')} aria-label={B.back}>
          ✕
        </button>
      </header>
      <p className={bad ? 'cp__say is-bad' : 'cp__say'} key={say}>
        {say}
      </p>

      <div className="eb__main">
        {/* Lani's slate with the second count, in tally marks: what the bars are built from. */}
        <div className="eb__slate">
          {kinds.map((kind, k) => (
            <div key={kind} className="eb__row">
              <Art id={kind} />
              <Tally n={spec.second[k]} />
              {phase !== 'build' && <b>{spec.second[k]}</b>}
            </div>
          ))}
        </div>

        <div className="eb__board">
          <div className="eb__box">
            <Art id="telbord" className="eb__frame" />
            <div className="eb__chart" style={{ ['--rows' as string]: rows }}>
              <div className="eb__legend">
                <span>
                  <Art id="telblok-eerst" /> {B.first}
                </span>
                <span>
                  <Art id="telblok" /> {B.now}
                </span>
              </div>
              <div className="eb__grid">
                {Array.from({ length: rows + 1 }, (_, r) => (
                  <i key={r} style={{ bottom: `${(r / rows) * 100}%` }} />
                ))}
                {kinds.map((kind, k) => (
                  <div key={kind} className="eb__pair">
                    <div className="eb__bar is-first">
                      {Array.from({ length: spec.first[k] }, (_, i) => (
                        <Art key={i} id="telblok-eerst" />
                      ))}
                    </div>
                    <div
                      ref={(el) => {
                        bars.current[k] = el;
                      }}
                      className={[
                        'eb__bar',
                        'is-now',
                        built[k] >= spec.second[k] ? 'is-full' : '',
                        drag || chosen ? 'is-open' : '',
                        shake === `bar${k}` ? 'is-shake' : '',
                      ].join(' ')}
                      onClick={() => {
                        setChosen(null);
                        place(k);
                      }}
                    >
                      {Array.from({ length: built[k] }, (_, i) => (
                        <Art key={i} id="telblok" className={i === built[k] - 1 ? 'is-new' : ''} />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
              <div className="eb__kinds">
                {kinds.map((kind, k) => (
                  <button
                    key={kind}
                    className={['eb__kind', asking ? 'is-ask' : '', picked.includes(k) ? 'is-chosen' : '', shake === `kind${k}` ? 'is-shake' : ''].join(' ')}
                    disabled={!asking}
                    onClick={() => pickKind(k)}
                    aria-label={name(k)}
                  >
                    <Art id={kind} />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {phase === 'build' && (
        <div className={chosen ? 'eb__pile is-chosen' : 'eb__pile'} onPointerDown={grab('block')} style={{ touchAction: 'none' }}>
          <Art id="telblok" />
          <Art id="telblok" />
          <Art id="telblok" />
        </div>
      )}
      {phase === 'sum' && (
        <div className="sr__choices">
          {sumChoices.map((n) => (
            <button key={n} className={shake === `sum${n}` ? 'sr__choice is-shake' : 'sr__choice'} onClick={() => pickSum(n)}>
              {n}
            </button>
          ))}
        </div>
      )}
      {phase === 'done' && (
        <button className="btn btn--big btn--green btn--pulse sci__go" onClick={() => onDone(true)}>
          {B.done}
        </button>
      )}
      {drag?.moved && (
        <div className="sci__ghost eb__ghost" style={{ left: drag.x, top: drag.y }}>
          <Art id="telblok" />
        </div>
      )}
    </div>
  );
}
