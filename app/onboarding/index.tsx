import { useRouter } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";

import { OnboardingScreen } from "@/components/onboarding-screen";
import { ThemedText } from "@/components/themed-text";
import { control, radius, space, useTheme } from "@/theme/tokens";

export default function PromiseScreen() {
  const theme = useTheme();
  const router = useRouter();

  return (
    <OnboardingScreen
      step={1}
      footer={
        <>
          <ThemedText variant="bodySmall" color={theme.muted} style={styles.footnote}>
            Takes two minutes to set up.
          </ThemedText>
          <Pressable
            style={[styles.button, { backgroundColor: theme.accent }]}
            onPress={() => router.push("/onboarding/starting-point")}
          >
            <ThemedText variant="button" color={theme.accentInk}>
              Start
            </ThemedText>
          </Pressable>
        </>
      }
    >
      <View style={styles.top}>
        <ThemedText variant="question">In 30 days, you&rsquo;ll know what to say.</ThemedText>
        <ThemedText variant="body" color={theme.muted}>
          A short prayer, morning and evening. No script, no performance.
        </ThemedText>
      </View>
    </OnboardingScreen>
  );
}

const styles = StyleSheet.create({
  top: {
    marginTop: space.xxl,
    gap: space.lg,
  },
  footnote: {
    textAlign: "center",
  },
  button: {
    minHeight: control.buttonHeight,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
});
