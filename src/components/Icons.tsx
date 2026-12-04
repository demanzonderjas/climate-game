import type { ReactNode } from 'react';

function Icon({ children, size = 24 }: { children: ReactNode; size?: number }) {
  return (
    <svg
      className="icon"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {children}
    </svg>
  );
}

type P = { size?: number };

export const IconClose = (p: P) => (
  <Icon {...p}>
    <path d="M6 6l12 12M18 6L6 18" />
  </Icon>
);

/** Three lines: a menu. */
export const IconMenu = (p: P) => (
  <Icon {...p}>
    <path d="M5 7h14M5 12h14M5 17h14" />
  </Icon>
);

/** A light bulb: a tip. */
export const IconBulb = (p: P) => (
  <Icon {...p}>
    <path d="M9 18h6M10 21h4" />
    <path d="M12 3a6 6 0 0 0-3.500 10.900c.700.500 1 1.200 1 2.100h5c0-.900.300-1.600 1-2.100A6 6 0 0 0 12 3z" />
  </Icon>
);

/** An arrow pointing up (turn it for other directions). */
export const IconArrow = (p: P) => (
  <Icon {...p}>
    <path d="M12 20V5M5 11l7-7 7 7" />
  </Icon>
);

/** A curved arrow that goes back: undo. */
export const IconBack = (p: P) => (
  <Icon {...p}>
    <path d="M9 5L4 10l5 5" />
    <path d="M4 10h10a6 6 0 0 1 0 12h-3" />
  </Icon>
);

export const IconCheck = (p: P) => (
  <Icon {...p}>
    <path d="M4.500 12.500l5 5 10-11" />
  </Icon>
);

export const IconInfo = (p: P) => (
  <Icon {...p}>
    <path d="M12 11v7" />
    <circle cx="12" cy="6" r="0.600" fill="currentColor" />
  </Icon>
);

export const IconZoomIn = (p: P) => (
  <Icon {...p}>
    <path d="M12 5v14M5 12h14" />
  </Icon>
);

export const IconZoomOut = (p: P) => (
  <Icon {...p}>
    <path d="M5 12h14" />
  </Icon>
);

export const IconSoundOn = (p: P) => (
  <Icon {...p}>
    <path d="M4 9.500v5h3.500L12 19V5L7.500 9.500z" fill="currentColor" strokeWidth="2" />
    <path d="M15.500 9a4.500 4.500 0 0 1 0 6M18.500 6.500a8 8 0 0 1 0 11" strokeWidth="2.400" />
  </Icon>
);

export const IconSoundOff = (p: P) => (
  <Icon {...p}>
    <path d="M4 9.500v5h3.500L12 19V5L7.500 9.500z" fill="currentColor" strokeWidth="2" />
    <path d="M16 9.500l5 5M21 9.500l-5 5" strokeWidth="2.400" />
  </Icon>
);

export const IconBolt = (p: P) => (
  <Icon {...p}>
    <path d="M13.500 2.500L5 13.500h6l-1 8 8.500-11h-6z" fill="currentColor" strokeWidth="1.500" />
  </Icon>
);

export const IconHeart = ({ size = 24, on = true }: P & { on?: boolean }) => (
  <svg className={on ? 'icon heart heart--on' : 'icon heart'} viewBox="0 0 24 24" width={size} height={size} aria-hidden>
    <path
      d="M12 20.500C6.500 16.800 3 13.600 3 9.600A4.600 4.600 0 0 1 12 8a4.600 4.600 0 0 1 9 1.600c0 4-3.500 7.200-9 10.900z"
      strokeWidth="2"
      strokeLinejoin="round"
    />
  </svg>
);
