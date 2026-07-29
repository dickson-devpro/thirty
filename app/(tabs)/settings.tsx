import { useEffect, useState } from "react";
import DateTimePicker, { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { Platform, Pressable, StyleSheet, Switch, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { Colors } from "@/constants/theme";
import { useColorScheme } from "@/hooks/use-color-scheme";
import {
  getNotificationPermissionStatus,
  requestNotificationPermission,
  rescheduleAll,
} from "@/lib/notifications";
import { getSettings, saveSettings, Settings } from "@/lib/settings";

function timeToDate(time: string): Date {
  const [hour, minute] = time.split(":").map(Number);
  const date = new Date();
  date.setHours(hour, minute, 0, 0);
  return date;
}

function dateToTime(date: Date): string {
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

export default function SettingsScreen() {
  const colorScheme = useColorScheme() ?? "light";
  const palette = Colors[colorScheme];

  const [settings, setSettings] = useState<Settings | null>(null);
  const [permissionDenied, setPermissionDenied] = useState(false);

  useEffect(() => {
    getSettings().then(setSettings);
    getNotificationPermissionStatus().then((status) => {
      if (status === "denied") setPermissionDenied(true);
    });
  }, []);

  const persist = async (next: Settings) => {
    setSettings(next);
    await saveSettings(next);
    await rescheduleAll();
  };

  const handleToggle = async (value: boolean) => {
    if (!settings) return;

    if (value) {
      const granted = await requestNotificationPermission();
      if (!granted) {
        setPermissionDenied(true);
        return;
      }
    }

    setPermissionDenied(false);
    await persist({ ...settings, notificationsEnabled: value });
  };

  if (!settings) {
    return (
      <ThemedView style={styles.flex}>
        <SafeAreaView style={styles.flex} edges={["top"]} />
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.flex}>
      <SafeAreaView style={styles.flex} edges={["top"]}>
        <View style={styles.content}>
          <ThemedText type="title" style={styles.title}>
            Settings
          </ThemedText>

          <View style={styles.section}>
            <View style={styles.row}>
              <View style={styles.rowText}>
                <ThemedText style={styles.rowLabel}>Reminders</ThemedText>
                <ThemedText style={[styles.rowHelper, { color: palette.icon }]}>
                  Two reminders a day, at the times below.
                </ThemedText>
              </View>
              <Switch value={settings.notificationsEnabled} onValueChange={handleToggle} />
            </View>

            {permissionDenied ? (
              <ThemedText style={[styles.denied, { color: palette.icon }]}>
                Notifications are off in your phone&rsquo;s settings.
              </ThemedText>
            ) : null}
          </View>

          <View style={styles.section}>
            <TimeField
              label="Morning"
              time={settings.morningTime}
              onChange={(time) => persist({ ...settings, morningTime: time })}
            />
            <TimeField
              label="Evening"
              time={settings.eveningTime}
              onChange={(time) => persist({ ...settings, eveningTime: time })}
            />
          </View>
        </View>
      </SafeAreaView>
    </ThemedView>
  );
}

function TimeField({
  label,
  time,
  onChange,
}: {
  label: string;
  time: string;
  onChange: (time: string) => void;
}) {
  const colorScheme = useColorScheme() ?? "light";
  const palette = Colors[colorScheme];
  const value = timeToDate(time);

  if (Platform.OS === "android") {
    return (
      <Pressable
        style={styles.row}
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
        <ThemedText style={styles.rowLabel}>{label}</ThemedText>
        <ThemedText style={[styles.timeValue, { color: palette.tint }]}>{time}</ThemedText>
      </Pressable>
    );
  }

  return (
    <View style={styles.row}>
      <ThemedText style={styles.rowLabel}>{label}</ThemedText>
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
  flex: {
    flex: 1,
  },
  content: {
    padding: 20,
    gap: 28,
  },
  title: {
    fontSize: 28,
  },
  section: {
    gap: 12,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  rowLabel: {
    fontSize: 16,
    fontWeight: "600",
  },
  rowHelper: {
    fontSize: 13,
  },
  denied: {
    fontSize: 13,
  },
  timeValue: {
    fontSize: 16,
    fontWeight: "600",
  },
});
