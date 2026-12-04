import './Scenery.css';
import { artUrl } from './Art';

/** The illustrated landscape behind every screen. Purely decorative. */
export function Scenery({ calm = false }: { calm?: boolean }) {
  return (
    <div
      className={calm ? 'scenery scenery--calm' : 'scenery'}
      style={{ backgroundImage: `url(${artUrl('bg-home')})` }}
      aria-hidden
    >
      <div className="cloud cloud--1" />
      <div className="cloud cloud--2" />
    </div>
  );
}
