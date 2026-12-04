/**
 * A point on a picture that `sprite` drew turned by `rot` (around its foot at (x, y)) and maybe mirrored,
 * taken back to where it lies on the upright, unmirrored picture: there it can be read off its shape.
 */
export function unturn(pic: { x: number; y: number; rot?: number; flip?: boolean }, wx: number, wy: number): { x: number; y: number } {
  let x = wx;
  let y = wy;
  if (pic.rot) {
    const c = Math.cos(-pic.rot);
    const s = Math.sin(-pic.rot);
    const dx = wx - pic.x;
    const dy = wy - pic.y;
    x = pic.x + dx * c - dy * s;
    y = pic.y + dx * s + dy * c;
  }
  if (pic.flip) x = 2 * pic.x - x;
  return { x, y };
}
