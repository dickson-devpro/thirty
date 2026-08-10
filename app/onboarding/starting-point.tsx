import { useEffect, useState } from "react";
import { useRouter } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";

import { OnboardingScreen } from "@/components/onboarding-screen";
import { ThemedText } from "@/components/themed-text";
import { STARTING_POINTS } from "@/content/onboarding";
import { getSettings, saveSettings } from "@/lib/settings";
import { control, HIT_SLOP, radius, space, useTheme } from "@/theme/tokens";

export default function StartingPointScreen() {
  const theme = useTheme();
  const router = useRouter();
  const [selected, setSelected] = useState<string | undefined>();

  useEffect(() => {
    getSettings().then((s) => setSelected(s.startingPoint || undefined));
  }, []);

  const handleContinue = async () => {
    if (!selected) return;
    const settings = await getSettings();
    await saveSettings({ ...settings, startingPoint: selected });
    router.push("/onboarding/hard-parts");
  };

  return (
    <OnboardingScreen
      step={2}
      onBack={() => router.back()}
      footer={
        <Pressable
          style={[styles.button, { backgroundColor: theme.accent }, !selected && styles.buttonDisabled]}
          onPress={handleContinue}
          disabled={!selected}
        >
          <ThemedText variant="button" color={theme.accentInk}>
            Continue
          </ThemedText>
        </Pressable>
      }
    >
      <ThemedText variant="title">Where are you starting?</ThemedText>

      <View style={styles.options}>
        {STARTING_POINTS.map((option) => {
          const isSelected = selected === option.id;
          return (
            <Pressable
              key={option.id}
              style={[
                styles.option,
                { borderColor: theme.line },
                isSelected ? { backgroundColor: theme.accent, borderColor: theme.accent } : null,
              ]}
              onPress={() => setSelected(option.id)}
              hitSlop={HIT_SLOP}
            >
              <ThemedText variant="body" color={isSelected ? theme.accentInk : theme.ink}>
                {option.label}
              </ThemedText>
            </Pressable>
          );
        })}
      </View>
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
