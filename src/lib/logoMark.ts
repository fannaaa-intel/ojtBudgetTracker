/**
 * The OJT Budget mark as numbers (same 576-unit grid as assets/brand/logo-mark.svg):
 * two rising bars, then a third one that becomes the P of peso. Built only from rounded bars and
 * one half ring, so the launch screen can draw it with plain Views and move each part.
 */
export const MARK_GRID = 576;

/** Launch screen logo in dp: must equal expo-splash-screen's `imageWidth` in app.json (tested). */
export const LAUNCH_LOGO_SIZE = 120;

export const MARK_BARS = [
  { x: 0, y: 340, w: 104, h: 236 },
  { x: 140, y: 200, w: 104, h: 376 },
  { x: 280, y: 0, w: 104, h: 576 },
] as const;

/** The P's bowl: starts at the middle of the third bar, so no seam shows between the two. */
export const MARK_BOWL = { x: 332, y: 0, w: 244, h: 336, stroke: 104 } as const;

/** Grid units → px for a mark drawn `size` px wide. */
export function markScale(size: number): (units: number) => number {
  return (units) => (units * size) / MARK_GRID;
}

/** How far a bar sinks so that only a dot (as tall as it is wide) is left at its foot. */
export function sinkDistance(bar: { w: number; h: number }): number {
  return Math.max(0, bar.h - bar.w);
}
