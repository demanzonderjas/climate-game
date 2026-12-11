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

/** A globe: the language. */
export const IconGlobe = (p: P) => (
  <Icon {...p}>
    <circle cx="12" cy="12" r="9" strokeWidth="2.200" />
    <path d="M3 12h18M12 3c2.800 3 2.800 15 0 18M12 3c-2.800 3-2.800 15 0 18" strokeWidth="2" />
  </Icon>
);
