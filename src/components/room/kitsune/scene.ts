/**
 * The room around the Kitsune table as seen from your seat. The camera looks
 * level, so walls and people stand upright, and sits high enough to see the
 * whole table top. CSS perspective and the drawings share these numbers, so a
 * card laid on the table in 3D lands exactly on the table that is drawn.
 *
 * World units are screen pixels at depth zero: x runs right from the middle
 * of the screen, y runs down, z comes toward you (the far side is negative).
 */

export interface Camera {
  w: number;
  h: number;
  /** Distance from the eye to the screen, the CSS perspective. */
  P: number;
  /** Eye level on screen: everything level converges here. */
  hz: number;
}

export interface OnScreen {
  x: number;
  y: number;
  /** How much a thing at this depth is scaled. */
  s: number;
}

export function toScreen(c: Camera, x: number, y: number, z: number): OnScreen {
  const s = c.P / (c.P - z);
  return { x: c.w / 2 + x * s, y: c.hz + (y - c.hz) * s, s };
}

/** Where someone sits: on the floor at this point, facing the middle of the table. */
export interface Spot {
  /** Angle round the table, zero across from you, negative to your left. */
  phi: number;
  x: number;
  z: number;
}

export interface Scene extends Camera {
  /** Table radius and the depth of its middle. */
  R: number;
  zc: number;
  /** Heights of the table top and the floor. */
  yT: number;
  yF: number;
  /** Depth of the back wall. */
  zW: number;
  /** World units per unit of a figure drawing, which is 240 wide and 300 tall. */
  u: number;
  /** One spot for each other player, in turn order from your left. */
  seats: Spot[];
  /** Upper edge of the space the scene may use for words. */
  top: number;
}

/** A figure drawing is this many units wide and tall; the table top meets it at TABLE_LINE. */
export const FIG_W = 240;
export const FIG_H = 300;
export const TABLE_LINE = 190;

export interface SceneInput {
  w: number;
  h: number;
  /** Words and the bar above the scene stay above this line. */
  top: number;
  /** Where the near edge of the table should meet the screen. */
  rim: number;
  /** Players other than you. */
  guests: number;
}

export function layoutScene({ w, h, top, rim, guests }: SceneInput): Scene {
  const wide = w > h * 1.25;
  // How much smaller the far edge of the table is than its near edge.
  const c = 0.56;
  const a = (1 / c - 1) / 2;
  // The players across the table rise this far above it, in table widths.
  const rise = wide ? 0.36 : 0.42;
  // On a tall screen the table leaves room at the sides for the people beside it.
  const widest = wide ? Math.min(w * 0.44, 680) : w * 0.9;
  const Wt = Math.max(160, Math.min(widest, (rim - top) / (0.56 + rise)));
  // Seen from higher up when there is room for it: the table looks rounder and the cards on it read better.
  const aspect = Math.min(0.86, Math.max(0.56, (rim - top) / Wt - rise));
  const far = rim - aspect * Wt;
  const hz = (far - c * rim) / (1 - c);
  const P = (Wt * (1 + a)) / (2 * a);
  const R = a * P;
  const zc = -R;
  const yT = rim;
  const fig = guests <= 3 ? 1.2 : guests <= 5 ? 1 : 0.84;
  const u = (R / 200) * fig;
  const yF = yT + (FIG_H - TABLE_LINE) * u;
  const cam = { w, h, P, hz };

  // Everyone spread evenly round the table, then drawn in until the outermost fits on screen.
  const ideal = Array.from({ length: guests }, (_, i) => -180 + (360 * (i + 1)) / (guests + 1));
  const reach = Math.max(0, ...ideal.map(Math.abs));
  // Nobody sits nearer than the side of the table: the near side is yours.
  const most = 80;
  const Rg = R * 1.2;
  // On a wide screen everyone fits whole; on a tall one those at the sides may be cut by its edge, as if just beside you.
  const keep = wide ? 0.82 : 0.3;
  const fits = (deg: number) => {
    const phi = (deg * Math.PI) / 180;
    const x = Rg * Math.sin(phi);
    const z = zc - Rg * Math.cos(phi);
    const edge = toScreen(cam, x + (FIG_W / 2) * u * keep, yT, z).x;
    return edge <= w - 4;
  };
  let cap = Math.min(reach, most);
  while (cap > 20 && !fits(cap)) cap -= 1;
  const squeeze = reach > 0 ? cap / reach : 1;
  const seats = ideal.map((deg) => {
    const phi = (deg * squeeze * Math.PI) / 180;
    return { phi, x: Rg * Math.sin(phi), z: zc - Rg * Math.cos(phi) };
  });

  return { ...cam, R, zc, yT, yF, zW: zc - R * 2.7, u, seats, top };
}

/** Points round a level circle, as a closed SVG path on screen. */
export function circlePath(c: Camera, cx: number, y: number, cz: number, r: number, steps = 72): string {
  let d = "";
  for (let i = 0; i < steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    const p = toScreen(c, cx + r * Math.sin(t), y, cz - r * Math.cos(t));
    d += `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
  }
  return d + "Z";
}

/** A flat polygon of world points, on screen. */
export function polyPath(c: Camera, pts: [number, number, number][]): string {
  return (
    pts
      .map(([x, y, z], i) => {
        const p = toScreen(c, x, y, z);
        return `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
      })
      .join("") + "Z"
  );
}
