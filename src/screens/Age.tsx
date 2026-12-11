import { Art } from '../components/Art';
import { LanguagePicker } from '../components/LanguagePicker';
import { useT } from '../i18n';
import { play } from '../lib/sound';
import { AGES } from '../state/age';
import './age.css';

/** Bo asks how old the player is: one tap on a number. The game fits its sums and words to it (see state/age.ts). */
export function Age({ now, onPick, onClose }: { now?: number | null; onPick: (age: number) => void; onClose?: () => void }) {
  const a = useT().players.age;
  return (
    <div className="players age">
      <LanguagePicker variant="corner" />
      <div className="age__ask">
        <Art id="bo-happy" className="age__bo" />
        <div className="age__bubble">
          <h2>{a.ask}</h2>
          <p>{a.why}</p>
        </div>
      </div>
      <div className="age__row">
        {AGES.map((n) => (
          <button
            key={n}
            className={n === now ? 'age__pick is-now' : 'age__pick'}
            onClick={() => {
              play('good');
              onPick(n);
            }}
          >
            {n}
          </button>
        ))}
      </div>
      {onClose && (
        <button className="w-parents w-parents--light" onClick={onClose}>
          {a.back}
        </button>
      )}
    </div>
  );
}
