/**
 * The outermost wrapper for every screen. Owns the one animated
 * transition in the app: when the morning/evening theme flips, the
 * background eases over 400ms — instantly if the user has reduced
 * motion on. Nested surfaces (cards, inputs) don't animate; only the
 * main screen background does.
 */

import { useEffect } from "react";
import { StyleSheet, ViewProps } from "react-native";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { useLiveTheme } from "@/hooks/use-live-theme";

const FLIP_DURATION = 400;

export function ThemedScreen({ style, children, ...rest }: ViewProps) {
  const theme = useLiveTheme();
  const reducedMotion = useReducedMotion();
  const bg = useSharedValue(theme.bg);

  useEffect(() => {
    bg.value = reducedMotion ? theme.bg : withTiming(theme.bg, { duration: FLIP_DURATION });
  }, [theme.bg, reducedMotion, bg]);

  const animatedStyle = useAnimatedStyle(() => ({ backgroundColor: bg.value }));

  return (
    <Animated.View style={[styles.flex, animatedStyle, style]} {...rest}>
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
});
