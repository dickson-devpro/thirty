/**
 * A small transient confirmation message. Always accent background with
 * accentInk text — used to confirm a completed action without blocking
 * anything underneath it.
 */

import { useEffect } from "react";
import { StyleSheet } from "react-native";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";

import { ThemedText } from "@/components/themed-text";
import { radius, space, useTheme } from "@/theme/tokens";

const VISIBLE_MS = 1800;

export function Toast({ message, onHide }: { message: string; onHide: () => void }) {
  const theme = useTheme();

  useEffect(() => {
    const timer = setTimeout(onHide, VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [message, onHide]);

  return (
    <Animated.View
      entering={FadeIn}
      exiting={FadeOut}
      style={[styles.toast, { backgroundColor: theme.accent }]}
      pointerEvents="none"
    >
      <ThemedText variant="button" color={theme.accentInk}>
        {message}
      </ThemedText>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: "absolute",
    bottom: space.xxl,
    alignSelf: "center",
    paddingHorizontal: space.xl,
    paddingVertical: space.md,
    borderRadius: radius.pill,
  },
});
