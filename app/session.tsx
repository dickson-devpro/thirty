import { useCallback, useEffect, useRef, useState } from "react";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import * as Haptics from "expo-haptics";
import Feather from "@expo/vector-icons/Feather";
import {
  ActivityIndicator,
  Alert,
  GestureResponderEvent,
  InputAccessoryView,
  Keyboard,
  KeyboardAvoidingView,
  PanResponder,
  PanResponderGestureState,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AudioPlayer } from "@/components/audio-player";
import { AudioRecorder, AudioRecorderHandle, AudioRecorderStatus } from "@/components/audio-recorder";
import { EveningWalkthrough } from "@/components/evening-walkthrough";
import { ThemedScreen } from "@/components/themed-screen";
import { ThemedText } from "@/components/themed-text";
import { ContentDay, getDay, SessionSlot, TOTAL_DAYS } from "@/content";
import { BankQuestion } from "@/content/evergreen";
import { maybeAdvanceDay } from "@/lib/day-advance";
import { clearDraft, getDraft, saveDraft } from "@/lib/drafts";
import { getTodaysQuestion } from "@/lib/evergreen";
import { isEveningUnlocked } from "@/lib/gating";
import { addParkedItem, getParkedItems, ParkedItem } from "@/lib/parked-items";
import {
  clearAudioAnswer,
  getAnswer,
  markSessionDone,
  recalculateStreak,
  saveTextAnswer,
  saveVoiceAnswer,
  todayDateStr,
} from "@/lib/progress";
import { isRecordingProtected } from "@/lib/recordings";
import { Run, setFirstRequestPrompted } from "@/lib/runs";
import { getSettings, InputMode, saveSettings } from "@/lib/settings";
import { control, HIT_SLOP, radius, space, useTheme } from "@/theme/tokens";

const NUDGE_WINDOW_SECONDS = 45;
const ANSWER_ACCESSORY_ID = "session-answer-accessory";

type Step = "pray" | "done";
type Mode = "challenge" | "evergreen";

const DONE_DISMISS_MS = 3000;
const EDGE_WIDTH = 24;
const SWIPE_THRESHOLD = 60;

/** Edge-swipe-to-go-back, matching the iOS interactive pop gesture — only armed near the left edge. */
function useEdgeSwipeBack(enabled: boolean, onBack: () => void) {
  const enabledRef = useRef(enabled);
  const onBackRef = useRef(onBack);
  enabledRef.current = enabled;
  onBackRef.current = onBack;

  const responder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: (evt: GestureResponderEvent) =>
        enabledRef.current && evt.nativeEvent.pageX < EDGE_WIDTH,
      onMoveShouldSetPanResponder: (evt: GestureResponderEvent, gesture: PanResponderGestureState) =>
        enabledRef.current &&
        evt.nativeEvent.pageX < EDGE_WIDTH &&
        Math.abs(gesture.dx) > Math.abs(gesture.dy),
      onPanResponderRelease: (_evt, gesture: PanResponderGestureState) => {
        if (gesture.dx > SWIPE_THRESHOLD) onBackRef.current();
      },
    })
  ).current;

  return responder.panHandlers;
}

export default function SessionScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { slot } = useLocalSearchParams<{ slot: string }>();
  const requestedSlot: SessionSlot = slot === "evening" ? "evening" : "morning";

  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<Mode>("challenge");
  const [activeRun, setActiveRun] = useState<Run | null>(null);
  const [challengeDay, setChallengeDay] = useState<ContentDay | null>(null);
  const [evergreenQuestion, setEvergreenQuestion] = useState<BankQuestion | null>(null);
  const [step, setStep] = useState<Step>("pray");
  const [inputMode, setInputMode] = useState<InputMode>("text");
  const [answerText, setAnswerText] = useState("");
  const [audioUri, setAudioUri] = useState<string | undefined>();
  const [recorderStatus, setRecorderStatus] = useState<AudioRecorderStatus>("idle");
  const [streakDays, setStreakDays] = useState(0);
  const [distractedOpen, setDistractedOpen] = useState(false);
  const [distractedText, setDistractedText] = useState("");
  const [parkedItems, setParkedItems] = useState<ParkedItem[]>([]);

  const busyRef = useRef(false);
  const recorderRef = useRef<AudioRecorderHandle>(null);
  const mountedAtRef = useRef(Date.now());
  const nudgeShownRef = useRef(false);

  const unitFor = useCallback(
    (run: Run) => (mode === "evergreen" ? `evergreen:${todayDateStr()}` : run.currentDay),
    [mode]
  );

  const load = useCallback(async () => {
    const run = await maybeAdvanceDay();

    if (run.currentDay > TOTAL_DAYS && !run.acknowledgedAt) {
      router.back();
      return;
    }

    setActiveRun(run);
    const settings = await getSettings();
    setInputMode(settings.inputMode);

    if (run.currentDay <= TOTAL_DAYS) {
      const day = getDay(run.currentDay);
      if (!day) {
        router.back();
        return;
      }
      if (requestedSlot === "evening") {
        const morningAnswer = await getAnswer(run.id, run.currentDay, "morning");
        if (!morningAnswer || !isEveningUnlocked(morningAnswer.savedAt, settings.eveningTime)) {
          router.back();
          return;
        }
      }
      setMode("challenge");
      setChallengeDay(day);
      const existing = await getAnswer(run.id, run.currentDay, requestedSlot);
      const draft = existing ? undefined : await getDraft(run.id, run.currentDay, requestedSlot);
      setAnswerText(existing?.text ?? draft ?? "");
      setAudioUri(existing?.audioUri);
      setParkedItems(await getParkedItems(run.id, run.currentDay, requestedSlot));
    } else if (requestedSlot === "morning") {
      setMode("evergreen");
      const today = todayDateStr();
      setEvergreenQuestion(await getTodaysQuestion("morning"));
      const existing = await getAnswer(run.id, `evergreen:${today}`, "morning");
      const draft = existing ? undefined : await getDraft(run.id, `evergreen:${today}`, "morning");
      setAnswerText(existing?.text ?? draft ?? "");
      setAudioUri(existing?.audioUri);
      setParkedItems(await getParkedItems(run.id, `evergreen:${today}`, "morning"));
    } else {
      const today = todayDateStr();
      const morningAnswer = await getAnswer(run.id, `evergreen:${today}`, "morning");
      if (!morningAnswer || !isEveningUnlocked(morningAnswer.savedAt, settings.eveningTime)) {
        router.back();
        return;
      }
      setMode("evergreen");
    }

    setLoading(false);
  }, [requestedSlot, router]);

  useEffect(() => {
    load();
  }, [load]);

  const draftTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!activeRun || step !== "pray" || inputMode !== "text") return;
    if (draftTimerRef.current) clearTimeout(draftTimerRef.current);
    draftTimerRef.current = setTimeout(() => {
      saveDraft(activeRun.id, unitFor(activeRun), requestedSlot, answerText.trim());
    }, 500);
    return () => {
      if (draftTimerRef.current) clearTimeout(draftTimerRef.current);
    };
  }, [answerText, activeRun, step, inputMode, requestedSlot, unitFor]);

  useFocusEffect(
    useCallback(() => {
      if (step !== "done") return;

      const showFirstRequestPrompt =
        mode === "challenge" &&
        requestedSlot === "evening" &&
        activeRun?.currentDay === 1 &&
        !activeRun?.firstRequestPrompted;

      const timer = setTimeout(async () => {
        if (showFirstRequestPrompt && activeRun) {
          await setFirstRequestPrompted(activeRun.id);
          router.replace("/first-request");
        } else {
          router.back();
        }
      }, DONE_DISMISS_MS);
      return () => clearTimeout(timer);
    }, [step, router, mode, requestedSlot, activeRun])
  );

  const refreshParkedItems = useCallback(async () => {
    if (!activeRun) return;
    setParkedItems(await getParkedItems(activeRun.id, unitFor(activeRun), requestedSlot));
  }, [activeRun, unitFor, requestedSlot]);

  const handleModeChange = async (nextInputMode: InputMode) => {
    setInputMode(nextInputMode);
    const settings = await getSettings();
    await saveSettings({ ...settings, inputMode: nextInputMode });
  };

  const handleAddDistracted = async () => {
    if (!activeRun || !distractedText.trim()) return;
    await addParkedItem(activeRun.id, unitFor(activeRun), requestedSlot, distractedText.trim());
    setDistractedText("");
    await refreshParkedItems();
  };

  const handleVoiceSaved = async (uri: string) => {
    if (!activeRun) return;
    await saveVoiceAnswer(activeRun.id, unitFor(activeRun), requestedSlot, uri);
    setAudioUri(uri);
  };

  const handleDeleteAudio = async () => {
    if (!activeRun) return;
    await clearAudioAnswer(activeRun.id, unitFor(activeRun), requestedSlot);
    setAudioUri(undefined);
  };

  const finishSession = async (hasContent: boolean) => {
    if (!activeRun || busyRef.current) return;
    busyRef.current = true;
    try {
      if (inputMode === "text" && hasContent) {
        await saveTextAnswer(activeRun.id, unitFor(activeRun), requestedSlot, answerText.trim());
      } else if (!hasContent) {
        await markSessionDone(activeRun.id, unitFor(activeRun), requestedSlot);
      }
      await clearDraft(activeRun.id, unitFor(activeRun), requestedSlot);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      const progress = await recalculateStreak();
      setStreakDays(progress.streakDays);
      setStep("done");
    } finally {
      busyRef.current = false;
    }
  };

  const handlePrayed = async () => {
    if (!activeRun || busyRef.current) return;

    let currentAudioUri = audioUri;
    if (inputMode === "voice" && recorderStatus === "recording") {
      const uri = await recorderRef.current?.stop();
      if (uri) currentAudioUri = uri;
    }

    const hasContent = inputMode === "text" ? Boolean(answerText.trim()) : Boolean(currentAudioUri);
    const elapsedSeconds = (Date.now() - mountedAtRef.current) / 1000;

    if (!hasContent && elapsedSeconds < NUDGE_WINDOW_SECONDS && !nudgeShownRef.current) {
      nudgeShownRef.current = true;
      Alert.alert("Did you get a chance to pray?", "No answer needed. Only you know.", [
        { text: "Not yet — give me a minute", style: "cancel" },
        { text: "Yes, I prayed", onPress: () => finishSession(false) },
      ]);
      return;
    }

    await finishSession(hasContent);
  };

  const handleBack = useCallback(() => {
    router.back();
  }, [router]);

  const swipeHandlers = useEdgeSwipeBack(step === "pray", handleBack);

  if (loading || !activeRun) {
    return (
      <ThemedScreen style={styles.center}>
        <ActivityIndicator color={theme.accent} />
      </ThemedScreen>
    );
  }

  if (mode === "evergreen" && requestedSlot === "evening") {
    return (
      <ThemedScreen>
        <SafeAreaView style={styles.flex} edges={["top", "bottom"]}>
          <EveningWalkthrough runId={activeRun.id} date={todayDateStr()} onDone={() => router.back()} />
        </SafeAreaView>
      </ThemedScreen>
    );
  }

  const prompt = mode === "challenge" ? challengeDay![requestedSlot] : evergreenQuestion;
  const isProtectedRecording = mode === "challenge" && isRecordingProtected(activeRun.currentDay);
  const showExampleHatch = mode === "challenge" && Boolean(challengeDay!.exampleAnswer);

  if (step === "pray") {
    return (
      <ThemedScreen>
        <SafeAreaView style={styles.flex} edges={["top", "bottom"]} {...swipeHandlers}>
          <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
            <View style={styles.prayHeader}>
              <BackChevron onPress={handleBack} />
            </View>

            <ScrollView
              style={styles.flex}
              contentContainerStyle={styles.prayScrollContent}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="interactive"
              showsVerticalScrollIndicator={false}
            >
              <ThemedText variant="question">{prompt?.question}</ThemedText>
              {prompt?.helper ? (
                <ThemedText variant="bodySmall" color={theme.muted}>
                  {prompt.helper}
                </ThemedText>
              ) : null}

              <View style={[styles.modeToggle, { backgroundColor: theme.surface, borderColor: theme.line }]}>
                <Pressable
                  style={[styles.modeButton, inputMode === "text" ? { backgroundColor: theme.line } : null]}
                  onPress={() => handleModeChange("text")}
                >
                  <ThemedText variant="button" color={inputMode === "text" ? theme.ink : theme.muted}>
                    Text
                  </ThemedText>
                </Pressable>
                <Pressable
                  style={[styles.modeButton, inputMode === "voice" ? { backgroundColor: theme.line } : null]}
                  onPress={() => handleModeChange("voice")}
                >
                  <ThemedText variant="button" color={inputMode === "voice" ? theme.ink : theme.muted}>
                    Voice
                  </ThemedText>
                </Pressable>
              </View>

              {inputMode === "text" ? (
                <TextInput
                  style={[styles.input, { borderColor: theme.line, color: theme.ink }]}
                  multiline
                  placeholder="Write it here."
                  placeholderTextColor={theme.muted}
                  value={answerText}
                  onChangeText={setAnswerText}
                  inputAccessoryViewID={Platform.OS === "ios" ? ANSWER_ACCESSORY_ID : undefined}
                />
              ) : audioUri ? (
                <AudioPlayer uri={audioUri} isProtected={isProtectedRecording} onDelete={handleDeleteAudio} />
              ) : (
                <AudioRecorder
                  ref={recorderRef}
                  runId={activeRun.id}
                  unit={unitFor(activeRun)}
                  slot={requestedSlot}
                  silenceSeconds={mode === "challenge" ? challengeDay![requestedSlot].silenceSeconds : undefined}
                  durationSeconds={mode === "challenge" ? challengeDay![requestedSlot].durationSeconds : undefined}
                  onSaved={handleVoiceSaved}
                  onStatusChange={setRecorderStatus}
                />
              )}

              <View style={styles.secondaryControls}>
                {showExampleHatch ? <ExampleAnswerHatch text={challengeDay!.exampleAnswer!} /> : null}

                <Pressable onPress={() => setDistractedOpen((o) => !o)} hitSlop={HIT_SLOP} style={styles.linkButton}>
                  <ThemedText variant="bodySmall" color={theme.muted}>
                    Distracted?
                  </ThemedText>
                </Pressable>

                {distractedOpen ? (
                  <View style={styles.parkRow}>
                    <TextInput
                      style={[styles.parkInput, { borderColor: theme.line, color: theme.ink }]}
                      placeholder="One thing to come back to"
                      placeholderTextColor={theme.muted}
                      value={distractedText}
                      onChangeText={setDistractedText}
                      onSubmitEditing={handleAddDistracted}
                      returnKeyType="done"
                    />
                    <Pressable onPress={handleAddDistracted} style={styles.parkAddButton} hitSlop={HIT_SLOP}>
                      <ThemedText variant="button" color={theme.accent}>
                        Add
                      </ThemedText>
                    </Pressable>
                  </View>
                ) : null}
              </View>
            </ScrollView>

            <View style={styles.prayFooter}>
              <Pressable style={[styles.button, { backgroundColor: theme.accent }]} onPress={handlePrayed}>
                <ThemedText variant="button" color={theme.accentInk}>
                  I prayed
                </ThemedText>
              </Pressable>
            </View>

            {Platform.OS === "ios" ? (
              <InputAccessoryView nativeID={ANSWER_ACCESSORY_ID}>
                <View style={[styles.accessoryBar, { backgroundColor: theme.surface, borderTopColor: theme.line }]}>
                  <Pressable onPress={() => Keyboard.dismiss()} hitSlop={HIT_SLOP} style={styles.accessoryButton}>
                    <ThemedText variant="button" color={theme.accent}>
                      Done
                    </ThemedText>
                  </Pressable>
                </View>
              </InputAccessoryView>
            ) : null}
          </KeyboardAvoidingView>
        </SafeAreaView>
      </ThemedScreen>
    );
  }

  return (
    <ThemedScreen>
      <SafeAreaView style={styles.flex} edges={["top", "bottom"]}>
        <Pressable style={styles.doneContainer} onPress={() => router.back()}>
          {mode === "challenge" && challengeDay!.carry ? (
            <ThemedText variant="body">{challengeDay!.carry}</ThemedText>
          ) : null}

          {parkedItems.length > 0 ? (
            <View style={[styles.parkedCard, { borderColor: theme.line }]}>
              <ThemedText variant="meta">Distracted by</ThemedText>
              {parkedItems.map((item) => (
                <View key={item.id} style={styles.parkedItemRow}>
                  <ThemedText variant="body" style={styles.parkedItemText}>
                    {item.text}
                  </ThemedText>
                  <Pressable
                    onPress={() => router.push({ pathname: "/prayer-add", params: { prefill: item.text } })}
                    hitSlop={HIT_SLOP}
                  >
                    <ThemedText variant="bodySmall" color={theme.accent}>
                      Add to prayer list
                    </ThemedText>
                  </Pressable>
                </View>
              ))}
            </View>
          ) : null}

          <ThemedText variant="bodySmall" color={theme.muted}>
            {streakDays === 1 ? "1 day streak" : `${streakDays} day streak`}
          </ThemedText>
        </Pressable>
      </SafeAreaView>
    </ThemedScreen>
  );
}

function BackChevron({ onPress }: { onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable onPress={onPress} hitSlop={HIT_SLOP} style={styles.backButton}>
      <Feather name="chevron-left" size={26} color={theme.ink} />
    </Pressable>
  );
}

function ExampleAnswerHatch({ text }: { text: string }) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);

  return (
    <View>
      <Pressable onPress={() => setOpen((o) => !o)} hitSlop={HIT_SLOP} style={styles.hatchToggle}>
        <ThemedText variant="bodySmall" color={theme.muted}>
          {open ? "Hide sample answer" : "Show a sample answer"}
        </ThemedText>
      </Pressable>
      {open ? (
        <View style={[styles.hatchBody, { borderColor: theme.line }]}>
          <ThemedText variant="bodySmall" color={theme.muted} style={styles.hatchCaption}>
            One way someone else answered — not a script.
          </ThemedText>
          <ThemedText variant="body">{text}</ThemedText>
        </View>
      ) : null}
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
  },
  backButton: {
    minHeight: 44,
    minWidth: 44,
    justifyContent: "center",
    alignItems: "flex-start",
    marginLeft: -space.sm,
  },
  prayHeader: {
    paddingHorizontal: space.xl,
    paddingTop: space.xs,
  },
  prayScrollContent: {
    padding: space.xl,
    paddingTop: space.sm,
    gap: space.md,
  },
  prayFooter: {
    paddingHorizontal: space.xl,
    paddingTop: space.sm,
    paddingBottom: space.md,
  },
  accessoryBar: {
    flexDirection: "row",
    justifyContent: "flex-end",
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  accessoryButton: {
    minHeight: 44,
    justifyContent: "center",
  },
  secondaryControls: {
    gap: space.sm,
  },
  linkButton: {
    minHeight: 44,
    justifyContent: "center",
    alignSelf: "flex-start",
  },
  hatchToggle: {
    minHeight: 44,
    justifyContent: "center",
    alignSelf: "flex-start",
  },
  hatchBody: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.md,
    padding: space.lg,
    gap: space.sm,
  },
  hatchCaption: {
    fontStyle: "italic",
  },
  modeToggle: {
    flexDirection: "row",
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.md,
    overflow: "hidden",
    padding: space.xs / 2,
    alignSelf: "flex-start",
  },
  modeButton: {
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: space.sm,
    paddingHorizontal: space.lg,
    borderRadius: radius.sm,
  },
  input: {
    minHeight: control.inputMinHeight,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.md,
    padding: space.md,
    fontSize: 16,
    textAlignVertical: "top",
  },
  parkRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
  },
  parkInput: {
    flex: 1,
    minHeight: 44,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    fontSize: 16,
  },
  parkAddButton: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: space.sm,
  },
  button: {
    minHeight: control.buttonHeight,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  doneContainer: {
    flex: 1,
    padding: space.xl,
    gap: space.lg,
  },
  parkedCard: {
    width: "100%",
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.md,
    padding: space.lg,
    gap: space.sm,
  },
  parkedItemRow: {
    gap: space.xs,
  },
  parkedItemText: {
    marginBottom: space.xs / 2,
  },
});
