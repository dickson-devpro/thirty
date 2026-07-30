import { useCallback, useEffect, useRef, useState } from "react";
import { useFocusEffect, useRouter } from "expo-router";
import * as Haptics from "expo-haptics";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AudioPlayer } from "@/components/audio-player";
import { AudioRecorder } from "@/components/audio-recorder";
import { DayThirtyHandover } from "@/components/day-thirty-handover";
import { EveningWalkthrough } from "@/components/evening-walkthrough";
import { ThemedScreen } from "@/components/themed-screen";
import { ThemedText } from "@/components/themed-text";
import { getBlockForDay, getDay, SessionSlot, TOTAL_DAYS } from "@/content";
import { BankQuestion } from "@/content/evergreen";
import { getTodaysQuestion } from "@/lib/evergreen";
import {
  clearAudioAnswer,
  daysSinceLastActive,
  getAnswer,
  getEveningEntry,
  recalculateStreak,
  saveTextAnswer,
  saveVoiceAnswer,
  todayDateStr,
} from "@/lib/progress";
import { formatShortDate, getFlaggedForReview, markStillWaiting, PrayerRequest, resolvePrayer } from "@/lib/prayers";
import { isRecordingProtected } from "@/lib/recordings";
import { getActiveRun, getRuns, Run } from "@/lib/runs";
import { getSettings, InputMode, RuleMovement, saveSettings, Settings } from "@/lib/settings";
import { control, HIT_SLOP, radius, space, useTheme } from "@/theme/tokens";

type Mode = "challenge" | "handover" | "evergreen";

export default function TodayScreen() {
  const theme = useTheme();
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<Mode>("challenge");
  const [activeRun, setActiveRun] = useState<Run | null>(null);
  const [runs, setRuns] = useState<Run[]>([]);
  const [settings, setSettings] = useState<Settings | null>(null);

  // Challenge-day state
  const [slot, setSlot] = useState<SessionSlot>("morning");
  const [answerText, setAnswerText] = useState("");
  const [audioUri, setAudioUri] = useState<string | undefined>();
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [streakDays, setStreakDays] = useState(0);
  const [showGapMessage, setShowGapMessage] = useState(false);
  const openedDay22Sheet = useRef(false);

  // Evergreen state
  const [evergreenSlot, setEvergreenSlot] = useState<SessionSlot | null>(null);
  const [evergreenQuestion, setEvergreenQuestion] = useState<BankQuestion | null>(null);

  // Prayer resurfacing
  const [flagged, setFlagged] = useState<PrayerRequest | null>(null);
  const [resolvingStatus, setResolvingStatus] = useState<"answered" | "changed" | null>(null);
  const [resolutionNote, setResolutionNote] = useState("");

  const inputMode = settings?.inputMode ?? "text";

  const load = useCallback(async () => {
    setLoading(true);
    const run = await getActiveRun();
    const allRuns = await getRuns();
    const currentSettings = await getSettings();
    setActiveRun(run);
    setRuns(allRuns);
    setSettings(currentSettings);

    const progress = await recalculateStreak();
    setStreakDays(progress.streakDays);
    const gap = daysSinceLastActive(progress);
    setShowGapMessage(gap !== null && gap >= 2);

    if (run.currentDay <= TOTAL_DAYS) {
      setMode("challenge");
      const morningAnswer = await getAnswer(run.id, run.currentDay, "morning");
      const nextSlot: SessionSlot = morningAnswer ? "evening" : "morning";
      const existing = await getAnswer(run.id, run.currentDay, nextSlot);
      setSlot(nextSlot);
      setAnswerText(existing?.text ?? "");
      setAudioUri(existing?.audioUri);
      setSaved(Boolean(existing?.text));
    } else if (!run.acknowledgedAt) {
      setMode("handover");
    } else {
      setMode("evergreen");
      const today = todayDateStr();
      const morningAnswer = await getAnswer(run.id, `evergreen:${today}`, "morning");

      if (currentSettings.rotateEveningQuestions) {
        const eveningAnswer = await getAnswer(run.id, `evergreen:${today}`, "evening");
        const nextEvergreenSlot: SessionSlot | null = !morningAnswer
          ? "morning"
          : !eveningAnswer
            ? "evening"
            : null;
        setEvergreenSlot(nextEvergreenSlot);
        if (nextEvergreenSlot) {
          setEvergreenQuestion(await getTodaysQuestion(nextEvergreenSlot));
          const existing = nextEvergreenSlot === "morning" ? morningAnswer : eveningAnswer;
          setAnswerText(existing?.text ?? "");
          setAudioUri(existing?.audioUri);
          setSaved(Boolean(existing?.text));
        }
      } else {
        const eveningEntry = await getEveningEntry(run.id, today);
        const eveningDone = Boolean(eveningEntry?.completedAt);
        const nextEvergreenSlot: SessionSlot | null = !morningAnswer
          ? "morning"
          : !eveningDone
            ? "evening"
            : null;
        setEvergreenSlot(nextEvergreenSlot);
        if (nextEvergreenSlot === "morning") {
          setEvergreenQuestion(await getTodaysQuestion("morning"));
          setAnswerText(morningAnswer?.text ?? "");
          setAudioUri(morningAnswer?.audioUri);
          setSaved(Boolean(morningAnswer?.text));
        }
      }
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const loadFlagged = useCallback(async () => {
    const due = await getFlaggedForReview();
    setFlagged(due[0] ?? null);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadFlagged();
    }, [loadFlagged])
  );

  useEffect(() => {
    if (mode === "challenge" && activeRun?.currentDay === 22 && slot === "morning" && !openedDay22Sheet.current) {
      openedDay22Sheet.current = true;
      router.push("/prayer-add");
    }
  }, [mode, activeRun, slot, router]);

  const handleStillWaiting = async () => {
    if (!flagged) return;
    await markStillWaiting(flagged.id);
    await loadFlagged();
  };

  const handleResolvePress = (status: "answered" | "changed") => {
    setResolvingStatus(status);
    setResolutionNote("");
  };

  const handleCancelResolve = () => {
    setResolvingStatus(null);
    setResolutionNote("");
  };

  const handleConfirmResolve = async () => {
    if (!flagged || !resolvingStatus) return;
    await resolvePrayer(flagged.id, resolvingStatus, resolutionNote);
    if (resolvingStatus === "answered") {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    setResolvingStatus(null);
    setResolutionNote("");
    await loadFlagged();
  };

  const handleModeChange = async (nextInputMode: InputMode) => {
    if (!settings) return;
    const next = { ...settings, inputMode: nextInputMode };
    setSettings(next);
    await saveSettings(next);
  };

  const handleSaveText = async () => {
    if (!activeRun || !answerText.trim()) return;
    setSaving(true);
    const unit = mode === "evergreen" ? `evergreen:${todayDateStr()}` : activeRun.currentDay;
    const targetSlot = mode === "evergreen" ? evergreenSlot! : slot;
    await saveTextAnswer(activeRun.id, unit, targetSlot, answerText.trim());
    setSaving(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await load();
  };

  const handleVoiceSaved = async (uri: string) => {
    if (!activeRun) return;
    const unit = mode === "evergreen" ? `evergreen:${todayDateStr()}` : activeRun.currentDay;
    const targetSlot = mode === "evergreen" ? evergreenSlot! : slot;
    await saveVoiceAnswer(activeRun.id, unit, targetSlot, uri);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await load();
  };

  const handleDeleteAudio = async () => {
    if (!activeRun) return;
    const unit = mode === "evergreen" ? `evergreen:${todayDateStr()}` : activeRun.currentDay;
    const targetSlot = mode === "evergreen" ? evergreenSlot! : slot;
    await clearAudioAnswer(activeRun.id, unit, targetSlot);
    await load();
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

  const resurfaceCard = flagged ? (
    <View style={[styles.prayerCard, { borderColor: theme.line }]}>
      <ThemedText variant="body">{flagged.text}</ThemedText>
      <ThemedText variant="bodySmall" color={theme.muted}>
        You asked about this on {formatShortDate(flagged.lastAskedAt ?? flagged.createdAt)}. Any news?
      </ThemedText>

      {resolvingStatus ? (
        <>
          <TextInput
            style={[styles.noteInput, { borderColor: theme.line, color: theme.ink }]}
            placeholder="One line, if you want (optional)"
            placeholderTextColor={theme.muted}
            value={resolutionNote}
            onChangeText={setResolutionNote}
          />
          <View style={styles.prayerCardRow}>
            <Pressable onPress={handleCancelResolve} style={styles.prayerCardButton} hitSlop={HIT_SLOP}>
              <ThemedText variant="button" color={theme.muted}>
                Cancel
              </ThemedText>
            </Pressable>
            <Pressable
              onPress={handleConfirmResolve}
              style={[styles.prayerCardButton, { backgroundColor: theme.accent, borderColor: theme.accent }]}
              hitSlop={HIT_SLOP}
            >
              <ThemedText variant="button" color={theme.accentInk}>
                Save
              </ThemedText>
            </Pressable>
          </View>
        </>
      ) : (
        <View style={styles.prayerCardRow}>
          <Pressable
            onPress={() => handleResolvePress("answered")}
            style={[styles.prayerCardButton, { borderColor: theme.line }]}
            hitSlop={HIT_SLOP}
          >
            <ThemedText variant="button">Answered</ThemedText>
          </Pressable>
          <Pressable
            onPress={handleStillWaiting}
            style={[styles.prayerCardButton, { borderColor: theme.line }]}
            hitSlop={HIT_SLOP}
          >
            <ThemedText variant="button">Still waiting</ThemedText>
          </Pressable>
          <Pressable
            onPress={() => handleResolvePress("changed")}
            style={[styles.prayerCardButton, { borderColor: theme.line }]}
            hitSlop={HIT_SLOP}
          >
            <ThemedText variant="button">Changed</ThemedText>
          </Pressable>
        </View>
      )}
    </View>
  ) : null;

  if (mode === "evergreen" && evergreenSlot === "evening" && settings && !settings.rotateEveningQuestions) {
    return (
      <ThemedScreen>
        <SafeAreaView style={styles.flex} edges={["top", "bottom"]}>
          <EveningWalkthrough runId={activeRun.id} date={todayDateStr()} onDone={load} />
        </SafeAreaView>
      </ThemedScreen>
    );
  }

  if (mode === "evergreen" && !evergreenSlot) {
    return (
      <ThemedScreen>
        <SafeAreaView style={styles.flex} edges={["top"]}>
          <ScrollView contentContainerStyle={styles.content}>
            {resurfaceCard}
            <ThemedText variant="meta">
              {streakDays === 1 ? "1 day streak" : `${streakDays} day streak`}
            </ThemedText>
            <ThemedText variant="title">
              {new Date().toLocaleDateString(undefined, {
                weekday: "long",
                month: "long",
                day: "numeric",
              })}
            </ThemedText>
            <ThemedText variant="body">You&rsquo;ve done both today. Come back tomorrow.</ThemedText>
            <RuleReference rule={settings?.myRule} />
          </ScrollView>
        </SafeAreaView>
      </ThemedScreen>
    );
  }

  const challengeDay = mode === "challenge" ? getDay(activeRun.currentDay) : null;
  const challengeBlock = mode === "challenge" ? getBlockForDay(activeRun.currentDay) : null;

  if (mode === "challenge" && !challengeDay) {
    return (
      <ThemedScreen style={styles.center}>
        <SafeAreaView>
          <ThemedText variant="body">No content for day {activeRun.currentDay}.</ThemedText>
        </SafeAreaView>
      </ThemedScreen>
    );
  }

  const prompt = mode === "challenge" ? challengeDay![slot] : evergreenQuestion;
  const recordingUnit = mode === "evergreen" ? `evergreen:${todayDateStr()}` : activeRun.currentDay;
  const recordingSlot = mode === "evergreen" ? evergreenSlot! : slot;
  const isProtectedRecording = mode === "challenge" && isRecordingProtected(activeRun.currentDay);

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
            {resurfaceCard}

            {mode === "challenge" ? (
              <ThemedText variant="meta">
                Day {activeRun.currentDay} of {TOTAL_DAYS} · {challengeBlock?.title}
              </ThemedText>
            ) : (
              <ThemedText variant="meta">
                {new Date().toLocaleDateString(undefined, { month: "long", day: "numeric" })}
              </ThemedText>
            )}

            <ThemedText variant="bodySmall" color={theme.muted}>
              {streakDays === 1 ? "1 day streak" : `${streakDays} day streak`}
            </ThemedText>

            {showGapMessage ? (
              <ThemedText variant="body" style={styles.gapMessage}>
                You&rsquo;re not behind. {mode === "challenge" ? `Day ${activeRun.currentDay} is` : "Today is"} waiting.
              </ThemedText>
            ) : null}

            {mode === "challenge" ? (
              <>
                <ThemedText variant="title">{challengeDay!.title}</ThemedText>
                <ThemedText variant="body">{challengeDay!.idea}</ThemedText>
              </>
            ) : (
              <RuleReference rule={settings?.myRule} />
            )}

            <View style={styles.session}>
              <ThemedText variant="meta">{recordingSlot.toUpperCase()}</ThemedText>
              <ThemedText variant="question">{prompt?.question}</ThemedText>
              {prompt?.helper ? (
                <ThemedText variant="bodySmall" color={theme.muted}>
                  {prompt.helper}
                </ThemedText>
              ) : null}
              <Pressable onPress={() => router.push("/prayer-add")} hitSlop={HIT_SLOP} style={styles.addToListLink}>
                <ThemedText variant="button" color={theme.accent}>
                  + Add to prayer list
                </ThemedText>
              </Pressable>
            </View>

            <View style={[styles.modeToggle, { borderColor: theme.line }]}>
              <Pressable
                style={[styles.modeButton, inputMode === "text" ? { backgroundColor: theme.accent } : null]}
                onPress={() => handleModeChange("text")}
              >
                <ThemedText variant="button" color={inputMode === "text" ? theme.accentInk : theme.ink}>
                  Text
                </ThemedText>
              </Pressable>
              <Pressable
                style={[styles.modeButton, inputMode === "voice" ? { backgroundColor: theme.accent } : null]}
                onPress={() => handleModeChange("voice")}
              >
                <ThemedText variant="button" color={inputMode === "voice" ? theme.accentInk : theme.ink}>
                  Voice
                </ThemedText>
              </Pressable>
            </View>

            {inputMode === "text" ? (
              <>
                <TextInput
                  style={[styles.input, { borderColor: theme.line, color: theme.ink }]}
                  multiline
                  placeholder="Write it here."
                  placeholderTextColor={theme.muted}
                  value={answerText}
                  onChangeText={(text) => {
                    setAnswerText(text);
                    setSaved(false);
                  }}
                />

                <Pressable
                  style={[styles.button, { backgroundColor: theme.accent }, !answerText.trim() && styles.buttonDisabled]}
                  onPress={handleSaveText}
                  disabled={!answerText.trim() || saving}
                >
                  <ThemedText variant="button" color={theme.accentInk}>
                    {saving ? "Saving…" : saved ? "Saved" : "Save answer"}
                  </ThemedText>
                </Pressable>
              </>
            ) : audioUri ? (
              <AudioPlayer uri={audioUri} isProtected={isProtectedRecording} onDelete={handleDeleteAudio} />
            ) : (
              <AudioRecorder
                runId={activeRun.id}
                unit={recordingUnit}
                slot={recordingSlot}
                silenceSeconds={mode === "challenge" ? challengeDay![slot].silenceSeconds : undefined}
                durationSeconds={mode === "challenge" ? challengeDay![slot].durationSeconds : undefined}
                onSaved={handleVoiceSaved}
              />
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </ThemedScreen>
  );
}

function RuleReference({ rule }: { rule?: RuleMovement[] }) {
  const theme = useTheme();

  if (!rule || rule.length === 0) return null;

  return (
    <View style={styles.ruleReference}>
      {rule.map((m) => (
        <ThemedText key={m.name} variant="bodySmall" color={theme.muted}>
          {m.name} · {Math.round(m.durationSeconds / 60)} min
        </ThemedText>
      ))}
    </View>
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
    gap: space.sm,
  },
  content: {
    paddingHorizontal: space.xl,
    paddingTop: space.xl,
    paddingBottom: control.buttonHeight + space.xl,
    gap: space.lg,
  },
  gapMessage: {
    fontWeight: "600",
  },
  ruleReference: {
    gap: space.xs / 2,
  },
  session: {
    gap: space.sm,
  },
  addToListLink: {
    marginTop: space.xs,
    minHeight: 44,
    justifyContent: "center",
    alignSelf: "flex-start",
  },
  prayerCard: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.md,
    padding: space.lg,
    gap: space.md,
  },
  prayerCardRow: {
    flexDirection: "row",
    gap: space.sm,
  },
  prayerCardButton: {
    flex: 1,
    minHeight: 44,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.md,
    paddingVertical: space.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  noteInput: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.md,
    padding: space.md,
    fontSize: 14,
  },
  modeToggle: {
    flexDirection: "row",
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.md,
    overflow: "hidden",
  },
  modeButton: {
    flex: 1,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: space.sm,
  },
  input: {
    minHeight: control.inputMinHeight,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.md,
    padding: space.md,
    fontSize: 16,
    textAlignVertical: "top",
  },
  button: {
    height: control.buttonHeight,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonDisabled: {
    opacity: 0.4,
  },
});
