import { useCallback, useEffect, useRef, useState } from "react";
import DateTimePicker, { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { useFocusEffect, useRouter } from "expo-router";
import Constants from "expo-constants";
import * as Linking from "expo-linking";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Switch,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { RuleBuilder } from "@/components/rule-builder";
import { ThemedScreen } from "@/components/themed-screen";
import { ThemedText } from "@/components/themed-text";
import { maybeAdvanceDay } from "@/lib/day-advance";
import { buildReadableExport } from "@/lib/export";
import {
  getNotificationPermissionStatus,
  requestNotificationPermission,
  rescheduleAll,
} from "@/lib/notifications";
import { useOnboarding } from "@/hooks/use-onboarding";
import { PRIVACY_URL, TERMS_URL } from "@/lib/links";
import { deleteAllData } from "@/lib/privacy";
import { restore } from "@/lib/purchases";
import { deleteRecordingsOlderThan90Days, getStorageStats } from "@/lib/recordings";
import { Run, startNewRun } from "@/lib/runs";
import { getSettings, saveSettings, Settings } from "@/lib/settings";
import { HIT_SLOP, space, useTheme } from "@/theme/tokens";

const DEV_TAP_TARGET = 5;
const DEV_TAP_WINDOW_MS = 2000;

function timeToDate(time: string): Date {
  const [hour, minute] = time.split(":").map(Number);
  const date = new Date();
  date.setHours(hour, minute, 0, 0);
  return date;
}

function dateToTime(date: Date): string {
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function SettingsScreen() {
  const theme = useTheme();
  const router = useRouter();
  const tabBarHeight = useBottomTabBarHeight();
  const { resetOnboarding } = useOnboarding();

  const [settings, setSettings] = useState<Settings | null>(null);
  const [activeRun, setActiveRun] = useState<Run | null>(null);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [editingRule, setEditingRule] = useState(false);
  const [storage, setStorage] = useState({ count: 0, totalBytes: 0 });
  const [cleaning, setCleaning] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [restoring, setRestoring] = useState(false);

  const devTapCount = useRef(0);
  const devTapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    getSettings().then(setSettings);
    getNotificationPermissionStatus().then((status) => {
      if (status === "denied") setPermissionDenied(true);
    });
  }, []);

  const loadStorage = useCallback(() => {
    setStorage(getStorageStats());
  }, []);

  useFocusEffect(
    useCallback(() => {
      maybeAdvanceDay().then(setActiveRun);
      loadStorage();
    }, [loadStorage])
  );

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

  const handleSaveRule = async (rule: Settings["myRule"]) => {
    if (!settings) return;
    await persist({ ...settings, myRule: rule });
    setEditingRule(false);
  };

  const handleStartNewRun = () => {
    Alert.alert("Start again from Day 1?", "Your current answers are kept. You'll be able to read them again when you finish.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Start again",
        onPress: async () => {
          await startNewRun();
          router.push("/");
        },
      },
    ]);
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const text = await buildReadableExport();
      await Share.share({ message: text });
    } finally {
      setExporting(false);
    }
  };

  const handleRestore = async () => {
    setRestoring(true);
    const result = await restore();
    setRestoring(false);

    if (result.status === "success") {
      Alert.alert("Restored", "Your subscription is active on this device.");
    } else if (result.status === "error") {
      Alert.alert("Restore purchases", result.message);
    }
  };

  const handleCleanOldRecordings = async () => {
    setCleaning(true);
    try {
      const deleted = await deleteRecordingsOlderThan90Days();
      loadStorage();
      Alert.alert(deleted === 0 ? "Nothing to clean up" : "Done", deleted === 0 ? "No recordings older than 90 days." : `Removed ${deleted} recording${deleted === 1 ? "" : "s"}.`);
    } finally {
      setCleaning(false);
    }
  };

  const handleVersionTap = () => {
    devTapCount.current += 1;
    if (devTapTimer.current) clearTimeout(devTapTimer.current);
    devTapTimer.current = setTimeout(() => {
      devTapCount.current = 0;
    }, DEV_TAP_WINDOW_MS);

    if (devTapCount.current >= DEV_TAP_TARGET) {
      devTapCount.current = 0;
      if (devTapTimer.current) clearTimeout(devTapTimer.current);
      Alert.alert("[dev] Reset progress?", "Wipes all local data immediately. Dev use only.", [
        { text: "Cancel", style: "cancel" },
        {
          text: "Reset",
          style: "destructive",
          onPress: async () => {
            await deleteAllData();
            router.replace("/");
          },
        },
      ]);
    }
  };

  const handleVersionLongPress = () => {
    Alert.alert("[dev] Replay onboarding?", "Sends you back through onboarding next launch. Dev use only.", [
      { text: "Cancel", style: "cancel" },
      { text: "Reset", style: "destructive", onPress: resetOnboarding },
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
            contentContainerStyle={[styles.content, { paddingBottom: tabBarHeight + space.xxl }]}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="interactive"
            showsVerticalScrollIndicator={false}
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
                <Switch
                  value={settings.notificationsEnabled}
                  onValueChange={handleToggle}
                  trackColor={{ true: theme.accent }}
                />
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

            {activeRun?.completedAt ? (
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
                    Not set yet.
                  </ThemedText>
                )}
              </View>
            ) : null}

            <View style={styles.section}>
              <ThemedText variant="body" color={theme.muted} style={styles.sectionHeader}>
                Storage
              </ThemedText>
              <ThemedText variant="body">
                {storage.count} recording{storage.count === 1 ? "" : "s"} · {formatBytes(storage.totalBytes)}
              </ThemedText>
              <Pressable onPress={handleCleanOldRecordings} style={styles.linkRow} hitSlop={HIT_SLOP} disabled={cleaning}>
                <ThemedText variant="button" color={theme.accent}>
                  {cleaning ? "Cleaning…" : "Delete recordings older than 90 days"}
                </ThemedText>
              </Pressable>
              <ThemedText variant="bodySmall" color={theme.muted}>
                Day 1 and day 29 are never included.
              </ThemedText>
            </View>

            <View style={styles.section}>
              <ThemedText variant="body" color={theme.muted} style={styles.sectionHeader}>
                Privacy
              </ThemedText>
              <Pressable onPress={handleExport} style={styles.linkRow} hitSlop={HIT_SLOP} disabled={exporting}>
                <ThemedText variant="button" color={theme.accent}>
                  {exporting ? "Preparing…" : "Export everything"}
                </ThemedText>
              </Pressable>
              <Pressable onPress={() => router.push("/delete-everything")} style={styles.linkRow} hitSlop={HIT_SLOP}>
                <ThemedText variant="button" color={theme.danger}>
                  Delete everything
                </ThemedText>
              </Pressable>
              <ThemedText variant="bodySmall" color={theme.muted}>
                Everything is stored on this phone only. If you delete the app or lose the phone,
                it&rsquo;s gone. Export a copy to keep it.
              </ThemedText>
              <Pressable onPress={() => Linking.openURL(TERMS_URL)} style={styles.linkRow} hitSlop={HIT_SLOP}>
                <ThemedText variant="button" color={theme.accent}>
                  Terms
                </ThemedText>
              </Pressable>
              <Pressable onPress={() => Linking.openURL(PRIVACY_URL)} style={styles.linkRow} hitSlop={HIT_SLOP}>
                <ThemedText variant="button" color={theme.accent}>
                  Privacy
                </ThemedText>
              </Pressable>
            </View>

            <View style={styles.section}>
              <Pressable onPress={handleRestore} style={styles.linkRow} hitSlop={HIT_SLOP} disabled={restoring}>
                <ThemedText variant="button" color={theme.accent}>
                  {restoring ? "Restoring…" : "Restore purchases"}
                </ThemedText>
              </Pressable>
            </View>

            <View style={styles.section}>
              <Pressable onPress={handleStartNewRun} style={styles.linkRow} hitSlop={HIT_SLOP}>
                <ThemedText variant="button" color={theme.accent}>
                  Start again from Day 1
                </ThemedText>
              </Pressable>
            </View>

            <Pressable onPress={handleVersionTap} onLongPress={handleVersionLongPress} hitSlop={HIT_SLOP}>
              <ThemedText variant="bodySmall" color={theme.muted} style={styles.version}>
                Version {Constants.expoConfig?.version ?? "1.0.0"}
              </ThemedText>
            </Pressable>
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
  },
  section: {
    gap: space.lg,
  },
  sectionHeader: {
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 1,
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
  linkRow: {
    minHeight: 44,
    justifyContent: "center",
    alignSelf: "flex-start",
  },
  version: {
    textAlign: "center",
  },
});
