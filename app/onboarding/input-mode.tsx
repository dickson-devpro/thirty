import { useEffect, useState } from "react";
import { useRouter } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";

import { OnboardingScreen } from "@/components/onboarding-screen";
import { ThemedText } from "@/components/themed-text";
import { getSettings, saveSettings } from "@/lib/settings";
import { control, HIT_SLOP, radius, space, useTheme } from "@/theme/tokens";

type Choice = "writing" | "speaking" | "not-sure";

const OPTIONS: { id: Choice; label: string }[] = [
  { id: "writing", label: "In writing" },
  { id: "speaking", label: "Out loud" },
  { id: "not-sure", label: "I'll decide later" },
];

export default function InputModeScreen() {
  const theme = useTheme();
  const router = useRouter();
  const [choice, setChoice] = useState<Choice | undefined>();

  useEffect(() => {
    getSettings().then((s) => {
      if (s.inputMode === "voice") setChoice("speaking");
    });
  }, []);

  const handleContinue = async () => {
    if (!choice) return;
    const settings = await getSettings();
    await saveSettings({ ...settings, inputMode: choice === "speaking" ? "voice" : "text" });
    router.push("/onboarding/times");
  };

  return (
    <OnboardingScreen
      step={5}
      onBack={() => router.back()}
      footer={
        <Pressable
          style={[styles.button, { backgroundColor: theme.accent }, !choice && styles.buttonDisabled]}
          onPress={handleContinue}
          disabled={!choice}
        >
          <ThemedText variant="button" color={theme.accentInk}>
            Continue
          </ThemedText>
        </Pressable>
      }
    >
      <ThemedText variant="title">How do you want to pray?</ThemedText>

      <View style={styles.options}>
        {OPTIONS.map((option) => {
          const isSelected = choice === option.id;
          return (
            <Pressable
              key={option.id}
              style={[
                styles.option,
                { borderColor: theme.line },
                isSelected ? { backgroundColor: theme.accent, borderColor: theme.accent } : null,
              ]}
              onPress={() => setChoice(option.id)}
              hitSlop={HIT_SLOP}
            >
              <ThemedText variant="body" color={isSelected ? theme.accentInk : theme.ink}>
                {option.label}
              </ThemedText>
            </Pressable>
          );
        })}
      </View>

      <ThemedText variant="bodySmall" color={theme.muted}>
        You can switch at any point.
      </ThemedText>

      {choice === "speaking" ? (
        <ThemedText variant="bodySmall" color={theme.muted} style={styles.italic}>
          Praying out loud is its own skill. Worth practising.
        </ThemedText>
      ) : null}
    </OnboardingScreen>
  );
}

const styles = StyleSheet.create({
  options: {
    gap: space.md,
    marginTop: space.md,
  },
  option: {
    minHeight: 44,
    justifyContent: "center",
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.md,
    paddingVertical: space.md,
    paddingHorizontal: space.lg,
  },
  italic: {
    fontStyle: "italic",
  },
  button: {
    minHeight: control.buttonHeight,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonDisabled: {
    opacity: 0.4,
  },
});
