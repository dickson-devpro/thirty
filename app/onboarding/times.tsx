import { useEffect, useState } from "react";
import DateTimePicker, { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { useRouter } from "expo-router";
import { Platform, Pressable, StyleSheet, View } from "react-native";

import { OnboardingScreen } from "@/components/onboarding-screen";
import { ThemedText } from "@/components/themed-text";
import { getSettings, saveSettings } from "@/lib/settings";
import { control, radius, space, useTheme } from "@/theme/tokens";

function timeToDate(time: string): Date {
  const [hour, minute] = time.split(":").map(Number);
  const date = new Date();
  date.setHours(hour, minute, 0, 0);
  return date;
}

function dateToTime(date: Date): string {
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

export default function TimesScreen() {
  const theme = useTheme();
  const router = useRouter();
  const [morningTime, setMorningTime] = useState("07:00");
  const [eveningTime, setEveningTime] = useState("21:30");

  useEffect(() => {
    getSettings().then((s) => {
      setMorningTime(s.morningTime);
      setEveningTime(s.eveningTime);
    });
  }, []);

  const handleContinue = async () => {
    const settings = await getSettings();
    await saveSettings({ ...settings, morningTime, eveningTime });
    router.push("/onboarding/reminders");
  };

  return (
    <OnboardingScreen
      step={6}
      onBack={() => router.back()}
      footer={
        <Pressable style={[styles.button, { backgroundColor: theme.accent }]} onPress={handleContinue}>
          <ThemedText variant="button" color={theme.accentInk}>
            Continue
          </ThemedText>
        </Pressable>
      }
    >
      <ThemedText variant="title">When will you do this?</ThemedText>

      <TimeRow label="Morning" sublabel="About six minutes." time={morningTime} onChange={setMorningTime} />
      <TimeRow label="Evening" sublabel="About three minutes." time={eveningTime} onChange={setEveningTime} />
    </OnboardingScreen>
  );
}

function TimeRow({
  label,
  sublabel,
  time,
  onChange,
}: {
  label: string;
  sublabel: string;
  time: string;
  onChange: (time: string) => void;
}) {
  const theme = useTheme();
  const value = timeToDate(time);

  if (Platform.OS === "android") {
    return (
      <Pressable
        style={[styles.row, { borderColor: theme.line }]}
        onPress={() =>
          DateTimePickerAndroid.open({
            value,
            mode: "time",
            is24Hour: true,
            onChange: (_event, date) => {
              if (date) onChange(dateToTime(date));
            },
          })
        }
      >
        <View>
          <ThemedText variant="button">{label}</ThemedText>
          <ThemedText variant="bodySmall" color={theme.muted}>
            {sublabel}
          </ThemedText>
        </View>
        <ThemedText variant="button" color={theme.accent}>
          {time}
        </ThemedText>
      </Pressable>
    );
  }

  return (
    <View style={[styles.row, { borderColor: theme.line }]}>
      <View>
        <ThemedText variant="button">{label}</ThemedText>
        <ThemedText variant="bodySmall" color={theme.muted}>
          {sublabel}
        </ThemedText>
      </View>
      <DateTimePicker
        mode="time"
        display="compact"
        value={value}
        onChange={(_event, date) => {
          if (date) onChange(dateToTime(date));
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.md,
    padding: space.lg,
    marginTop: space.lg,
  },
  button: {
    minHeight: control.buttonHeight,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
});
