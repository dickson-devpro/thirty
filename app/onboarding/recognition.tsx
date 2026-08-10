import { useEffect, useState } from "react";
import { useRouter } from "expo-router";
import { Pressable, StyleSheet } from "react-native";

import { OnboardingScreen } from "@/components/onboarding-screen";
import { ThemedText } from "@/components/themed-text";
import { getHardPart } from "@/content/onboarding";
import { getSettings } from "@/lib/settings";
import { control, radius, useTheme } from "@/theme/tokens";

export default function RecognitionScreen() {
  const theme = useTheme();
  const router = useRouter();
  // getHardPart(undefined) already resolves to the "don't know what to say"
  // fallback, so this renders the right copy immediately — no loading state.
  const [hardPartId, setHardPartId] = useState<string | undefined>();

  useEffect(() => {
    getSettings().then((s) => setHardPartId(s.hardParts[0]));
  }, []);

  const hardPart = getHardPart(hardPartId);

  return (
    <OnboardingScreen
      step={4}
      onBack={() => router.back()}
      footer={
        <Pressable
          style={[styles.button, { backgroundColor: theme.accent }]}
          onPress={() => router.push("/onboarding/input-mode")}
        >
          <ThemedText variant="button" color={theme.accentInk}>
            Show me Day 1
          </ThemedText>
        </Pressable>
      }
    >
      <ThemedText variant="title">You&rsquo;re in normal company.</ThemedText>
      <ThemedText variant="body">{hardPart.recognitionBody}</ThemedText>
    </OnboardingScreen>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: control.buttonHeight,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
});
