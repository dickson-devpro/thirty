import { useEffect, useState } from "react";
import { useRouter } from "expo-router";
import Feather from "@expo/vector-icons/Feather";
import { Pressable, StyleSheet, View } from "react-native";

import { OnboardingScreen } from "@/components/onboarding-screen";
import { ThemedText } from "@/components/themed-text";
import { HARD_PARTS } from "@/content/onboarding";
import { getSettings, saveSettings } from "@/lib/settings";
import { control, HIT_SLOP, radius, space, useTheme } from "@/theme/tokens";

export default function HardPartsScreen() {
  const theme = useTheme();
  const router = useRouter();
  const [selected, setSelected] = useState<string[]>([]);

  useEffect(() => {
    getSettings().then((s) => setSelected(s.hardParts));
  }, []);

  const toggle = (id: string) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleContinue = async () => {
    // Zero selected is a valid answer — this screen can be skipped.
    const settings = await getSettings();
    await saveSettings({ ...settings, hardParts: selected });
    router.push("/onboarding/recognition");
  };

  return (
    <OnboardingScreen
      step={3}
      onBack={() => router.back()}
      footer={
        <Pressable style={[styles.button, { backgroundColor: theme.accent }]} onPress={handleContinue}>
          <ThemedText variant="button" color={theme.accentInk}>
            Continue
          </ThemedText>
        </Pressable>
      }
    >
      <ThemedText variant="title">What&rsquo;s the hard part?</ThemedText>
      <ThemedText variant="bodySmall" color={theme.muted}>
        Pick as many as you like.
      </ThemedText>

      <View style={styles.options}>
        {HARD_PARTS.map((part) => {
          const isSelected = selected.includes(part.id);
          return (
            <Pressable
              key={part.id}
              style={[
                styles.option,
                {
                  borderColor: isSelected ? theme.accent : theme.line,
                  borderWidth: isSelected ? 2 : StyleSheet.hairlineWidth,
                },
              ]}
              onPress={() => toggle(part.id)}
              hitSlop={HIT_SLOP}
            >
              <ThemedText variant="body" style={styles.optionText}>
                {part.label}
              </ThemedText>
              {isSelected ? <Feather name="check" size={18} color={theme.accent} /> : null}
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
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 44,
    borderRadius: radius.md,
    paddingVertical: space.md,
    paddingHorizontal: space.lg,
  },
  optionText: {
    flex: 1,
    marginRight: space.md,
  },
  button: {
    minHeight: control.buttonHeight,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
});
