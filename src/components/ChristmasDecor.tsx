/**
 * Seasonal decoration (Dec 1 – Jan 6), owner request Dec 15, 2026.
 *   Dark mode  → a string of coloured Christmas lights that twinkle in a slow chase (+ snow on Home).
 *   Light mode → a garland of paper parols (black cut-outs) that sway in a light breeze.
 * Drawn with plain Views (no images, no SVG) so it ships as an app update. Decorative only:
 * hidden from screen readers, never touchable, still when Reduce Motion is on, and paused when
 * the screen is not in front or the app is in the background.
 */
import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect } from 'expo-router';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, AppState, Easing, View, type LayoutChangeEvent } from 'react-native';
import { todayManila } from '@/lib/dates';
import { hangPoints, segment, showChristmas, swagCount, wirePoints, type Point } from '@/lib/season';
import { useChristmasPref } from '@/store/season';
import { christmasBulbs, spacing, useTheme } from '@/theme';
import { useReduceMotion } from './useReduceMotion';

const hidden = { accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' as const };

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
 * `count` looping values that each go 1 → low → 1 over `period` ms, started a fraction of a period
 * apart so they form a chase. At rest (not animating) every value sits at 1.
 */
function usePhasedLoops(count: number, period: number, low: number, running: boolean): Animated.Value[] {
  const values = useRef(Array.from({ length: count }, () => new Animated.Value(1))).current;
  useEffect(() => {
    if (!running) {
      values.forEach((v) => v.setValue(1));
      return;
    }
    const anims: Animated.CompositeAnimation[] = [];
    const timers = values.map((v, i) =>
      setTimeout(() => {
        const a = Animated.loop(
          Animated.sequence([
            Animated.timing(v, { toValue: low, duration: period / 2, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
            Animated.timing(v, { toValue: 1, duration: period / 2, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
          ]),
        );
        anims.push(a);
        a.start();
      }, (i * period) / count),
    );
    return () => {
      timers.forEach(clearTimeout);
      anims.forEach((a) => a.stop());
    };
  }, [running, values, period, low, count]);
  return values;
}

/** The hanging wire: many short straight pieces along the swag curve, so it reads as one smooth line. */
const Wire = memo(function Wire({ width, swags, sag, top, color, thickness }: { width: number; swags: number; sag: number; top: number; color: string; thickness: number }) {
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
              top: top + s.cy - thickness / 2,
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

// ── Dark mode: Christmas lights ────────────────────────────────

const LIGHTS_HEIGHT = 46;
const WIRE_TOP = 6;
const GLOW = 30;
const CHASE_GROUPS = 3;

function Bulb({ p, index, level }: { p: Point; index: number; level: Animated.Value }) {
  const { colors } = useTheme();
  const c = christmasBulbs[index % christmasBulbs.length];
  const tilt = index % 2 === 0 ? -7 : 7; // bulbs never hang perfectly straight
  const bulbOpacity = level.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] });
  const glowOuter = level.interpolate({ inputRange: [0, 1], outputRange: [0.04, 0.22] });
  const glowInner = level.interpolate({ inputRange: [0, 1], outputRange: [0.08, 0.45] });
  return (
    <View
      style={{
        position: 'absolute',
        left: p.x - GLOW / 2,
        top: WIRE_TOP + p.y - 1,
        width: GLOW,
        alignItems: 'center',
        transformOrigin: 'top',
        transform: [{ rotate: `${tilt}deg` }],
      }}
    >
      {/* Halo: two soft discs centred on the glass. */}
      <Animated.View style={{ position: 'absolute', top: 11 - GLOW / 2, width: GLOW, height: GLOW, borderRadius: GLOW / 2, backgroundColor: c.glow, opacity: glowOuter }} />
      <Animated.View style={{ position: 'absolute', top: 11 - 9, width: 18, height: 18, borderRadius: 9, backgroundColor: c.glow, opacity: glowInner }} />
      {/* Socket */}
      <View style={{ width: 6, height: 5, borderTopLeftRadius: 1.5, borderTopRightRadius: 1.5, backgroundColor: colors.textMuted }} />
      {/* Glass: narrow at the socket, round at the tip */}
      <Animated.View
        style={{
          width: 9,
          height: 13,
          borderTopLeftRadius: 3.5,
          borderTopRightRadius: 3.5,
          borderBottomLeftRadius: 5,
          borderBottomRightRadius: 5,
          backgroundColor: c.bulb,
          opacity: bulbOpacity,
          overflow: 'hidden',
        }}
      >
        {/* Little reflection so it reads as glass */}
        <View style={{ position: 'absolute', left: 2, top: 3, width: 2, height: 4, borderRadius: 1, backgroundColor: colors.text, opacity: 0.55 }} />
      </Animated.View>
    </View>
  );
}

function ChristmasLights({ width, animate }: { width: number; animate: boolean }) {
  const { colors } = useTheme();
  const swags = swagCount(width);
  const sag = 14;
  const bulbs = useMemo(() => hangPoints(width, swags, sag, 30), [width, swags]);
  const levels = usePhasedLoops(CHASE_GROUPS, 2400, 0.15, animate);
  return (
    <View style={{ height: LIGHTS_HEIGHT }}>
      <Wire width={width} swags={swags} sag={sag} top={WIRE_TOP} color={colors.textMuted} thickness={1.5} />
      {bulbs.map((p, i) => (
        <Bulb key={i} p={p} index={i} level={levels[i % CHASE_GROUPS]} />
      ))}
    </View>
  );
}

// ── Dark mode, Home only: gentle snow ──────────────────────────

const FLAKES = 16;
const SNOW_HEIGHT = 260;

function Flake({ i, width, animate }: { i: number; width: number; animate: boolean }) {
  const { colors } = useTheme();
  const t = useRef(new Animated.Value(0)).current;
  // Deterministic spread (no Math.random → no jumps between renders).
  const x = ((i * 61) % 97) / 97;
  const size = 2 + (i % 3);
  const duration = 7000 + ((i * 1733) % 5000);
  const peak = 0.18 + ((i * 7) % 5) * 0.06;
  const drift = (i % 2 === 0 ? 1 : -1) * (6 + (i % 4) * 3);
  useEffect(() => {
    if (!animate) return;
    let loop: Animated.CompositeAnimation | undefined;
    const timer = setTimeout(() => {
      loop = Animated.loop(Animated.timing(t, { toValue: 1, duration, easing: Easing.linear, useNativeDriver: true }));
      loop.start();
    }, (i * 523) % 4000);
    return () => {
      clearTimeout(timer);
      loop?.stop();
      t.setValue(0);
    };
  }, [animate, t, duration, i]);
  return (
    <Animated.View
      style={{
        position: 'absolute',
        left: x * (width - size),
        top: 0,
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: colors.text,
        opacity: t.interpolate({ inputRange: [0, 0.1, 0.75, 1], outputRange: [0, peak, peak, 0] }),
        transform: [
          { translateY: t.interpolate({ inputRange: [0, 1], outputRange: [0, SNOW_HEIGHT] }) },
          { translateX: t.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, drift, 0] }) },
        ],
      }}
    />
  );
}

function Snowfall({ width, animate }: { width: number; animate: boolean }) {
  // Snow only makes sense moving; with Reduce Motion there is none.
  if (!animate) return null;
  return (
    <View style={{ position: 'absolute', left: 0, top: 0, width, height: SNOW_HEIGHT }}>
      {Array.from({ length: FLAKES }, (_, i) => (
        <Flake key={i} i={i} width={width} animate={animate} />
      ))}
    </View>
  );
}

// ── Light mode: paper parol garland ────────────────────────────

const PAROL_HEIGHT = 66;
const RING = 24;

function Parol({ p, index, sway }: { p: Point; index: number; sway: Animated.Value }) {
  const { colors } = useTheme();
  const drop = index % 2 === 0 ? 6 : 13; // alternate lengths, like a real garland
  const dir = index % 2 === 0 ? 1 : -1;
  const rotate = sway.interpolate({ inputRange: [0, 1], outputRange: [`${-4 * dir}deg`, `${4 * dir}deg`] });
  return (
    <Animated.View
      style={{
        position: 'absolute',
        left: p.x - 16,
        top: WIRE_TOP + p.y,
        width: 32,
        alignItems: 'center',
        transformOrigin: 'top',
        transform: [{ rotate }],
      }}
    >
      <View style={{ width: 1, height: drop, backgroundColor: colors.textSecondary }} />
      {/* Ring + star: the classic parol shape */}
      <View style={{ width: RING, height: RING, borderRadius: RING / 2, borderWidth: 1.5, borderColor: colors.text, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={index % 3 === 1 ? 'star-outline' : 'star'} size={13} color={colors.text} />
      </View>
      {/* Tails */}
      <View style={{ flexDirection: 'row', gap: 5, marginTop: -1 }}>
        <View style={{ width: 1, height: 12, backgroundColor: colors.textSecondary, transform: [{ rotate: '14deg' }] }} />
        <View style={{ width: 1, height: 15, backgroundColor: colors.textSecondary }} />
        <View style={{ width: 1, height: 12, backgroundColor: colors.textSecondary, transform: [{ rotate: '-14deg' }] }} />
      </View>
    </Animated.View>
  );
}

function ParolGarland({ width, animate }: { width: number; animate: boolean }) {
  const { colors } = useTheme();
  const swags = swagCount(width);
  const sag = 10;
  const parols = useMemo(() => hangPoints(width, swags, sag, 64), [width, swags]);
  // Two sway phases: neighbours swing against each other, like a breeze along the string.
  const sways = usePhasedLoops(2, 3600, 0, animate);
  return (
    <View style={{ height: PAROL_HEIGHT }}>
      <Wire width={width} swags={swags} sag={sag} top={WIRE_TOP} color={colors.textSecondary} thickness={1} />
      {parols.map((p, i) => (
        <Parol key={i} p={p} index={i} sway={sways[i % 2]} />
      ))}
    </View>
  );
}

// ── Entry point ────────────────────────────────────────────────

/**
 * Put at the very top of a screen's content (Screen does this for `festive` screens).
 * Renders nothing outside Dec 1 – Jan 6 or when switched off in Settings → Appearance.
 */
export const ChristmasDecor = memo(function ChristmasDecor({ snow = false }: { snow?: boolean }) {
  const { isDark } = useTheme();
  const pref = useChristmasPref((s) => s.pref);
  const animate = useCanAnimate();
  const [width, setWidth] = useState(0);
  if (!showChristmas(pref, todayManila())) return null;
  const onLayout = (e: LayoutChangeEvent) => setWidth(Math.round(e.nativeEvent.layout.width));
  return (
    // Bleeds to the screen edges (the content has side padding) and tucks under the title a little.
    <View {...hidden} onLayout={onLayout} style={{ marginHorizontal: -spacing.lg, marginTop: -spacing.lg, marginBottom: -spacing.md, pointerEvents: 'none' }}>
      {width > 0 ? (
        isDark ? (
          <>
            {snow ? <Snowfall width={width} animate={animate} /> : null}
            <ChristmasLights width={width} animate={animate} />
          </>
        ) : (
          <ParolGarland width={width} animate={animate} />
        )
      ) : (
        <View style={{ height: isDark ? LIGHTS_HEIGHT : PAROL_HEIGHT }} />
      )}
    </View>
  );
});
