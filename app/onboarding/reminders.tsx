import { useRouter } from "expo-router";
import { Pressable, StyleSheet } from "react-native";

import { OnboardingScreen } from "@/components/onboarding-screen";
import { ThemedText } from "@/components/themed-text";
import { useOnboarding } from "@/hooks/use-onboarding";
import { requestNotificationPermission, rescheduleAll } from "@/lib/notifications";
import { getSettings, saveSettings } from "@/lib/settings";
import { control, HIT_SLOP, radius, space, useTheme } from "@/theme/tokens";

export default function RemindersScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { completeOnboarding } = useOnboarding();

  const handleTurnOn = async () => {
    const granted = await requestNotificationPermission();
    const settings = await getSettings();
    await saveSettings({ ...settings, notificationsEnabled: granted });
    if (granted) await rescheduleAll();
    await completeOnboarding();
  };

  const handleNotNow = async () => {
    await completeOnboarding();
  };

  return (
    <OnboardingScreen
      step={7}
      onBack={() => router.back()}
      footer={
        <>
          <Pressable style={[styles.button, { backgroundColor: theme.accent }]} onPress={handleTurnOn}>
            <ThemedText variant="button" color={theme.accentInk}>
              Turn on reminders
            </ThemedText>
          </Pressable>
          <Pressable onPress={handleNotNow} style={styles.linkButton} hitSlop={HIT_SLOP}>
            <ThemedText variant="button" color={theme.muted}>
              Not now
            </ThemedText>
          </Pressable>
          <ThemedText variant="bodySmall" color={theme.muted} style={styles.privacy}>
            Your answers stay on this phone. We never read them.
          </ThemedText>
        </>
      }
    >
      <ThemedText variant="title">Reminders</ThemedText>
      <ThemedText variant="body">
        Two reminders a day, at the times you picked. That&rsquo;s the only thing we&rsquo;ll ever send
        you.
      </ThemedText>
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
  linkButton: {
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  privacy: {
    textAlign: "center",
    marginTop: space.sm,
  },
});
