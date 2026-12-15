/**
 * Christmas season decoration (owner request Dec 15, 2026). Pure: no React, no DB.
 * On by itself from Dec 1 to Jan 6 (Three Kings), Manila calendar; the user can switch it off.
 * The garland maths here draws the hanging wire for the lights (dark mode) and parols (light mode).
 */
import type { ISODate } from './dates';

export type ChristmasPref = 'on' | 'off';

/** Dec 1 – Jan 6 inclusive. */
export function isChristmasSeason(today: ISODate): boolean {
  const m = Number(today.slice(5, 7));
  const d = Number(today.slice(8, 10));
  return m === 12 || (m === 1 && d <= 6);
}

/** Saved setting → pref. Anything but 'off' (including nothing saved) means on. */
export function parseChristmasPref(v: string | null | undefined): ChristmasPref {
  return v === 'off' ? 'off' : 'on';
}

export function showChristmas(pref: ChristmasPref, today: ISODate): boolean {
  return pref === 'on' && isChristmasSeason(today);
}

/** How many swags (dips) fit the width: one per ~180 px, at least 2. */
export function swagCount(width: number): number {
  return Math.max(2, Math.round(width / 180));
}

/**
 * Height of the hanging wire at x: each swag is a parabola that dips `sag` px in its middle
 * and comes back to 0 where it is pinned (the ends of each swag).
 */
export function wireY(x: number, width: number, swags: number, sag: number): number {
  if (width <= 0 || swags <= 0) return 0;
  const span = width / swags;
  const u = (((x % span) + span) % span) / span; // 0…1 inside the swag
  return sag * 4 * u * (1 - u);
}

export type Point = { x: number; y: number };

/** Points along the wire every `step` px, from 0 to width (both ends included). */
export function wirePoints(width: number, swags: number, sag: number, step: number): Point[] {
  if (width <= 0 || step <= 0) return [];
  const pts: Point[] = [];
  for (let x = 0; x < width; x += step) pts.push({ x, y: wireY(x, width, swags, sag) });
  pts.push({ x: width, y: 0 }); // the last pin
  return pts;
}

/** A straight piece between two points: where its centre is, how long it is, and its angle in degrees. */
export function segment(a: Point, b: Point): { cx: number; cy: number; length: number; angle: number } {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return { cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, length: Math.hypot(dx, dy), angle: (Math.atan2(dy, dx) * 180) / Math.PI };
}

/**
 * Where things hang on the wire: evenly spaced about `gap` px apart, never closer than `gap / 2`
 * to an end (so nothing is cut off at the screen edge).
 */
export function hangPoints(width: number, swags: number, sag: number, gap: number): Point[] {
  if (width <= 0 || gap <= 0) return [];
  const n = Math.max(1, Math.floor(width / gap));
  const spacing = width / n;
  return Array.from({ length: n }, (_, i) => {
    const x = spacing * (i + 0.5);
    return { x, y: wireY(x, width, swags, sag) };
  });
}
