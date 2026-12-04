import { useCallback, useEffect, useRef, useState } from 'react';

// Dragging things in the plastic part's screens (Sieve, FoodChain, TimeLine), the way the game's other
// drag games do it: press on a thing, and once the finger moved 8 pixels it is a drag; a picture of the thing
// follows the finger (`ghost`), and where it is let go decides: over an element with `data-drop="<key>"`
// it is dropped there. A press that never moved is a tap (the fallback). The thing you drag needs
// `touch-action: none`.

export type Ghost = { id: string; x: number; y: number };

export function usePlasticDrag(opts: {
  onDrop: (id: string, to: string, at: { x: number; y: number }) => void;
  onTap?: (id: string) => void;
}) {
  const [ghost, setGhost] = useState<Ghost | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const start = useRef<{ id: string; x: number; y: number; moved: boolean } | null>(null);
  const cb = useRef(opts);
  cb.current = opts;

  const target = (x: number, y: number): string | null => {
    const el = document.elementFromPoint(x, y)?.closest('[data-drop]');
    return el?.getAttribute('data-drop') ?? null;
  };

  useEffect(() => {
    const move = (e: PointerEvent) => {
      const s = start.current;
      if (!s) return;
      if (!s.moved && Math.hypot(e.clientX - s.x, e.clientY - s.y) < 8) return;
      s.moved = true;
      setGhost({ id: s.id, x: e.clientX, y: e.clientY });
      setOver(target(e.clientX, e.clientY));
    };
    const up = (e: PointerEvent) => {
      const s = start.current;
      if (!s) return;
      start.current = null;
      setGhost(null);
      setOver(null);
      if (!s.moved) return cb.current.onTap?.(s.id);
      const to = target(e.clientX, e.clientY);
      if (to) cb.current.onDrop(s.id, to, { x: e.clientX, y: e.clientY });
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
  }, []);

  const grab = useCallback((id: string) => (e: React.PointerEvent) => {
    e.preventDefault();
    start.current = { id, x: e.clientX, y: e.clientY, moved: false };
  }, []);

  return { ghost, over, grab };
}
