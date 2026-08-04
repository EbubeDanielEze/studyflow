import { useEffect, useRef, type ReactNode } from 'react';
import { Animated, Platform, type StyleProp, type ViewStyle } from 'react-native';
import { motion } from './tokens';

/**
 * StudyFlow Design System — motion primitives
 *
 * Built on the stock Animated API (no reanimated dependency) so animations
 * run identically on iOS, Android and web. The native driver is only used
 * on native platforms; web falls back to the JS driver.
 */

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

export interface FadeInViewProps {
  children: ReactNode;
  delay?: number;
  duration?: number;
  /** px to slide in from; 0 = pure fade */
  offsetY?: number;
  style?: StyleProp<ViewStyle>;
}

/** Entrance animation: fade + gentle rise. Stagger via `delay`. */
export function FadeInView({ children, delay = 0, duration = motion.base, offsetY = 10, style }: FadeInViewProps) {
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration,
      delay,
      useNativeDriver: USE_NATIVE_DRIVER,
    });
    animation.start();
    return () => animation.stop();
  }, [delay, duration, progress]);

  return (
    <Animated.View
      style={[
        style,
        {
          opacity: progress,
          transform: [
            {
              translateY: progress.interpolate({
                inputRange: [0, 1],
                outputRange: [offsetY, 0],
              }),
            },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

/** Animated width progress bar fill helper (shared by DSProgressBar). */
export function useAnimatedPercent(target: number, duration = motion.base) {
  const value = useRef(new Animated.Value(target)).current;

  useEffect(() => {
    const animation = Animated.timing(value, {
      toValue: Math.min(1, Math.max(0, target)),
      duration,
      useNativeDriver: false, // width/height layout animations need the JS driver
    });
    animation.start();
    return () => animation.stop();
  }, [duration, target, value]);

  return value;
}
