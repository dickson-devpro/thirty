import { useEffect, useState } from "react";
import DateTimePicker, { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { useRouter } from "expo-router";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { RuleBuilder } from "@/components/rule-builder";
import { ThemedScreen } from "@/components/themed-screen";
import { ThemedText } from "@/components/themed-text";
import {
  getNotificationPermissionStatus,
  requestNotificationPermission,
  rescheduleAll,
} from "@/lib/notifications";
import { startNewRun } from "@/lib/runs";
import { getSettings, saveSettings, Settings } from "@/lib/settings";
import { HIT_SLOP, space, useTheme } from "@/theme/tokens";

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
  const theme = useTheme();
  const router = useRouter();

  const [settings, setSettings] = useState<Settings | null>(null);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [editingRule, setEditingRule] = useState(false);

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

  const handleToggleRotate = async (value: boolean) => {
    if (!settings) return;
    await persist({ ...settings, rotateEveningQuestions: value });
  };

  const handleSaveRule = async (rule: Settings["myRule"]) => {
    if (!settings) return;
    await persist({ ...settings, myRule: rule });
    setEditingRule(false);
  };

  const handleStartNewRun = () => {
    Alert.alert("Start the 30 days again?", "Your finished run stays saved.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Start",
        onPress: async () => {
          await startNewRun();
          router.push("/");
        },
      },
    ]);
  };

  if (!settings) {
    return (
      <ThemedScreen>
        <SafeAreaView style={styles.flex} edges={["top"]} />
      </ThemedScreen>
    );
  }

  return (
    <ThemedScreen>
      <SafeAreaView style={styles.flex} edges={["top"]}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <ScrollView
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="interactive"
          >
            <ThemedText variant="title">Settings</ThemedText>

            <View style={styles.section}>
              <View style={styles.row}>
                <View style={styles.rowText}>
                  <ThemedText variant="button">Reminders</ThemedText>
                  <ThemedText variant="bodySmall" color={theme.muted}>
                    Two reminders a day, at the times below.
                  </ThemedText>
                </View>
                <Switch value={settings.notificationsEnabled} onValueChange={handleToggle} />
              </View>

              {permissionDenied ? (
                <ThemedText variant="bodySmall" color={theme.muted}>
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

            <View style={styles.section}>
              <ThemedText variant="button">Your rule</ThemedText>
              {editingRule ? (
                <RuleBuilder initialRule={settings.myRule} saveLabel="Save rule" onSave={handleSaveRule} />
              ) : settings.myRule ? (
                <>
                  {settings.myRule.map((m) => (
                    <ThemedText key={m.name} variant="body">
                      {m.name} — {Math.round(m.durationSeconds / 60)} min
                    </ThemedText>
                  ))}
                  <Pressable onPress={() => setEditingRule(true)} style={styles.editLink} hitSlop={HIT_SLOP}>
                    <ThemedText variant="button" color={theme.accent}>
                      Edit
                    </ThemedText>
                  </Pressable>
                </>
              ) : (
                <ThemedText variant="bodySmall" color={theme.muted}>
                  You&rsquo;ll build this on Day 30.
                </ThemedText>
              )}
            </View>

            <View style={styles.section}>
              <View style={styles.row}>
                <View style={styles.rowText}>
                  <ThemedText variant="button">Rotate evening questions</ThemedText>
                  <ThemedText variant="bodySmall" color={theme.muted}>
                    Once you&rsquo;re through the 30 days: draw evening from the question bank
                    instead of the fixed pattern.
                  </ThemedText>
                </View>
                <Switch value={settings.rotateEveningQuestions} onValueChange={handleToggleRotate} />
              </View>
            </View>

            <View style={styles.section}>
              <Pressable onPress={handleStartNewRun} style={styles.startRunButton} hitSlop={HIT_SLOP}>
                <ThemedText variant="button" color={theme.danger}>
                  Start the 30 days again
                </ThemedText>
              </Pressable>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </ThemedScreen>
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
  const theme = useTheme();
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
        <ThemedText variant="button">{label}</ThemedText>
        <ThemedText variant="button" color={theme.accent}>
          {time}
        </ThemedText>
      </Pressable>
    );
  }

  return (
    <View style={styles.row}>
      <ThemedText variant="button">{label}</ThemedText>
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
    padding: space.xl,
    gap: space.xxl,
    paddingBottom: space.xxxl,
  },
  section: {
    gap: space.md,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space.md,
    minHeight: 44,
  },
  rowText: {
    flex: 1,
    gap: space.xs / 2,
  },
  editLink: {
    minHeight: 44,
    justifyContent: "center",
    alignSelf: "flex-start",
  },
  startRunButton: {
    minHeight: 44,
    justifyContent: "center",
    alignSelf: "flex-start",
  },
});
