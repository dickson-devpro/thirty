/**
 * Shared shell for the seven onboarding screens: back chevron (or a
 * blank space on screen 1), a row of progress dots — never a percentage
 * or "2 of 7" — content pinned to the top, and a footer pinned to the
 * bottom for the primary action.
 */

import { ReactNode } from "react";
import Feather from "@expo/vector-icons/Feather";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ThemedScreen } from "@/components/themed-screen";
import { HIT_SLOP, radius, space, useTheme } from "@/theme/tokens";

const TOTAL_STEPS = 7;
const SIDE_WIDTH = 44;

export function OnboardingScreen({
  step,
  onBack,
  children,
  footer,
}: {
  step: number;
  /** Omit on screen 1 — there is nothing before it. */
  onBack?: () => void;
  children: ReactNode;
  footer: ReactNode;
}) {
  const theme = useTheme();

  return (
    <ThemedScreen>
      <SafeAreaView style={styles.flex} edges={["top", "bottom"]}>
        <View style={styles.header}>
          <View style={styles.side}>
            {onBack ? (
              <Pressable onPress={onBack} hitSlop={HIT_SLOP} style={styles.backButton}>
                <Feather name="chevron-left" size={26} color={theme.ink} />
              </Pressable>
            ) : null}
          </View>

          <View style={styles.dots}>
            {Array.from({ length: TOTAL_STEPS }, (_, i) => i + 1).map((dot) => (
              <View
                key={dot}
                style={[styles.dot, { backgroundColor: dot <= step ? theme.accent : theme.line }]}
              />
            ))}
          </View>

          <View style={styles.side} />
        </View>

        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>

        <View style={styles.footer}>{footer}</View>
      </SafeAreaView>
    </ThemedScreen>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: space.lg,
    paddingTop: space.sm,
  },
  side: {
    width: SIDE_WIDTH,
  },
  backButton: {
    minHeight: 44,
    minWidth: 44,
    justifyContent: "center",
    alignItems: "flex-start",
  },
  dots: {
    flexDirection: "row",
    gap: space.sm,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: radius.pill,
  },
  content: {
    padding: space.xl,
    gap: space.lg,
  },
  footer: {
    padding: space.xl,
    gap: space.md,
  },
});
