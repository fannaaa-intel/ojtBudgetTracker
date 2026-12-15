import { hangPoints, isChristmasSeason, parseChristmasPref, segment, showChristmas, swagCount, wirePoints, wireY } from '../src/lib/season';

describe('isChristmasSeason', () => {
  it('runs Dec 1 to Jan 6 (Three Kings)', () => {
    expect(isChristmasSeason('2026-11-30')).toBe(false);
    expect(isChristmasSeason('2026-12-01')).toBe(true);
    expect(isChristmasSeason('2026-12-25')).toBe(true);
    expect(isChristmasSeason('2026-12-31')).toBe(true);
    expect(isChristmasSeason('2027-01-06')).toBe(true);
    expect(isChristmasSeason('2027-01-07')).toBe(false);
    expect(isChristmasSeason('2027-06-15')).toBe(false);
  });
});

describe('pref', () => {
  it('defaults to on; only "off" turns it off', () => {
    expect(parseChristmasPref(null)).toBe('on');
    expect(parseChristmasPref('on')).toBe('on');
    expect(parseChristmasPref('garbage')).toBe('on');
    expect(parseChristmasPref('off')).toBe('off');
  });
  it('shows only in season and when on', () => {
    expect(showChristmas('on', '2026-12-15')).toBe(true);
    expect(showChristmas('off', '2026-12-15')).toBe(false);
    expect(showChristmas('on', '2027-02-01')).toBe(false);
  });
});

describe('garland geometry', () => {
  it('pins at the ends of each swag and dips most in the middle', () => {
    const w = 360;
    const swags = swagCount(w);
    expect(swags).toBe(2);
    expect(wireY(0, w, swags, 20)).toBe(0);
    expect(wireY(90, w, swags, 20)).toBeCloseTo(20);
    expect(wireY(180, w, swags, 20)).toBeCloseTo(0);
    expect(wireY(270, w, swags, 20)).toBeCloseTo(20);
  });
  it('never goes above the pins or below the sag', () => {
    for (let x = 0; x <= 400; x += 7) {
      const y = wireY(x, 400, 2, 18);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(18 + 1e-9);
    }
  });
  it('wire points cover the whole width and end pinned', () => {
    const pts = wirePoints(360, 2, 20, 8);
    expect(pts[0]).toEqual({ x: 0, y: 0 });
    expect(pts[pts.length - 1]).toEqual({ x: 360, y: 0 });
    expect(wirePoints(0, 2, 20, 8)).toEqual([]);
  });
  it('hang points are evenly spaced and inside the edges', () => {
    const pts = hangPoints(360, 2, 20, 30);
    expect(pts).toHaveLength(12);
    expect(pts[0].x).toBeCloseTo(15);
    expect(pts[11].x).toBeCloseTo(345);
    expect(hangPoints(0, 2, 20, 30)).toEqual([]);
    expect(hangPoints(20, 2, 20, 30)).toHaveLength(1);
  });
  it('segment gives centre, length and angle', () => {
    const s = segment({ x: 0, y: 0 }, { x: 3, y: 4 });
    expect(s.cx).toBe(1.5);
    expect(s.cy).toBe(2);
    expect(s.length).toBe(5);
    expect(s.angle).toBeCloseTo(53.13, 1);
  });
});

import { betweenPoints, waveKeyframes } from '../src/lib/season';

describe('waveKeyframes', () => {
  it('is a monotonic 0…1 input with the peak where the phase says', () => {
    const k = waveKeyframes(0, { samples: 4, low: 0.2 });
    expect(k.inputRange).toEqual([0, 0.25, 0.5, 0.75, 1]);
    expect(k.outputRange[0]).toBe(1);
    expect(k.outputRange[2]).toBe(0.2);
    expect(k.outputRange[4]).toBe(1);
  });
  it('a phase shifts the peak along the loop and stays within low…1', () => {
    const k = waveKeyframes(0.5, { samples: 4, low: 0.1, sharpness: 3 });
    expect(k.outputRange[0]).toBe(0.1);
    expect(k.outputRange[2]).toBe(1);
    for (const v of waveKeyframes(0.37, { sharpness: 6 }).outputRange) {
      expect(v).toBeGreaterThanOrEqual(0.2);
      expect(v).toBeLessThanOrEqual(1);
    }
  });
});

describe('betweenPoints', () => {
  it('puts two lights in each slot, never on an item', () => {
    const items = hangPoints(360, 2, 10, 64);
    const lights = betweenPoints(360, 2, 10, 64);
    expect(lights).toHaveLength(items.length * 2);
    for (const l of lights) for (const it of items) expect(Math.abs(l.x - it.x)).toBeGreaterThan(10);
    expect(betweenPoints(0, 2, 10, 64)).toEqual([]);
  });
});
