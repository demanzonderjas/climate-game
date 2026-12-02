import { Art } from './Art';

export type Mood = 'happy' | 'wow' | 'sad' | 'think' | 'hot' | 'cold';

/** Bo the globe, the mascot of the app. */
export function Bo({ mood = 'happy', size = 120 }: { mood?: Mood; size?: number }) {
  return <Art id={`bo-${mood}`} size={size} className={`bo bo--${mood}`} label="Bo" />;
}
