import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { LAUNCH_LOGO_SIZE, MARK_BARS, MARK_BOWL, markScale, sinkDistance } from '@/lib/logoMark';
import { LAUNCH } from '@/lib/motion';
import { useTheme } from '@/theme';
import { AppText } from './AppText';
import { reduceMotionNow, useReduceMotion } from './useReduceMotion';

/** Same size as the native launch screen's logo, so the hand-over is invisible. */
const SIZE = LAUNCH_LOGO_SIZE;
const px = markScale(SIZE);
const NAME_GAP = 28;
const NAME_HEIGHT = 32;
const NAME_MAX_SCALE = 1.2;

const move = (v: Animated.Value, toValue: number, duration: number, easing: (t: number) => number) =>
  Animated.timing(v, { toValue, duration, easing, useNativeDriver: true });
const OUT = Easing.out(Easing.cubic);
const IN_OUT = Easing.inOut(Easing.cubic);

type Props = {
  /** The app underneath is ready to be shown. */
  ready: boolean;
  /** First frame is on screen: the native launch screen can go. */
  onDrawn: () => void;
  /** Starting to lift away. */
  onLeaving: () => void;
  onDone: () => void;
};

/**
 * Animated launch screen. Takes over from the native one with the same logo in the same place, folds
 * it into three dots, then the bars rise one by one, the last one opens into the P and the name
 * slides up. Still loading after that? The bars keep moving like a level meter until the app is ready.
 * Drawn with Views (native driver). With Reduce Motion: a still logo and a short fade.
 */
export function LaunchScreen({ ready, onDrawn, onLeaving, onDone }: Props) {
  const { colors } = useTheme();
  const reduce = useReduceMotion();
  const bars = useRef(MARK_BARS.map(() => new Animated.Value(1))).current; // 1 = full bar, 0 = dot
  const bowl = useRef(new Animated.Value(1)).current; // 1 = open P, 0 = hidden behind the third bar
  const name = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  const exit = useRef(new Animated.Value(0)).current;
  const [drawn, setDrawn] = useState(false);
  const [introDone, setIntroDone] = useState(false);
  const left = useRef(false);

  // Latest callbacks, so the parent re-rendering never restarts an animation.
  const cb = useRef({ onLeaving, onDone });
  cb.current = { onLeaving, onDone };

  const leave = useCallback(() => {
    if (left.current) return;
    left.current = true;
    cb.current.onLeaving();
    move(exit, 1, LAUNCH.exitMs, Easing.in(Easing.quad)).start(() => cb.current.onDone());
  }, [exit]);

  // Intro, once.
  useEffect(() => {
    if (!drawn || introDone) return;
    if (reduce) {
      [...bars, bowl, name].forEach((v) => v.setValue(1));
      setIntroDone(true);
      return;
    }
    const intro = Animated.sequence([
      Animated.parallel([
        move(bowl, 0, LAUNCH.bowlFoldMs, IN_OUT),
        ...bars.map((v, i) => Animated.sequence([Animated.delay(i === bars.length - 1 ? LAUNCH.bowlFoldMs : 0), move(v, 0, LAUNCH.foldMs, IN_OUT)])),
      ]),
      Animated.parallel([
        Animated.stagger(LAUNCH.riseStaggerMs, bars.map((v) => move(v, 1, LAUNCH.riseMs, OUT))),
        Animated.sequence([Animated.delay(LAUNCH.bowlDelayMs), move(bowl, 1, LAUNCH.bowlMs, OUT)]),
        Animated.sequence([Animated.delay(LAUNCH.nameDelayMs), Animated.parallel([move(name, 1, LAUNCH.nameMs, OUT), move(pulse, 1, LAUNCH.nameMs, OUT)])]),
      ]),
    ]);
    intro.start(({ finished }) => {
      if (finished) setIntroDone(true);
    });
    return () => intro.stop();
  }, [drawn, introDone, reduce, bars, bowl, name, pulse]);

  // Then leave, or keep the bars moving while the app is still loading.
  useEffect(() => {
    if (!introDone) return;
    if (ready) {
      const t = setTimeout(leave, reduceMotionNow() ? 0 : LAUNCH.holdMs);
      return () => clearTimeout(t);
    }
    if (reduce) return;
    // The P stays still; the two smaller bars work as the level meter.
    const meter = Animated.loop(
      Animated.stagger(
        LAUNCH.riseStaggerMs * 2,
        bars.slice(0, 2).map((v) => Animated.sequence([move(v, 0.25, LAUNCH.riseMs, IN_OUT), move(v, 1, LAUNCH.riseMs, IN_OUT)])),
      ),
    );
    meter.start();
    return () => {
      meter.stop();
      bars.slice(0, 2).forEach((v) => move(v, 1, LAUNCH.foldMs, OUT).start());
    };
  }, [introDone, ready, reduce, bars, leave]);

  // Whatever happens to the animation, never keep a ready app covered.
  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(leave, LAUNCH.failsafeMs);
    return () => clearTimeout(t);
  }, [ready, leave]);

  const fadeOut = exit.interpolate({ inputRange: [0, 1], outputRange: [1, 0] });
  const lift = exit.interpolate({ inputRange: [0, 1], outputRange: [1, reduce ? 1 : 1.25] });

  return (
    <Animated.View
      accessible
      accessibilityLabel="OJT Budget is opening"
      onLayout={() => {
        if (drawn) return;
        setDrawn(true);
        onDrawn();
      }}
      style={[StyleSheet.absoluteFill, { zIndex: 200, elevation: 200, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center', opacity: fadeOut }]}
    >
      <Animated.View style={{ width: SIZE, height: SIZE, transform: [{ scale: lift }] }}>
        {/* One thin ring that ripples out as the P opens. */}
        <Animated.View
          style={{
            position: 'absolute',
            left: -SIZE * 0.3,
            top: -SIZE * 0.3,
            width: SIZE * 1.6,
            height: SIZE * 1.6,
            borderRadius: SIZE * 0.8,
            borderWidth: 1,
            borderColor: colors.textMuted,
            opacity: pulse.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 0.6, 0] }),
            transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1.5] }) }],
          }}
        />
        {/* The bowl slides out from behind the third bar (clipped at that bar's centre line). */}
        <View style={{ position: 'absolute', left: px(MARK_BOWL.x), top: px(MARK_BOWL.y), width: px(MARK_BOWL.w), height: px(MARK_BOWL.h), overflow: 'hidden' }}>
          <Animated.View
            style={{
              width: px(MARK_BOWL.w),
              height: px(MARK_BOWL.h),
              borderWidth: px(MARK_BOWL.stroke),
              borderLeftWidth: 0,
              borderColor: colors.text,
              borderTopRightRadius: px(MARK_BOWL.h / 2),
              borderBottomRightRadius: px(MARK_BOWL.h / 2),
              transform: [{ translateX: bowl.interpolate({ inputRange: [0, 1], outputRange: [-px(MARK_BOWL.w), 0] }) }],
            }}
          />
        </View>
        {/* Each bar rises inside its own rounded window, so its ends stay round at every height. */}
        {MARK_BARS.map((b, i) => (
          <View key={b.x} style={{ position: 'absolute', left: px(b.x), top: px(b.y), width: px(b.w), height: px(b.h), borderRadius: px(b.w / 2), overflow: 'hidden' }}>
            <Animated.View
              style={{
                width: px(b.w),
                height: px(b.h),
                borderRadius: px(b.w / 2),
                backgroundColor: colors.text,
                transform: [{ translateY: bars[i].interpolate({ inputRange: [0, 1], outputRange: [px(sinkDistance(b)), 0] }) }],
              }}
            />
          </View>
        ))}
        {/* Outside the mark's box, so the mark itself stays exactly centred. */}
        <View style={{ position: 'absolute', top: SIZE + NAME_GAP, left: -SIZE, right: -SIZE, height: NAME_HEIGHT * NAME_MAX_SCALE, overflow: 'hidden', alignItems: 'center' }}>
          <Animated.View style={{ opacity: name, transform: [{ translateY: name.interpolate({ inputRange: [0, 1], outputRange: [NAME_HEIGHT, 0] }) }] }}>
            <AppText variant="title" maxFontSizeMultiplier={NAME_MAX_SCALE}>
              OJT Budget
            </AppText>
          </Animated.View>
        </View>
      </Animated.View>
    </Animated.View>
  );
}
