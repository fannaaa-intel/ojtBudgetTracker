/**
 * Seasonal decoration (Dec 1 – Jan 6), owner request Dec 15, 2026 ("more dynamic, let's feel the Christmas").
 *   Dark mode  → coloured Christmas lights in a running-light wave on a gently swaying wire,
 *                sparkles around them, and snow (dots + turning snowflakes) behind the header.
 *   Light mode → paper parols (black cut-outs) that swing on their own rhythm with spinning stars and
 *                fluttering tails, coloured mini lights twinkling between them, ink sparkles, grey snow.
 * Drawn with plain Views (no images, no SVG) so it ships as an app update; every animation runs on
 * the native driver. Decorative only: hidden from screen readers, never touchable, still (no snow,
 * no sparkles) with Reduce Motion, and paused when the screen is not in front or the app is in the
 * background.
 */
import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect } from 'expo-router';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, AppState, Easing, View, type LayoutChangeEvent } from 'react-native';
import { todayManila } from '@/lib/dates';
import { betweenPoints, hangPoints, segment, showChristmas, swagCount, waveKeyframes, wirePoints, type Point } from '@/lib/season';
import { useChristmasPref } from '@/store/season';
import { christmasBulbs, spacing, useTheme } from '@/theme';
import { useReduceMotion } from './useReduceMotion';

const hidden = { accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' as const };
const WIRE_TOP = 6;

/** True while this screen is in front, the app is open and Reduce Motion is off. */
function useCanAnimate(): boolean {
  const reduce = useReduceMotion();
  const [focused, setFocused] = useState(true);
  const [appActive, setAppActive] = useState(AppState.currentState === 'active');
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => setAppActive(s === 'active'));
    return () => sub.remove();
  }, []);
  return focused && appActive && !reduce;
}

/**
 * A clock that runs 0 → 1 every `period` ms, forever, while `running` (linear: the keyframes shape it).
 * Stopped, it rests at `rest` so the still picture looks finished (bulbs lit, parols hanging straight).
 */
function useClock(period: number, running: boolean, rest = 0, startDelay = 0): Animated.Value {
  const t = useRef(new Animated.Value(rest)).current;
  useEffect(() => {
    if (!running) {
      t.setValue(rest);
      return;
    }
    t.setValue(0);
    let loop: Animated.CompositeAnimation | undefined;
    const timer = setTimeout(() => {
      loop = Animated.loop(Animated.timing(t, { toValue: 1, duration: period, easing: Easing.linear, useNativeDriver: true }));
      loop.start();
    }, startDelay);
    return () => {
      clearTimeout(timer);
      loop?.stop();
    };
  }, [running, t, period, rest, startDelay]);
  return t;
}

/** A smooth back-and-forth (sine) of ±`deg` degrees from a 0 → 1 clock, shifted by `phase`. */
function swayRotate(clock: Animated.Value, deg: number, phase: number) {
  const inputRange: number[] = [];
  const outputRange: string[] = [];
  for (let k = 0; k <= 12; k++) {
    inputRange.push(k / 12);
    outputRange.push(`${(deg * Math.sin(2 * Math.PI * (k / 12 + phase))).toFixed(2)}deg`);
  }
  return clock.interpolate({ inputRange, outputRange });
}

/** The hanging wire: many short straight pieces along the swag curve, so it reads as one smooth line. */
const Wire = memo(function Wire({ width, swags, sag, color, thickness }: { width: number; swags: number; sag: number; color: string; thickness: number }) {
  const pts = useMemo(() => wirePoints(width, swags, sag, 6), [width, swags, sag]);
  return (
    <>
      {pts.slice(1).map((b, i) => {
        const s = segment(pts[i], b);
        return (
          <View
            key={i}
            style={{
              position: 'absolute',
              left: s.cx - (s.length + 1) / 2,
              top: WIRE_TOP + s.cy - thickness / 2,
              width: s.length + 1, // +1 hides hairline gaps between pieces
              height: thickness,
              borderRadius: thickness / 2,
              backgroundColor: color,
              transform: [{ rotate: `${s.angle}deg` }],
            }}
          />
        );
      })}
    </>
  );
});

// ── Bulbs (both modes) ─────────────────────────────────────────

/**
 * One light: socket + glass + reflection + two-disc halo. `wave` is the shared clock; `phase` puts
 * this bulb's flash at its own moment, so flashes run along the string. `scale` 1 = full size.
 */
function Bulb({ p, index, wave, phase, sway, lit, scale = 1, glow = true, low = 0.25 }: { p: Point; index: number; wave: Animated.Value; phase: number; sway: Animated.Value; lit: boolean; scale?: number; glow?: boolean; low?: number }) {
  const { colors, isDark } = useTheme();
  const c = christmasBulbs[index % christmasBulbs.length];
  const k = useMemo(() => waveKeyframes(phase, { low, sharpness: 2.2 }), [phase, low]);
  const wavy = useMemo(() => {
    const level = wave.interpolate(k);
    return {
      level,
      outer: level.interpolate({ inputRange: [0, 1], outputRange: [0, 0.32] }),
      inner: level.interpolate({ inputRange: [0, 1], outputRange: [0.04, 0.6] }),
    };
  }, [wave, k]);
  // Not animating (Reduce Motion / off-screen): every bulb steadily on, with a calm halo.
  const { level, outer, inner } = lit ? { level: 1, outer: 0.14, inner: 0.35 } : wavy;
  const box = 30 * scale;
  const rotate = useMemo(() => swayRotate(sway, 7 + (index % 3) * 2, index % 2 === 0 ? 0 : 0.5), [sway, index]);
  const glassH = 13 * scale;
  const center = 5 * scale + glassH / 2;
  return (
    <Animated.View
      style={{ position: 'absolute', left: p.x - box / 2, top: WIRE_TOP + p.y - 1, width: box, alignItems: 'center', transformOrigin: 'top', transform: [{ rotate }] }}
    >
      {glow ? (
        <>
          <Animated.View style={{ position: 'absolute', top: center - box / 2, width: box, height: box, borderRadius: box / 2, backgroundColor: c.glow, opacity: outer }} />
          <Animated.View style={{ position: 'absolute', top: center - 9 * scale, width: 18 * scale, height: 18 * scale, borderRadius: 9 * scale, backgroundColor: c.glow, opacity: inner }} />
        </>
      ) : null}
      <View style={{ width: 6 * scale, height: 5 * scale, borderTopLeftRadius: 1.5, borderTopRightRadius: 1.5, backgroundColor: colors.textMuted }} />
      <Animated.View
        style={{
          width: 9 * scale,
          height: glassH,
          borderTopLeftRadius: 3.5 * scale,
          borderTopRightRadius: 3.5 * scale,
          borderBottomLeftRadius: 5 * scale,
          borderBottomRightRadius: 5 * scale,
          backgroundColor: c.bulb,
          opacity: level,
          overflow: 'hidden',
        }}
      >
        {/* Little reflection so it reads as glass (white in both modes) */}
        <View style={{ position: 'absolute', left: 2 * scale, top: 3 * scale, width: 2 * scale, height: 4 * scale, borderRadius: scale, backgroundColor: isDark ? colors.text : colors.background, opacity: 0.55 }} />
      </Animated.View>
    </Animated.View>
  );
}

// ── Sparkles (both modes) ──────────────────────────────────────

const SPARKLES = 7;

/** A four-point twinkle that pops (grows, turns, fades) once per loop at its own moment. */
function Sparkle({ i, width, height, clock, color }: { i: number; width: number; height: number; clock: Animated.Value; color: string }) {
  const phase = ((i * 0.381) % 1 + 1) % 1; // golden-ratio spread: never two at once
  const k = useMemo(() => waveKeyframes(phase, { samples: 24, low: 0, sharpness: 14 }), [phase]);
  const pop = clock.interpolate(k);
  const size = 8 + (i % 3) * 3;
  const x = (((i * 0.618) % 1) * 0.9 + 0.05) * width;
  const y = 4 + ((i * 37) % 100) / 100 * (height - 4);
  const arm = { position: 'absolute' as const, backgroundColor: color, borderRadius: 1 };
  return (
    <Animated.View
      style={{
        position: 'absolute',
        left: x - size / 2,
        top: y - size / 2,
        width: size,
        height: size,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: pop,
        transform: [{ scale: pop }, { rotate: pop.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '45deg'] }) }],
      }}
    >
      <View style={{ ...arm, width: 1.5, height: size }} />
      <View style={{ ...arm, width: size, height: 1.5 }} />
    </Animated.View>
  );
}

function Sparkles({ width, height, color, animate }: { width: number; height: number; color: string; animate: boolean }) {
  const clock = useClock(5200, animate);
  if (!animate) return null; // a frozen sparkle is just a cross: leave it out
  return (
    <>
      {Array.from({ length: SPARKLES }, (_, i) => (
        <Sparkle key={i} i={i} width={width} height={height} clock={clock} color={color} />
      ))}
    </>
  );
}

// ── Snow (both modes) ──────────────────────────────────────────

const SNOW_HEIGHT = 420;

/** One flake: a soft dot, or (every third) a small snowflake that turns as it falls. */
function Flake({ i, width, animate, color }: { i: number; width: number; animate: boolean; color: string }) {
  // Deterministic spread (no Math.random → no jumps between renders).
  const x = ((i * 61) % 97) / 97;
  const glyph = i % 3 === 0;
  const size = glyph ? 9 + (i % 4) * 2 : 2 + (i % 3);
  const duration = 6500 + ((i * 1733) % 6000);
  const peak = glyph ? 0.35 + (i % 3) * 0.1 : 0.2 + ((i * 7) % 5) * 0.07;
  const drift = (i % 2 === 0 ? 1 : -1) * (8 + (i % 4) * 4);
  const t = useClock(duration, animate, 0, (i * 523) % 5000);
  return (
    <Animated.View
      style={{
        position: 'absolute',
        left: x * (width - size),
        top: -size,
        opacity: t.interpolate({ inputRange: [0, 0.08, 0.7, 1], outputRange: [0, peak, peak, 0] }),
        transform: [
          { translateY: t.interpolate({ inputRange: [0, 1], outputRange: [0, SNOW_HEIGHT] }) },
          { translateX: t.interpolate({ inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: [0, drift, 0, -drift / 2, 0] }) },
          ...(glyph ? [{ rotate: t.interpolate({ inputRange: [0, 1], outputRange: ['0deg', i % 2 ? '200deg' : '-200deg'] }) }] : []),
        ],
      }}
    >
      {glyph ? <Ionicons name="snow" size={size} color={color} /> : <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color }} />}
    </Animated.View>
  );
}

function Snowfall({ width, count, color, animate }: { width: number; count: number; color: string; animate: boolean }) {
  // Snow only makes sense moving; with Reduce Motion there is none.
  if (!animate) return null;
  return (
    <View style={{ position: 'absolute', left: 0, top: 0, width, height: SNOW_HEIGHT }}>
      {Array.from({ length: count }, (_, i) => (
        <Flake key={i} i={i} width={width} animate={animate} color={color} />
      ))}
    </View>
  );
}

// ── Dark mode: Christmas lights ────────────────────────────────

const LIGHTS_HEIGHT = 48;

function ChristmasLights({ width, animate }: { width: number; animate: boolean }) {
  const { colors } = useTheme();
  const swags = swagCount(width);
  const sag = 14;
  const bulbs = useMemo(() => hangPoints(width, swags, sag, 30), [width, swags]);
  const wave = useClock(3600, animate);
  const sway = useClock(4200, animate);
  return (
    <View style={{ height: LIGHTS_HEIGHT }}>
      <Wire width={width} swags={swags} sag={sag} color={colors.textMuted} thickness={1.5} />
      {bulbs.map((p, i) => (
        // Two flashes travel down the string per loop.
        <Bulb key={i} p={p} index={i} wave={wave} sway={sway} lit={!animate} phase={((-2 * i) / bulbs.length) % 1} />
      ))}
      <Sparkles width={width} height={LIGHTS_HEIGHT + 24} color={colors.text} animate={animate} />
    </View>
  );
}

// ── Light mode: paper parol garland + mini lights ──────────────

const PAROL_HEIGHT = 70;
const RING = 24;
const PAROL_GAP = 64;

function Parol({ p, index, animate }: { p: Point; index: number; animate: boolean }) {
  const { colors } = useTheme();
  const drop = index % 2 === 0 ? 6 : 13; // alternate lengths, like a real garland
  // Each parol has its own swing speed, so the garland never moves in lockstep.
  const swing = useClock(3000 + (index % 3) * 700, animate, 0, index * 350);
  const spin = useClock(9000 + (index % 2) * 3000, animate);
  const flutter = useClock(1400 + (index % 2) * 300, animate);
  const rotate = useMemo(() => swayRotate(swing, 9, index % 2 === 0 ? 0 : 0.5), [swing, index]);
  const tails = useMemo(() => swayRotate(flutter, 12, 0.25), [flutter]);
  const starTurn = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', index % 2 ? '360deg' : '-360deg'] });
  return (
    <Animated.View style={{ position: 'absolute', left: p.x - 16, top: WIRE_TOP + p.y, width: 32, alignItems: 'center', transformOrigin: 'top', transform: [{ rotate }] }}>
      <View style={{ width: 1, height: drop, backgroundColor: colors.textSecondary }} />
      {/* Ring + star: the classic parol shape */}
      <View style={{ width: RING, height: RING, borderRadius: RING / 2, borderWidth: 1.5, borderColor: colors.text, alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View style={{ transform: [{ rotate: starTurn }] }}>
          <Ionicons name={index % 3 === 1 ? 'star-outline' : 'star'} size={13} color={colors.text} />
        </Animated.View>
      </View>
      {/* Tails flutter from the bottom of the ring */}
      <Animated.View style={{ flexDirection: 'row', gap: 5, marginTop: -1, transformOrigin: 'top', transform: [{ rotate: tails }] }}>
        <View style={{ width: 1, height: 12, backgroundColor: colors.textSecondary, transform: [{ rotate: '14deg' }] }} />
        <View style={{ width: 1, height: 16, backgroundColor: colors.textSecondary }} />
        <View style={{ width: 1, height: 12, backgroundColor: colors.textSecondary, transform: [{ rotate: '-14deg' }] }} />
      </Animated.View>
    </Animated.View>
  );
}

function ParolGarland({ width, animate }: { width: number; animate: boolean }) {
  const { colors } = useTheme();
  const swags = swagCount(width);
  const sag = 10;
  const parols = useMemo(() => hangPoints(width, swags, sag, PAROL_GAP), [width, swags]);
  const minis = useMemo(() => betweenPoints(width, swags, sag, PAROL_GAP), [width, swags]);
  const wave = useClock(3000, animate);
  const sway = useClock(3800, animate);
  return (
    <View style={{ height: PAROL_HEIGHT }}>
      <Wire width={width} swags={swags} sag={sag} color={colors.textSecondary} thickness={1} />
      {minis.map((p, i) => (
        // Small coloured lights between the parols; on white the glass carries the colour, so they never dim below half (pastel otherwise).
        <Bulb key={`m${i}`} p={p} index={i + 1} wave={wave} sway={sway} lit={!animate} phase={((-3 * i) / minis.length) % 1} scale={0.8} glow={false} low={0.55} />
      ))}
      {parols.map((p, i) => (
        <Parol key={i} p={p} index={i} animate={animate} />
      ))}
      <Sparkles width={width} height={PAROL_HEIGHT + 20} color={colors.textSecondary} animate={animate} />
    </View>
  );
}

// ── Entry point ────────────────────────────────────────────────

/**
 * Put at the very top of a screen's content (Screen does this for `festive` screens).
 * Renders nothing outside Dec 1 – Jan 6 or when switched off in Settings → Appearance.
 */
export const ChristmasDecor = memo(function ChristmasDecor({ snow = true }: { snow?: boolean }) {
  const { colors, isDark } = useTheme();
  const pref = useChristmasPref((s) => s.pref);
  const animate = useCanAnimate();
  const [width, setWidth] = useState(0);
  if (!showChristmas(pref, todayManila())) return null;
  const onLayout = (e: LayoutChangeEvent) => setWidth(Math.round(e.nativeEvent.layout.width));
  return (
    // Bleeds to the screen edges (the content has side padding) and tucks under the title a little.
    // Drawn first, so the title and cards sit on top of the snow.
    <View {...hidden} onLayout={onLayout} style={{ marginHorizontal: -spacing.lg, marginTop: -spacing.lg, marginBottom: -spacing.md, pointerEvents: 'none' }}>
      {width > 0 ? (
        <>
          {snow ? <Snowfall width={width} count={isDark ? 24 : 18} color={isDark ? colors.text : colors.textMuted} animate={animate} /> : null}
          {isDark ? <ChristmasLights width={width} animate={animate} /> : <ParolGarland width={width} animate={animate} />}
        </>
      ) : (
        <View style={{ height: isDark ? LIGHTS_HEIGHT : PAROL_HEIGHT }} />
      )}
    </View>
  );
});
