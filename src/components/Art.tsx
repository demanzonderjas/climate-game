/** URL of an illustration from public/art (see scripts/art/manifest.mjs). */
export function artUrl(id: string): string {
  // A picture drawn in the app itself (a character's face, see faceUrl) is its own URL.
  if (id.startsWith('data:')) return id;
  return `${import.meta.env.BASE_URL}art/${id}.webp`;
}

/** One of the app's illustrations. Decorative by default: pass `label` when it carries meaning. */
export function Art({ id, size, className, label = '', style }: { id: string; size?: number; className?: string; label?: string; style?: React.CSSProperties }) {
  return (
    <img
      className={className ? `art ${className}` : 'art'}
      src={artUrl(id)}
      alt={label}
      width={size}
      height={size}
      draggable={false}
      style={style}
    />
  );
}
