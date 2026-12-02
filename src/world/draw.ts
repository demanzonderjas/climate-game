// Hand-drawn (canvas) pieces of the world: people, windmills and small props.
// Everything is drawn with its feet at (x, y).

export const INK = '#1f3350';
type Ctx = CanvasRenderingContext2D;

/** Blends two `#rrggbb` colours. */
export function mix(a: string, b: string, p: number): string {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const q = Math.min(1, Math.max(0, p));
  const c = (shift: number) => {
    const from = (pa >> shift) & 255;
    return Math.round(from + (((pb >> shift) & 255) - from) * q);
  };
  return `rgb(${c(16)},${c(8)},${c(0)})`;
}

export function ellipse(ctx: Ctx, x: number, y: number, rx: number, ry: number) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
}

function rrect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function paint(ctx: Ctx, colour: string) {
  ctx.fillStyle = colour;
  ctx.fill();
  ctx.stroke();
}

function pen(ctx: Ctx, width = 2.5) {
  ctx.lineWidth = width;
  ctx.strokeStyle = INK;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.setLineDash([]);
}

export type Look = {
  skin: string;
  hair: string;
  shirt: string;
  pants: string;
  shoes: string;
  /** The haircut; short when left out. */
  cut?: 'short' | 'long' | 'curls' | 'tails' | 'curly' | 'bun' | 'spiky' | 'buzz' | 'mop';
  cap?: string;
  /** The kind of hat; `cap` is its colour. Without it a `cap` colour means a plain cap. */
  hat?: 'cap' | 'straw' | 'crown' | 'helmet' | 'wreath' | 'beanie' | 'goggles';
  pack?: string;
  bun?: boolean;
  glasses?: boolean;
  /** The painted people (doll.ts): a kid or a grown-up; a kid when left out. */
  body?: 'kid' | 'adult';
  /** Clothes over the T-shirt and instead of the trousers (doll.ts); a T-shirt and trousers when left out. */
  top?: 'stripes' | 'hoodie' | 'raincoat' | 'coat';
  bottom?: 'shorts' | 'skirt' | 'overalls' | 'wellies' | 'flippers';
  /** Worn over the clothes, whatever they are: Waterland's life jacket. */
  over?: 'vest';
};

export const LOOKS = {
  player: { skin: '#ffd2a6', hair: '#6b3f22', shirt: '#ffd23f', pants: '#2f6fd0', shoes: '#ff6b5e', cap: '#3fbf63', pack: '#ff8a3d' },
  oma: { skin: '#f6cfae', hair: '#cfd3dc', shirt: '#19a7a0', pants: '#7a5ea8', shoes: '#55698a', bun: true, glasses: true, body: 'adult', bottom: 'skirt' },
  // Oma in her stall on IJseiland: a warm coat, a woolly hat and boots.
  omaWarm: { skin: '#f6cfae', hair: '#cfd3dc', shirt: '#c8434f', pants: '#7a5ea8', shoes: '#55698a', bun: true, glasses: true, body: 'adult', top: 'coat', bottom: 'wellies', cap: '#19a7a0', hat: 'beanie' },
  // Sam the forester: dungarees and a cap.
  sam: { skin: '#ffd9b5', hair: '#f28a1e', shirt: '#35b257', pants: '#8a5a34', shoes: '#ffffff', body: 'adult', bottom: 'overalls', cap: '#3b4f7a', hat: 'cap' },
} satisfies Record<string, Look>;

/** `ride`: sitting on a bike, seen from the side: hips on the saddle at (0, -16), pedals turning with `phase`. */
export type Pose = { facing: 'down' | 'up' | 'side'; flip: boolean; phase: number; moving: boolean; time: number; ride?: boolean };

/** Where the pedals and the handlebar are, from the kid's own (0, 0) when it rides (see RIDE in engine.ts). */
export const RIDE_CRANK: [number, number] = [11.5, 20];
export const RIDE_BAR: [number, number] = [20.5, -31];

/** A bent limb from `a` to `b` (the joint bulges out to the side `bend`), drawn as a thick rounded line with an outline. */
function limb(ctx: Ctx, a: [number, number], b: [number, number], len: number, bend: number, colour: string, width: number) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const d = Math.min(len * 2 - 0.1, Math.hypot(dx, dy));
  const h = Math.sqrt(Math.max(0, len * len - (d / 2) ** 2));
  const mx = a[0] + dx / 2;
  const my = a[1] + dy / 2;
  const k: [number, number] = [mx + (-dy / (d || 1)) * h * bend, my + (dx / (d || 1)) * h * bend];
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const [c, w] of [[INK, width + 5], [colour, width]] as const) {
    ctx.strokeStyle = c;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(k[0], k[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.stroke();
  }
  ctx.restore();
}

/** `held` draws the thing the kid carries; it is called with the hands at (0, 0). */
export function drawKid(ctx: Ctx, x: number, y: number, look: Look, pose: Pose, held?: () => void) {
  const swing = pose.moving ? Math.sin(pose.phase) : 0;
  const bob = pose.moving ? Math.abs(Math.cos(pose.phase)) * 3 : Math.sin(pose.time * 2.2) * 0.8;
  const side = pose.facing === 'side';
  const up = pose.facing === 'up';

  ctx.save();
  ctx.translate(x, y);
  if (!pose.ride) {
    ctx.fillStyle = 'rgba(20,40,60,.2)';
    ellipse(ctx, 0, 0, 18, 6);
    ctx.fill();
  }
  if (pose.flip) ctx.scale(-1, 1);
  pen(ctx);

  if (pose.ride) {
    // Both legs go from the saddle down to the pedals, the knees forward; the far leg a bit darker.
    for (const [k, shade] of [[Math.PI, 0.78], [0, 1]] as const) {
      const a = pose.phase * 0.9 + k;
      const foot: [number, number] = [RIDE_CRANK[0] + Math.cos(a) * 7, RIDE_CRANK[1] + Math.sin(a) * 7];
      limb(ctx, [0, -16], foot, 20, -1, mix(INK, look.pants, shade), 9);
      ctx.save();
      ctx.translate(foot[0], foot[1]);
      rrect(ctx, -5, -4, 14, 7, 3.5);
      paint(ctx, mix(INK, look.shoes, shade));
      ctx.restore();
    }
    pen(ctx);
  }

  if (!pose.ride) for (const s of [-1, 1]) {
    const step = s * swing;
    const lift = Math.max(0, step) * 5;
    const lx = side ? step * 7 : s * 7;
    rrect(ctx, lx - 5, -19 - lift, 10, 15, 4);
    paint(ctx, look.pants);
    rrect(ctx, lx - 6, -7 - lift, side ? 15 : 12, 7, 3.5);
    paint(ctx, look.shoes);
  }

  ctx.translate(0, -bob);
  const arm = (ax: number, dy: number) => {
    rrect(ctx, ax - 4.5, -40 + dy, 9, 17, 4.5);
    paint(ctx, look.shirt);
    ellipse(ctx, ax, -21 + dy, 4.2, 4.2);
    paint(ctx, look.skin);
  };

  if (look.pack && side) {
    rrect(ctx, -20, -42, 13, 22, 5);
    paint(ctx, look.pack);
  }
  const carry = (hx: number) => {
    ctx.save();
    ctx.translate(hx, -27);
    held!();
    ctx.restore();
    pen(ctx);
  };
  if (!side && (!held || up)) {
    arm(-16, swing * 3);
    arm(16, -swing * 3);
  }
  // Walking away from us, the thing peeks out next to the body.
  if (held && up) carry(17);
  rrect(ctx, -13, -44, 26, 30, 10);
  paint(ctx, look.shirt);
  if (side && !held && pose.ride) {
    // Both hands on the handlebar.
    limb(ctx, [2, -38], RIDE_BAR, 13, 1, look.shirt, 8);
    ellipse(ctx, RIDE_BAR[0], RIDE_BAR[1], 4.2, 4.2);
    paint(ctx, look.skin);
  } else if (side && !held) arm(-swing * 6, 0);
  if (look.pack && pose.facing === 'down') {
    ctx.strokeStyle = look.pack;
    ctx.lineWidth = 4;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * 8, -42);
      ctx.lineTo(s * 9, -24);
      ctx.stroke();
    }
    pen(ctx);
  }
  if (look.pack && up) {
    rrect(ctx, -10, -42, 20, 24, 7);
    paint(ctx, look.pack);
  }

  if (held && !up) {
    // Both hands hold the thing in front of the body.
    const hx = side ? 16 : 0;
    for (const s of side ? [1] : [-1, 1]) {
      rrect(ctx, side ? -2 : s * 16 - 4.5, -40, side ? 15 : 9, side ? 9 : 13, 4.5);
      paint(ctx, look.shirt);
    }
    carry(hx);
    for (const s of side ? [0] : [-1, 1]) {
      ellipse(ctx, hx + s * 13, -24, 4.2, 4.2);
      paint(ctx, look.skin);
    }
  }

  const hy = -59;
  const cut = look.cut ?? (look.bun ? 'bun' : 'short');
  // Hair that hangs down comes before the head, so it falls from behind the face onto the shoulders.
  const long = cut === 'long' || cut === 'curls';
  if (long && !up) {
    for (const s of side ? [-1] : [-1, 1]) {
      if (cut === 'curls') {
        for (let k = 0; k < 5; k++) {
          ellipse(ctx, s * (side ? 14 : 18) + (k % 2 ? s * 2.5 : 0), hy - 6 + k * 9.5, 7.5, 7.5);
          paint(ctx, look.hair);
        }
      } else {
        rrect(ctx, s < 0 ? (side ? -21 : -23) : 11, hy - 10, side ? 16 : 12, 44, 6);
        paint(ctx, look.hair);
      }
    }
  } else if (cut === 'bun') {
    ellipse(ctx, side ? -9 : 0, hy - 17, 7, 6);
    paint(ctx, look.hair);
  } else if (cut === 'tails') {
    for (const s of side ? [-1] : [-1, 1]) {
      ellipse(ctx, s * 20, hy + 7, 6.5, 10);
      paint(ctx, look.hair);
    }
  } else if (cut === 'curly') {
    for (let i = 0; i <= 6; i++) {
      const a = Math.PI + (i / 6) * Math.PI;
      ellipse(ctx, Math.cos(a) * 16, hy - 3 + Math.sin(a) * 14, 8.5, 8.5);
      paint(ctx, look.hair);
    }
  }
  ellipse(ctx, 0, hy, 17, 16);
  paint(ctx, up ? look.hair : look.skin);
  if (long && up) {
    // Seen from behind: the hair covers the neck and the top of the back.
    if (cut === 'curls') {
      for (let k = 0; k < 5; k++) {
        for (const s of [-1, 1]) {
          ellipse(ctx, s * 15 + (k % 2 ? s * 2.5 : 0), hy - 6 + k * 9.5, 7.5, 7.5);
          paint(ctx, look.hair);
        }
      }
      for (const bx of [-8, 0, 8]) {
        ellipse(ctx, bx, hy + 33, 7.5, 7.5);
        paint(ctx, look.hair);
      }
      rrect(ctx, -14, hy - 4, 28, 36, 8);
      ctx.fillStyle = look.hair;
      ctx.fill();
    } else {
      rrect(ctx, -19, hy - 14, 38, 48, 14);
      paint(ctx, look.hair);
    }
  }
  if (!up) {
    ctx.beginPath();
    ctx.arc(0, hy, 17, Math.PI, 0);
    ctx.quadraticCurveTo(side ? 6 : 0, hy - 9, -17, hy);
    if (side) ctx.quadraticCurveTo(-19, hy + 10, -11, hy + 12);
    ctx.closePath();
    paint(ctx, look.hair);
  }
  const hat = look.cap ? (look.hat ?? 'cap') : undefined;
  if (hat === 'cap') {
    ctx.beginPath();
    ctx.arc(0, hy - 3, 17, Math.PI, 0);
    ctx.closePath();
    paint(ctx, look.cap!);
    if (!up) {
      rrect(ctx, side ? 0 : -16, hy - 7, side ? 26 : 32, 6.5, 3.2);
      paint(ctx, look.cap!);
    }
    if (pose.facing === 'down') {
      ctx.fillStyle = '#fff';
      ellipse(ctx, 0, hy - 12, 3.4, 3.4);
      ctx.fill();
    }
  } else if (hat === 'straw') {
    // A sun hat: wide brim, round top and a red ribbon.
    ellipse(ctx, 0, hy - 7, 27, 7);
    paint(ctx, look.cap!);
    ctx.beginPath();
    ctx.arc(0, hy - 8, 15, Math.PI, 0);
    ctx.closePath();
    paint(ctx, look.cap!);
    ctx.strokeStyle = '#ff6b5e';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-14, hy - 10);
    ctx.lineTo(14, hy - 10);
    ctx.stroke();
    pen(ctx);
  } else if (hat === 'crown') {
    ctx.beginPath();
    ctx.moveTo(-14, hy - 9);
    ctx.lineTo(-15, hy - 27);
    ctx.lineTo(-7, hy - 19);
    ctx.lineTo(0, hy - 30);
    ctx.lineTo(7, hy - 19);
    ctx.lineTo(15, hy - 27);
    ctx.lineTo(14, hy - 9);
    ctx.closePath();
    paint(ctx, look.cap!);
    ctx.fillStyle = '#ff6b5e';
    ellipse(ctx, 0, hy - 15, 2.6, 2.6);
    ctx.fill();
  } else if (hat === 'helmet') {
    // A bike helmet: a high round shell with air slots and a white rim.
    ctx.beginPath();
    ctx.arc(0, hy - 4, 18.5, Math.PI, 0);
    ctx.closePath();
    paint(ctx, look.cap!);
    ctx.fillStyle = 'rgba(31,51,80,.4)';
    for (const vx of [-8, 0, 8]) {
      ellipse(ctx, vx, hy - 14 + Math.abs(vx) * 0.25, 2, 4.6);
      ctx.fill();
    }
    rrect(ctx, -19.5, hy - 7, 39, 5.5, 2.7);
    paint(ctx, '#fff');
  } else if (hat === 'wreath') {
    // A flower wreath: a green band over the hair with five flowers on it.
    const at = (i: number) => ({ x: -14 + i * 7, y: hy - 9 - Math.cos(((i - 2) / 2) * (Math.PI / 2)) * 5 });
    ctx.strokeStyle = INK;
    ctx.lineWidth = 7.5;
    ctx.beginPath();
    ctx.moveTo(-17, hy - 7);
    ctx.quadraticCurveTo(0, hy - 21, 17, hy - 7);
    ctx.stroke();
    ctx.strokeStyle = '#5cc46a';
    ctx.lineWidth = 3.5;
    ctx.stroke();
    pen(ctx, 2);
    ['#fff', look.cap!, '#ff6b5e', look.cap!, '#fff'].forEach((colour, i) => {
      const p = at(i);
      ellipse(ctx, p.x, p.y, 4.6, 4.6);
      paint(ctx, colour);
      ctx.fillStyle = colour === '#fff' ? '#ffb52e' : '#fff';
      ellipse(ctx, p.x, p.y, 1.6, 1.6);
      ctx.fill();
    });
    pen(ctx);
  } else if (hat === 'beanie') {
    // A woolly hat: a pompom on top and a white turned-up edge.
    ellipse(ctx, 0, hy - 23, 5.5, 5.5);
    paint(ctx, '#fff');
    ctx.beginPath();
    ctx.arc(0, hy - 4, 18, Math.PI, 0);
    ctx.closePath();
    paint(ctx, look.cap!);
    rrect(ctx, -19.5, hy - 9, 39, 8, 4);
    paint(ctx, '#fff');
  } else if (hat === 'goggles') {
    // A diving mask pushed up on the forehead, with a snorkel next to the head.
    const tube = side ? -13 : up ? -22 : 17;
    rrect(ctx, tube, hy - 27, 5, 30, 2.5);
    paint(ctx, '#ffd23f');
    rrect(ctx, tube - 1, hy - 31, 7, 6, 3);
    paint(ctx, '#ff6b5e');
    rrect(ctx, -17.5, hy - 12, 35, 5, 2.5);
    paint(ctx, '#2b3a55');
    if (!up) {
      rrect(ctx, side ? 5 : -12, hy - 16, side ? 13 : 24, 11, 4.5);
      paint(ctx, look.cap!);
      rrect(ctx, side ? 7.5 : -9.5, hy - 13.8, side ? 8 : 19, 6.6, 3);
      ctx.fillStyle = '#c9eeff';
      ctx.fill();
    }
  }

  if (!up) {
    const eyes = side ? [8] : [-6.5, 6.5];
    ctx.fillStyle = INK;
    for (const ex of eyes) {
      ellipse(ctx, ex, hy + 3, 2.3, 2.9);
      ctx.fill();
    }
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(side ? 9 : 0, hy + 7, side ? 4 : 5.5, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,110,110,.45)';
    for (const cx of side ? [3] : [-11, 11]) {
      ellipse(ctx, cx, hy + 8, 3.2, 2.2);
      ctx.fill();
    }
    if (look.glasses) {
      ctx.lineWidth = 1.8;
      for (const ex of eyes) {
        ellipse(ctx, ex, hy + 3, 5, 5);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

/** A windmill in `stage` 0 (building place) to 3 (finished and turning). */
/** `stage` is the number of parts that are in place (0-3); the blades turn when `turning`. */
export function drawMill(ctx: Ctx, x: number, y: number, stage: number, time: number, turning = true) {
  ctx.save();
  ctx.translate(x, y);
  pen(ctx);
  ctx.fillStyle = 'rgba(20,40,60,.15)';
  ellipse(ctx, 0, 3, 31, 11);
  ctx.fill();
  if (stage === 0) ctx.setLineDash([7, 6]);
  ellipse(ctx, 0, 0, 27, 9.5);
  paint(ctx, stage === 0 ? 'rgba(255,255,255,.55)' : '#cfd6df');
  ctx.setLineDash([]);

  if (stage >= 1) {
    const h = stage === 1 ? 70 : 150;
    ctx.beginPath();
    ctx.moveTo(-7, 0);
    ctx.lineTo(7, 0);
    ctx.lineTo(3.5, -h);
    ctx.lineTo(-3.5, -h);
    ctx.closePath();
    paint(ctx, '#ffffff');
    if (stage >= 2) {
      ctx.translate(0, -h);
      if (stage >= 3) {
        ctx.save();
        ctx.rotate(turning ? time * 2.4 : 0.5);
        for (let i = 0; i < 3; i++) {
          ctx.rotate((Math.PI * 2) / 3);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(10, -28, 2, -66);
          ctx.quadraticCurveTo(-7, -30, 0, 0);
          paint(ctx, '#ffffff');
        }
        ctx.restore();
      }
      ellipse(ctx, 0, 0, 6.5, 6.5);
      paint(ctx, '#ff6b5e');
    }
  }
  ctx.restore();
}

/** A patch of bare earth; `pulse` (0..1) makes the plus sign breathe. */
/**
 * A planting place. `n` counts the work done: 0-2 digging, 3 a finished hole,
 * 4 a sapling in dry soil, 5 watered.
 */
export function drawSpot(ctx: Ctx, x: number, y: number, n: number, pulse: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = '#6f4a2c';
  ellipse(ctx, 0, 0, 26, 12);
  paint(ctx, n >= 5 ? '#7a5233' : '#9b6b43');
  if (n === 0) {
    const s = 5 + pulse * 2;
    ctx.strokeStyle = 'rgba(255,255,255,.85)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-s, 0);
    ctx.lineTo(s, 0);
    ctx.moveTo(0, -s * 0.6);
    ctx.lineTo(0, s * 0.6);
    ctx.stroke();
  } else if (n <= 3) {
    // The hole gets bigger with every scoop, and the dug-out earth piles up next to it.
    const q = n / 3;
    ellipse(ctx, 0, 0, 7 + q * 11, 3 + q * 5);
    paint(ctx, '#4a2f1c');
    ellipse(ctx, 27, 3, 5 + q * 7, 3 + q * 4);
    paint(ctx, '#9b6b43');
  }
  ctx.restore();
}

/** A blue drop in a bubble: this little tree is thirsty. */
export function drawThirst(ctx: Ctx, x: number, y: number) {
  ctx.save();
  ctx.translate(x, y);
  pen(ctx, 2);
  ellipse(ctx, 0, 0, 13, 13);
  paint(ctx, '#ffffff');
  ctx.beginPath();
  ctx.moveTo(0, -8);
  ctx.quadraticCurveTo(7, 1, 0, 7);
  ctx.quadraticCurveTo(-7, 1, 0, -8);
  ctx.fillStyle = '#3aa0e6';
  ctx.fill();
  ctx.restore();
}

/** The big switch of the factory. `pulled` goes from 0 (on) to 1 (off). */
export function drawLever(ctx: Ctx, x: number, y: number, pulled: number, size = 1.6) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  ctx.fillStyle = 'rgba(20,40,60,.16)';
  ellipse(ctx, 0, 3, 24, 7);
  ctx.fill();
  pen(ctx);
  ctx.save();
  ctx.translate(0, -14);
  ctx.rotate(-0.75 + pulled * 1.5);
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -38);
  ctx.stroke();
  pen(ctx);
  ellipse(ctx, 0, -40, 8, 8);
  paint(ctx, pulled >= 1 ? '#5cc46a' : '#ff6b5e');
  ctx.restore();
  rrect(ctx, -19, -18, 38, 18, 5);
  paint(ctx, '#f2b705');
  ctx.restore();
}

/** Oma Tine's market stall, drawn in front of her, with a sign that says what it is. */
export function drawStall(ctx: Ctx, x: number, y: number, sign: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(20,40,60,.18)';
  ellipse(ctx, 0, 2, 62, 11);
  ctx.fill();
  pen(ctx);
  for (const s of [-1, 1]) {
    rrect(ctx, s * 52 - 3.5, -98, 7, 98, 3);
    paint(ctx, '#8a5a34');
  }
  // Awning with red and white stripes
  const top = -112;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(-60 + i * 20, top);
    ctx.lineTo(-40 + i * 20, top);
    ctx.lineTo(-40 + i * 20, top + 20);
    ctx.quadraticCurveTo(-50 + i * 20, top + 32, -60 + i * 20, top + 20);
    ctx.closePath();
    paint(ctx, i % 2 ? '#ffffff' : '#ff6b5e');
  }
  // Sign on top
  ctx.font = "600 19px 'Fredoka Variable', sans-serif";
  const wide = Math.max(78, ctx.measureText(sign).width + 26);
  rrect(ctx, -wide / 2, top - 30, wide, 30, 9);
  paint(ctx, '#fff3d6');
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(sign, 0, top - 14);
  // Counter
  rrect(ctx, -58, -40, 116, 40, 7);
  paint(ctx, '#c98b4e');
  rrect(ctx, -62, -48, 124, 12, 5);
  paint(ctx, '#e0a868');
  rrect(ctx, -22, -30, 44, 22, 6);
  paint(ctx, '#fff3d6');
  drawLeaf(ctx, 0, -19, 0.8);
  ctx.restore();
}

/** The green leaf that stands for a climate point. */
export function drawLeaf(ctx: Ctx, x: number, y: number, size = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  ctx.rotate(-0.5);
  pen(ctx, 2.2);
  ctx.beginPath();
  ctx.moveTo(-11, 0);
  ctx.quadraticCurveTo(0, -12, 12, 0);
  ctx.quadraticCurveTo(0, 12, -11, 0);
  paint(ctx, '#5cc46a');
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-8, 0);
  ctx.lineTo(8, 0);
  ctx.stroke();
  ctx.restore();
}

const icons = new Map<string, string>();

/** A round portrait of a kid with this look: head and shoulders, for buttons. */
export function faceUrl(look: Look): string {
  const key = `face:${JSON.stringify(look)}`;
  const cached = icons.get(key);
  if (cached) return cached;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 168;
  const ctx = canvas.getContext('2d')!;
  // 56 units wide: room for the widest hat, with the head in the middle.
  ctx.scale(3, 3);
  drawKid(ctx, 28, 91, look, { facing: 'down', flip: false, phase: 0, moving: false, time: 0 });
  const url = canvas.toDataURL();
  icons.set(key, url);
  return url;
}

/** A picture of a kid with this look, for the wardrobe. */
export function kidUrl(look: Look): string {
  const key = `kid:${JSON.stringify(look)}`;
  const cached = icons.get(key);
  if (cached) return cached;
  const canvas = document.createElement('canvas');
  // Drawn large: the wardrobe shows this picture big on a tablet.
  canvas.width = 264;
  canvas.height = 400;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(4, 4);
  drawKid(ctx, 33, 92, look, { facing: 'down', flip: false, phase: 0, moving: false, time: 0 });
  const url = canvas.toDataURL();
  icons.set(key, url);
  return url;
}


/** The hand-drawn lever as a small picture, for the action button. */
export function iconUrl(id: string): string | null {
  if (id !== 'tool-lever') return null;
  const cached = icons.get(id);
  if (cached) return cached;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 144;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(2, 2);
  drawLever(ctx, 36, 60, 0, 1);
  const url = canvas.toDataURL();
  icons.set(id, url);
  return url;
}

export function drawPier(ctx: Ctx, x: number, y: number, w: number, h: number) {
  ctx.save();
  pen(ctx);
  rrect(ctx, x, y, w, h, 5);
  paint(ctx, '#c6935c');
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let py = y + 16; py < y + h - 4; py += 16) {
    ctx.moveTo(x + 2, py);
    ctx.lineTo(x + w - 2, py);
  }
  ctx.stroke();
  pen(ctx);
  for (const px of [x, x + w]) {
    for (const py of [y + h * 0.45, y + h - 6]) {
      ellipse(ctx, px, py, 6, 6);
      paint(ctx, '#8a5a36');
    }
  }
  ctx.restore();
}

/** Where whoever is on board stands, from the boat's (x, y): between the stern deck and the mast. */
export const BOAT_SEAT = { x: 16, y: -12 };

// The picture of the boat (art id `boat-world`, 640 × 640): how it is placed over the boat's (x, y).
const BOAT_ART = {
  scale: 0.3,
  left: 3, // the stern, in picture pixels
  bottom: 607, // the keel, in picture pixels
  /** The top of the hull, in picture pixels from stern to bow: the rail a rider stands behind. */
  rail: [[-20, 421], [200, 421], [200, 446], [349, 443], [660, 376]] as const,
};

/**
 * The sailing boat. `art` is its picture (the hand-drawn boat stands in while it loads).
 * `rider` draws whoever is on board, standing in the hull at (0, 0).
 */
export function drawBoat(ctx: Ctx, x: number, y: number, time: number, art?: HTMLImageElement, rider?: () => void) {
  ctx.save();
  ctx.translate(x, y + Math.sin(time * 1.6) * 2.5);
  // A soft shadow on the water, and little waves along the hull.
  ctx.fillStyle = 'rgba(20, 50, 90, 0.18)';
  ellipse(ctx, 30, 10, 104, 12);
  ctx.fill();
  ctx.rotate(Math.sin(time * 1.1) * 0.035);
  if (art?.naturalWidth) {
    const { scale: k, left, bottom, rail } = BOAT_ART;
    const w = art.naturalWidth * k;
    const h = art.naturalHeight * k;
    const ox = -60 - left * k;
    const oy = 14 - bottom * k;
    ctx.drawImage(art, ox, oy, w, h);
    if (rider) {
      ctx.save();
      ctx.translate(BOAT_SEAT.x, BOAT_SEAT.y);
      rider();
      ctx.restore();
      // The hull again, over the rider's legs.
      ctx.save();
      ctx.beginPath();
      rail.forEach(([px, py], i) => (i ? ctx.lineTo : ctx.moveTo).call(ctx, ox + px * k, oy + py * k));
      ctx.lineTo(ox + w + 10, oy + h + 10);
      ctx.lineTo(ox - 10, oy + h + 10);
      ctx.closePath();
      ctx.clip();
      ctx.drawImage(art, ox, oy, w, h);
      ctx.restore();
    }
    // Ripples where the hull meets the water.
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (const [wx, r] of [[-30, 0], [40, 2], [100, 4]]) {
      const dx = Math.sin(time * 1.8 + r) * 5;
      ctx.beginPath();
      ctx.moveTo(wx - 16 + dx, 14);
      ctx.quadraticCurveTo(wx + dx, 9, wx + 16 + dx, 14);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }
  pen(ctx);
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(0, -108);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(5, -104);
  ctx.quadraticCurveTo(48, -70, 50, -30);
  ctx.lineTo(5, -30);
  ctx.closePath();
  paint(ctx, '#ffffff');
  ctx.beginPath();
  ctx.moveTo(-5, -92);
  ctx.quadraticCurveTo(-34, -62, -36, -30);
  ctx.lineTo(-5, -30);
  ctx.closePath();
  paint(ctx, '#ffd23f');
  if (rider) {
    // Behind the hull, so only the top half shows.
    ctx.save();
    ctx.translate(BOAT_SEAT.x, BOAT_SEAT.y);
    rider();
    ctx.restore();
    pen(ctx);
  }
  ctx.beginPath();
  ctx.moveTo(-56, -20);
  ctx.lineTo(60, -20);
  ctx.quadraticCurveTo(52, 6, 28, 8);
  ctx.lineTo(-32, 8);
  ctx.quadraticCurveTo(-52, 4, -56, -20);
  ctx.closePath();
  paint(ctx, '#ff6b5e');
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-46, -10);
  ctx.lineTo(50, -10);
  ctx.stroke();
  ctx.restore();
}

/** A bouncing arrow that points down at something, or sideways along `angle`. */
export function drawArrow(ctx: Ctx, x: number, y: number, angle: number, size = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(size, size);
  pen(ctx, 3);
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.lineTo(-4, -15);
  ctx.lineTo(-4, -6);
  ctx.lineTo(-18, -6);
  ctx.lineTo(-18, 6);
  ctx.lineTo(-4, 6);
  ctx.lineTo(-4, 15);
  ctx.closePath();
  paint(ctx, '#ffd23f');
  ctx.restore();
}

/** A little fish, nose pointing right, its middle at (x, y). `wag` swings the tail. */
export function drawFish(ctx: Ctx, x: number, y: number, angle: number, colour: string, fin: string, wag: number, size = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(size, size);
  pen(ctx, 2.5);
  // Tail
  ctx.save();
  ctx.translate(-16, 0);
  ctx.rotate(wag * 0.35);
  ctx.beginPath();
  ctx.moveTo(2, 0);
  ctx.lineTo(-13, -11);
  ctx.quadraticCurveTo(-8, 0, -13, 11);
  ctx.closePath();
  paint(ctx, fin);
  ctx.restore();
  // Back fin
  ctx.beginPath();
  ctx.moveTo(-6, -9);
  ctx.quadraticCurveTo(0, -19, 8, -10);
  ctx.closePath();
  paint(ctx, fin);
  // Body
  ctx.beginPath();
  ctx.moveTo(22, 0);
  ctx.quadraticCurveTo(14, -13, -2, -12);
  ctx.quadraticCurveTo(-16, -10, -18, 0);
  ctx.quadraticCurveTo(-16, 10, -2, 11);
  ctx.quadraticCurveTo(14, 12, 22, 0);
  ctx.closePath();
  paint(ctx, colour);
  // A stripe and the eye
  ctx.strokeStyle = 'rgba(255,255,255,.75)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-4, -9);
  ctx.quadraticCurveTo(-1, 0, -4, 9);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ellipse(ctx, 12, -3, 4.2, 4.2);
  ctx.fill();
  ctx.fillStyle = INK;
  ellipse(ctx, 13, -3, 2.2, 2.2);
  ctx.fill();
  ctx.restore();
}

/** A bike wheel, seen from the side, around (x, y): tyre, rim and spokes, turned by `turn` (radians). */
export function drawWheel(ctx: Ctx, x: number, y: number, r: number, turn: number) {
  ctx.save();
  ctx.translate(x, y);
  ellipse(ctx, 0, 0, r + 1.2, r + 1.2);
  ctx.fillStyle = INK;
  ctx.fill();
  ellipse(ctx, 0, 0, r - 1.2, r - 1.2);
  ctx.fillStyle = '#f3dcae'; // a cream tyre, like the bikes in the pictures
  ctx.fill();
  ellipse(ctx, 0, 0, r - 4.2, r - 4.2);
  ctx.fillStyle = INK;
  ctx.fill();
  ellipse(ctx, 0, 0, r - 5.4, r - 5.4);
  ctx.fillStyle = '#eef3f8';
  ctx.fill();
  ctx.rotate(turn);
  ctx.strokeStyle = '#8796ab';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * Math.PI * 2;
    ctx.moveTo(Math.cos(a) * 2.5, Math.sin(a) * 2.5);
    ctx.lineTo(Math.cos(a + 0.35) * (r - 5.4), Math.sin(a + 0.35) * (r - 5.4));
  }
  ctx.stroke();
  // A little reflector on the spokes, so you see the wheel go round.
  ctx.fillStyle = '#ff9a3d';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(r * 0.42, -2, 6, 4, 2);
  ctx.fill();
  ctx.stroke();
  ellipse(ctx, 0, 0, 3.4, 3.4);
  ctx.fillStyle = '#b8c3d1';
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}
