// Bulb brightness model. No React here.

/** Power in watts at which a bulb glows at full brightness, if the part does not set `rated`. */
export const DEFAULT_BULB_RATED_W = 1;

/**
 * Brightness from 0 (dark) to 1 (full), proportional to the power the bulb absorbs.
 * Power above the rating is clamped to full brightness.
 */
export function bulbBrightness(power: number | null, ratedW = DEFAULT_BULB_RATED_W): number {
  if (power === null || !Number.isFinite(power) || ratedW <= 0) return 0;
  return Math.min(Math.abs(power) / ratedW, 1);
}
