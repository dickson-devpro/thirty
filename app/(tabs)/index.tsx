import { useCallback, useState } from "react";
import { useFocusEffect, useRouter } from "expo-router";
import { ActivityIndicator, Alert, Pressable, ScrollView, Share, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { DayThirtyHandover } from "@/components/day-thirty-handover";
import { ThemedScreen } from "@/components/themed-screen";
import { ThemedText } from "@/components/themed-text";
import { getBlockForDay, getDay, SessionSlot, TOTAL_DAYS } from "@/content";
import { maybeAdvanceDay } from "@/lib/day-advance";
import { buildReadableExport } from "@/lib/export";
import { formatTime12h, isEveningUnlocked, isPastTimeToday, needsPaywall } from "@/lib/gating";
import { rescheduleAll } from "@/lib/notifications";
import { Answer, daysSinceLastActive, getAnswer, getEveningEntry, recalculateStreak, todayDateStr } from "@/lib/progress";
import { DEFAULT_RUN_ID, getRuns, Run, setFirstDayResolved } from "@/lib/runs";
import { getSettings, saveSettings, Settings } from "@/lib/settings";
import { HIT_SLOP, control, radius, space, useTheme } from "@/theme/tokens";

type Mode = "challenge" | "handover" | "evergreen";
/** Which of today's two sessions is next — "done" means both are finished. */
type ReadState = "morning" | "evening-locked" | "evening" | "done" | "deferred";

/** currentDay values meaning "just finished day 7 / 15 / 30" — each offers an export nudge exactly once, ever. */
const EXPORT_MILESTONES = [8, 16, 31];

function pendingExportMilestone(currentDay: number, isEvergreen: boolean, shown: number[]): number | null {
  for (const milestone of EXPORT_MILESTONES) {
    if (shown.includes(milestone)) continue;
    if (milestone === 31 ? isEvergreen : currentDay >= milestone) return milestone;
  }
  return null;
}

function computeReadState(
  morningAnswer: Answer | undefined,
  eveningDone: boolean,
  eveningTime: string
): ReadState {
  if (!morningAnswer) return "morning";
  if (eveningDone) return "done";
  return isEveningUnlocked(morningAnswer.savedAt, eveningTime) ? "evening" : "evening-locked";
}

export default function TodayScreen() {
  const theme = useTheme();
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<Mode>("challenge");
  const [activeRun, setActiveRun] = useState<Run | null>(null);
  const [runs, setRuns] = useState<Run[]>([]);
  const [gapDays, setGapDays] = useState<number | null>(null);
  const [readState, setReadState] = useState<ReadState>("morning");
  const [settings, setSettings] = useState<Settings | null>(null);
  const [exporting, setExporting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const run = await maybeAdvanceDay();
    if (await needsPaywall(run.currentDay)) {
      router.push("/paywall");
    }
    const allRuns = await getRuns();
    setActiveRun(run);
    setRuns(allRuns);

    const progress = await recalculateStreak();
    setGapDays(daysSinceLastActive(progress));

    if (run.currentDay <= TOTAL_DAYS) {
      setMode("challenge");
      const currentSettings = await getSettings();
      setSettings(currentSettings);

      if (run.id === DEFAULT_RUN_ID && run.currentDay === 1 && !run.firstDayPrompted) {
        const [morning0, evening0] = await Promise.all([
          getAnswer(run.id, 1, "morning"),
          getAnswer(run.id, 1, "evening"),
        ]);
        if (!morning0 && !evening0 && isPastTimeToday(currentSettings.eveningTime)) {
          Alert.alert("It's late in the day.", "Would you rather start fresh in the morning?", [
            {
              text: "Start Day 1 now",
              onPress: async () => {
                await setFirstDayResolved(run.id, false);
                await load();
              },
            },
            {
              text: "Start tomorrow morning",
              onPress: async () => {
                await setFirstDayResolved(run.id, true);
                await rescheduleAll();
                await load();
              },
            },
          ]);
          return; // stays on the loading spinner until the choice resolves
        }
        await setFirstDayResolved(run.id, false);
      }

      if (run.currentDay === 1 && run.firstDayDeferred && !isPastTimeToday(currentSettings.morningTime)) {
        setReadState("deferred");
        setLoading(false);
        return;
      }

      const [morningAnswer, eveningAnswer] = await Promise.all([
        getAnswer(run.id, run.currentDay, "morning"),
        getAnswer(run.id, run.currentDay, "evening"),
      ]);
      setReadState(computeReadState(morningAnswer, Boolean(eveningAnswer), currentSettings.eveningTime));
    } else if (!run.acknowledgedAt) {
      setMode("handover");
    } else {
      setMode("evergreen");
      const currentSettings = await getSettings();
      setSettings(currentSettings);
      const today = todayDateStr();
      const morningAnswer = await getAnswer(run.id, `evergreen:${today}`, "morning");
      const eveningDone = Boolean((await getEveningEntry(run.id, today))?.completedAt);
      setReadState(computeReadState(morningAnswer, eveningDone, currentSettings.eveningTime));
    }

    setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const dismissExportMilestone = async (milestone: number) => {
    const current = settings ?? (await getSettings());
    const next = { ...current, exportPromptsShown: [...current.exportPromptsShown, milestone] };
    setSettings(next);
    await saveSettings(next);
  };

  const handleExportCardExport = async (milestone: number) => {
    setExporting(true);
    try {
      const text = await buildReadableExport();
      await Share.share({ message: text });
    } finally {
      setExporting(false);
      await dismissExportMilestone(milestone);
    }
  };

  if (loading || !activeRun) {
    return (
      <ThemedScreen style={styles.center}>
        <SafeAreaView>
          <ActivityIndicator color={theme.accent} />
        </SafeAreaView>
      </ThemedScreen>
    );
  }

  if (mode === "handover") {
    return (
      <ThemedScreen>
        <SafeAreaView style={styles.flex} edges={["top", "bottom"]}>
          <DayThirtyHandover runs={runs} activeRun={activeRun} onFinish={load} />
        </SafeAreaView>
      </ThemedScreen>
    );
  }

  if (readState === "deferred") {
    return (
      <ThemedScreen>
        <SafeAreaView style={styles.flex} edges={["top", "bottom"]}>
          <View style={styles.content}>
            <View style={styles.top}>
              <ThemedText variant="body" color={theme.muted}>
                Day 1 opens at {formatTime12h(settings?.morningTime ?? "07:00")}.
              </ThemedText>
            </View>
          </View>
        </SafeAreaView>
      </ThemedScreen>
    );
  }

  const challengeDay = mode === "challenge" ? getDay(activeRun.currentDay) : null;
  const challengeBlock = mode === "challenge" ? getBlockForDay(activeRun.currentDay) : null;
  const showReading = readState === "morning" && Boolean(challengeDay);

  const eyebrow =
    mode === "challenge"
      ? `Day ${activeRun.currentDay} of ${TOTAL_DAYS} · ${challengeBlock?.title}`
      : new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });

  const targetSlot: SessionSlot = readState === "morning" ? "morning" : "evening";
  const isChallengeDone = mode === "challenge" && readState === "done";
  const exportMilestone = settings
    ? pendingExportMilestone(activeRun.currentDay, mode === "evergreen", settings.exportPromptsShown)
    : null;

  const primaryLabel =
    readState === "done"
      ? isChallengeDone
        ? "Today's recap"
        : "Done today. Open it again"
      : readState === "morning"
        ? "Start praying · about 6 min"
        : "Look back on today · about 3 min";

  const openRecap = () => {
    router.push({ pathname: "/day/[day]", params: { day: String(activeRun.currentDay) } });
  };

  const handlePrimaryPress = () => {
    if (isChallengeDone) {
      openRecap();
      return;
    }
    router.push({ pathname: "/session", params: { slot: targetSlot } });
  };

  return (
    <ThemedScreen>
      <SafeAreaView style={styles.flex} edges={["top", "bottom"]}>
        <View style={styles.content}>
          <ScrollView style={styles.flex} contentContainerStyle={styles.top} showsVerticalScrollIndicator={false}>
            <ThemedText variant="meta">{eyebrow}</ThemedText>
            {challengeDay ? <ThemedText variant="title">{challengeDay.title}</ThemedText> : null}

            {showReading ? (
              <>
                <ThemedText variant="body">{challengeDay!.idea}</ThemedText>
                <View style={styles.scriptureBlock}>
                  <ThemedText variant="scripture">{challengeDay!.scriptureText}</ThemedText>
                  <ThemedText variant="bodySmall" color={theme.muted}>
                    {challengeDay!.scriptureRef}
                  </ThemedText>
                </View>
              </>
            ) : null}

            {readState === "evening-locked" ? (
              <ThemedText variant="bodySmall" color={theme.muted} style={styles.gapLine}>
                Evening opens at {formatTime12h(settings?.eveningTime ?? "21:30")}.
              </ThemedText>
            ) : null}

            {gapDays !== null && gapDays >= 7 ? (
              <ThemedText variant="bodySmall" color={theme.muted} style={styles.gapLine}>
                It&rsquo;s been a few days.{" "}
                {mode === "challenge" ? `Day ${activeRun.currentDay} is` : "Today is"} right where you left
                it.
              </ThemedText>
            ) : null}
            {exportMilestone !== null ? (
              <View style={[styles.exportCard, { borderColor: theme.line }]}>
                <ThemedText variant="body">Keep a copy of what you&rsquo;ve written so far?</ThemedText>
                <View style={styles.exportCardActions}>
                  <Pressable onPress={() => dismissExportMilestone(exportMilestone)} hitSlop={HIT_SLOP} style={styles.editLink}>
                    <ThemedText variant="button" color={theme.muted}>
                      Not now
                    </ThemedText>
                  </Pressable>
                  <Pressable
                    onPress={() => handleExportCardExport(exportMilestone)}
                    hitSlop={HIT_SLOP}
                    style={styles.editLink}
                    disabled={exporting}
                  >
                    <ThemedText variant="button" color={theme.accent}>
                      {exporting ? "Preparing…" : "Export"}
                    </ThemedText>
                  </Pressable>
                </View>
              </View>
            ) : null}
          </ScrollView>

          <View style={styles.buttonCluster}>
            {mode === "challenge" && (readState === "evening" || readState === "evening-locked") ? (
              <Pressable
                style={[styles.button, { backgroundColor: theme.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: theme.line }]}
                onPress={openRecap}
              >
                <ThemedText variant="button" color={theme.ink}>
                  Morning recap
                </ThemedText>
              </Pressable>
            ) : null}

            {readState !== "evening-locked" ? (
              <Pressable
                style={[
                  styles.button,
                  readState === "done" && !isChallengeDone
                    ? { backgroundColor: theme.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: theme.line }
                    : { backgroundColor: theme.accent },
                ]}
                onPress={handlePrimaryPress}
              >
                <ThemedText variant="button" color={readState === "done" && !isChallengeDone ? theme.ink : theme.accentInk}>
                  {primaryLabel}
                </ThemedText>
              </Pressable>
            ) : null}
          </View>
        </View>
      </SafeAreaView>
    </ThemedScreen>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    flex: 1,
    padding: space.xl,
  },
  top: {
    gap: space.lg,
    marginTop: space.md,
  },
  scriptureBlock: {
    gap: space.sm,
    marginTop: space.md,
  },
  gapLine: {
    marginTop: space.sm,
  },
  buttonCluster: {
    marginTop: "auto",
    gap: space.md,
  },
  button: {
    minHeight: control.buttonHeight,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  exportCard: {
    marginTop: space.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.md,
    padding: space.lg,
    gap: space.sm,
  },
  exportCardActions: {
    flexDirection: "row",
    gap: space.lg,
  },
  editLink: {
    minHeight: 44,
    justifyContent: "center",
    alignSelf: "flex-start",
  },
});
