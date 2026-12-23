import appJson from '../app.json';
import { LAUNCH_LOGO_SIZE, MARK_BARS, MARK_BOWL, MARK_GRID, markScale, sinkDistance } from '../src/lib/logoMark';
import { LAUNCH, launchIntroMs, MOTION } from '../src/lib/motion';

describe('logo mark', () => {
  it('fills its grid exactly, so the drawn logo and the PNG line up', () => {
    const bottoms = MARK_BARS.map((b) => b.y + b.h);
    expect(new Set(bottoms)).toEqual(new Set([MARK_GRID]));
    expect(MARK_BOWL.x + MARK_BOWL.w).toBe(MARK_GRID);
    // The bowl starts on the third bar's centre line: no seam.
    expect(MARK_BOWL.x).toBe(MARK_BARS[2].x + MARK_BARS[2].w / 2);
  });

  it('scales to px and sinks bars to a dot', () => {
    expect(markScale(120)(MARK_GRID)).toBe(120);
    expect(sinkDistance(MARK_BARS[0])).toBe(132);
    expect(sinkDistance({ w: 50, h: 40 })).toBe(0);
  });
});

describe('launch screen', () => {
  it('stays short: about a second, no single movement over the app limit', () => {
    for (const ms of [LAUNCH.foldMs, LAUNCH.riseMs, LAUNCH.bowlMs, LAUNCH.nameMs, LAUNCH.exitMs]) expect(ms).toBeLessThanOrEqual(MOTION.countMs);
    expect(launchIntroMs() + LAUNCH.holdMs + LAUNCH.exitMs).toBeLessThanOrEqual(1400);
  });

  it('starts at the same size as the native launch screen', () => {
    const plugin = appJson.expo.plugins.find((p) => Array.isArray(p) && p[0] === 'expo-splash-screen');
    expect(plugin?.[1]).toMatchObject({ imageWidth: LAUNCH_LOGO_SIZE });
  });
});
