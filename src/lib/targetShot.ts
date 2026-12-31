/** The 50 m rifle target, in millimetres. Ring 10 is 10.4 mm wide and each ring adds 16 mm. */
export const BULLET_RADIUS = 2.8;
export const BLACK_RADIUS = 56.2;
export const SHOTS_IN_SERIES = 10;

export const ringRadius = (ring: number) => 5.2 + (10 - ring) * 8;

/**
 * Decimal score for a shot at (x, y) mm from the centre. A shot scores 10.0 when its
 * edge just touches the ten ring, 8 mm out, and each tenth is 0.8 mm.
 */
export function scoreShot(x: number, y: number): number {
  const tenthsLost = Math.floor(Math.hypot(x, y) / 0.8 + 1e-9);
  const score = 109 - tenthsLost;
  return score < 10 ? 0 : score / 10;
}

/** Adds in tenths, so 0.1 + 0.2 style rounding never shows in a total. */
export function seriesTotal(scores: number[]): number {
  return scores.reduce((sum, s) => sum + Math.round(s * 10), 0) / 10;
}

/** Where the sight points after `t` seconds: a slow sway with a smaller tremor on top. */
export function sightAt(t: number): { x: number; y: number } {
  return {
    x: 9 * Math.sin(1.15 * t) + 4.5 * Math.sin(2.7 * t + 1),
    y: 8 * Math.cos(1.45 * t + 0.6) + 4 * Math.sin(3.3 * t),
  };
}
