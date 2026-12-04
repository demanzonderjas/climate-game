import './Stars.css';
import '../world/css/stars.css';
import { useEffect } from 'react';
import { play } from '../lib/sound';

const STAR = 'M12 2.800l2.800 5.900 6.400.9-4.700 4.500 1.200 6.400L12 17.400l-5.700 3.100 1.200-6.400-4.700-4.500 6.400-.9z';

export function Star({ on = true, size = 20 }: { on?: boolean; size?: number }) {
  return (
    <svg className={on ? 'star star--on' : 'star'} viewBox="0 0 24 24" width={size} height={size} aria-hidden>
      <path d={STAR} strokeWidth="2.600" strokeLinejoin="round" />
    </svg>
  );
}

export function Stars({ n, big = false }: { n: number; big?: boolean }) {
  // The big stars of a result ring one by one as they pop in, each a little higher. Only the ones you earned.
  useEffect(() => {
    if (!big) return;
    for (let i = 0; i < Math.min(n, 3); i++) play('star', { at: 0.15 + i * 0.22, rate: [1, 1.12, 1.26][i] });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <span className={big ? 'stars stars--big' : 'stars'} role="img" aria-label={`${n} / 3`}>
      {[0, 1, 2].map((i) => (
        <span key={i} className="stars__slot" style={{ animationDelay: `${0.15 + i * 0.22}s` }}>
          <Star on={i < n} size={big ? 62 : 20} />
        </span>
      ))}
    </span>
  );
}
