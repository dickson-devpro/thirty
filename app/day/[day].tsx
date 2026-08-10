import { useCallback, useEffect, useRef, useState } from "react";
import { Stack, useLocalSearchParams } from "expo-router";
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AudioPlayer } from "@/components/audio-player";
import { AudioRecorder, AudioRecorderHandle } from "@/components/audio-recorder";
import { KeyboardDoneAccessory, keyboardDoneAccessoryId } from "@/components/keyboard-done-accessory";
import { ThemedScreen } from "@/components/themed-screen";
import { ThemedText } from "@/components/themed-text";
import { getBlockForDay, getDay, SessionSlot, TOTAL_DAYS } from "@/content";
import { maybeAdvanceDay } from "@/lib/day-advance";
import { formatTime12h, isEveningUnlocked } from "@/lib/gating";
import { Answer, clearAudioAnswer, clearTextAnswer, editAnswerAudio, editAnswerText, getDayAnswers } from "@/lib/progress";
import { deleteRecordingFile, isRecordingProtected } from "@/lib/recordings";
import { addRedoAttempt, clearRedoAttemptAudio, clearRedoAttemptText, getRedoAttempts, RedoAttempt } from "@/lib/redo";
import { getRuns, Run } from "@/lib/runs";
import { getSettings, InputMode } from "@/lib/settings";
import { HIT_SLOP, radius, space, useTheme } from "@/theme/tokens";

type DayAnswers = Record<SessionSlot, Answer | undefined>;
type DayRedos = Record<SessionSlot, RedoAttempt[]>;
type EditTarget = { runId: string; slot: SessionSlot };

type AttemptKind = "canonical" | "redo";
interface AttemptView {
  kind: AttemptKind;
  id: string;
  date: string;
  text?: string;
  audioUri?: string;
}

function toAttempts(canonical: Answer | undefined, redos: RedoAttempt[]): AttemptView[] {
  const list: AttemptView[] = [];
  if (canonical) {
    list.push({ kind: "canonical", id: "canonical", date: canonical.savedAt, text: canonical.text, audioUri: canonical.audioUri });
  }
  for (const attempt of redos) {
    list.push({ kind: "redo", id: attempt.id, date: attempt.createdAt, text: attempt.text, audioUri: attempt.audioUri });
  }
  return list.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
}

function formatRelativeDate(iso: string): string {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 14) return `${days} days ago`;
  if (days < 60) return `${Math.round(days / 7)} weeks ago`;
  return `${Math.round(days / 30)} months ago`;
}

export default function DayDetailScreen() {
  const { day: dayParam } = useLocalSearchParams<{ day: string }>();
  const dayNumber = Number(dayParam);

  const [runs, setRuns] = useState<Run[]>([]);
  const [activeRun, setActiveRun] = useState<Run | null>(null);
  const [answersByRun, setAnswersByRun] = useState<Record<string, DayAnswers>>({});
  const [redosByRun, setRedosByRun] = useState<Record<string, DayRedos>>({});
  const [editing, setEditing] = useState<EditTarget | null>(null);
  const [redoing, setRedoing] = useState<EditTarget | null>(null);
  const [eveningLocked, setEveningLocked] = useState(false);
  const [eveningTime, setEveningTime] = useState("21:30");

  const load = useCallback(async () => {
    const [allRuns, active, settings] = await Promise.all([getRuns(), maybeAdvanceDay(), getSettings()]);
    setRuns(allRuns);
    setActiveRun(active);
    setEveningTime(settings.eveningTime);

    const revealAll = active.currentDay > TOTAL_DAYS;
    const runsToShow = revealAll ? allRuns : [active];

    const answerEntries: [string, DayAnswers][] = [];
    const redoEntries: [string, DayRedos][] = [];

    await Promise.all(
      runsToShow.map(async (run) => {
        const answers = await getDayAnswers(run.id, dayNumber);
        answerEntries.push([run.id, answers]);
        const [morning, evening] = await Promise.all([
          getRedoAttempts(run.id, dayNumber, "morning"),
          getRedoAttempts(run.id, dayNumber, "evening"),
        ]);
        redoEntries.push([run.id, { morning, evening }]);
      })
    );

    setAnswersByRun(Object.fromEntries(answerEntries));
    setRedosByRun(Object.fromEntries(redoEntries));

    // Only the active run's current day can ever be locked — a past day
    // was already lived through, and a future day isn't reachable here.
    const isActiveCurrentDay = !revealAll && dayNumber === active.currentDay;
    const morningAnswer = answerEntries.find(([id]) => id === active.id)?.[1].morning;
    setEveningLocked(
      isActiveCurrentDay && !(Boolean(morningAnswer) && isEveningUnlocked(morningAnswer?.savedAt, settings.eveningTime))
    );
  }, [dayNumber]);

  useEffect(() => {
    load();
  }, [load]);

  const day = getDay(dayNumber);
  const block = getBlockForDay(dayNumber);

  if (!day) {
    return (
      <ThemedScreen style={styles.center}>
        <SafeAreaView>
          <ThemedText variant="body">No content for day {dayNumber}.</ThemedText>
        </SafeAreaView>
      </ThemedScreen>
    );
  }

  const revealAll = Boolean(activeRun && activeRun.currentDay > TOTAL_DAYS);
  const runsToShow = revealAll ? runs : activeRun ? [activeRun] : [];
  const isRedoing = redoing !== null;
  const eyebrow = isRedoing ? `Day ${dayNumber} · again` : `Day ${dayNumber} · ${block?.title}`;

  return (
    <ThemedScreen>
      <Stack.Screen options={{ title: isRedoing ? `Day ${dayNumber} · again` : `Day ${dayNumber}` }} />
      <SafeAreaView style={styles.flex} edges={["bottom"]}>
        <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <ScrollView
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="interactive"
          >
            <ThemedText variant="meta">{eyebrow}</ThemedText>

            <ThemedText variant="title">{day.title}</ThemedText>

            {runsToShow.map((run, index) => (
              <RunAnswers
                key={run.id}
                runId={run.id}
                label={runsToShow.length > 1 ? `Run ${index + 1}` : undefined}
                day={day.day}
                answers={answersByRun[run.id]}
                redos={redosByRun[run.id]}
                editing={editing}
                redoing={redoing}
                eveningLocked={eveningLocked && run.id === activeRun?.id}
                eveningTime={eveningTime}
                onStartEdit={(slot) => setEditing({ runId: run.id, slot })}
                onCancelEdit={() => setEditing(null)}
                onStartRedo={(slot) => setRedoing({ runId: run.id, slot })}
                onCancelRedo={() => setRedoing(null)}
                onChanged={load}
              />
            ))}
          </ScrollView>
          <KeyboardDoneAccessory />
        </KeyboardAvoidingView>
      </SafeAreaView>
    </ThemedScreen>
  );
}

function RunAnswers({
  runId,
  label,
  day,
  answers,
  redos,
  editing,
  redoing,
  eveningLocked,
  eveningTime,
  onStartEdit,
  onCancelEdit,
  onStartRedo,
  onCancelRedo,
  onChanged,
}: {
  runId: string;
  label?: string;
  day: number;
  answers: DayAnswers | undefined;
  redos: DayRedos | undefined;
  editing: EditTarget | null;
  redoing: EditTarget | null;
  eveningLocked: boolean;
  eveningTime: string;
  onStartEdit: (slot: SessionSlot) => void;
  onCancelEdit: () => void;
  onStartRedo: (slot: SessionSlot) => void;
  onCancelRedo: () => void;
  onChanged: () => void;
}) {
  const theme = useTheme();
  const dayContent = getDay(day)!;

  return (
    <View style={styles.runBlock}>
      {label ? <ThemedText variant="meta">{label}</ThemedText> : null}

      {(["morning", "evening"] as const).map((slot) => {
        if (slot === "evening" && eveningLocked) {
          return (
            <View key={slot} style={styles.session}>
              <ThemedText variant="meta">EVENING</ThemedText>
              <ThemedText variant="bodySmall" color={theme.muted}>
                Evening opens at {formatTime12h(eveningTime)}.
              </ThemedText>
            </View>
          );
        }

        return (
          <View key={slot} style={styles.session}>
            <ThemedText variant="meta">{slot.toUpperCase()}</ThemedText>
            <ThemedText variant="questionSmall">{dayContent[slot].question}</ThemedText>
            <SlotAttempts
              runId={runId}
              day={day}
              slot={slot}
              canonical={answers?.[slot]}
              redoAttempts={redos?.[slot] ?? []}
              isEditingCanonical={editing?.runId === runId && editing?.slot === slot}
              isRedoing={redoing?.runId === runId && redoing?.slot === slot}
              onStartEdit={() => onStartEdit(slot)}
              onCancelEdit={onCancelEdit}
              onStartRedo={() => onStartRedo(slot)}
              onCancelRedo={onCancelRedo}
              onChanged={onChanged}
            />
          </View>
        );
      })}
    </View>
  );
}

function SlotAttempts({
  runId,
  day,
  slot,
  canonical,
  redoAttempts,
  isEditingCanonical,
  isRedoing,
  onStartEdit,
  onCancelEdit,
  onStartRedo,
  onCancelRedo,
  onChanged,
}: {
  runId: string;
  day: number;
  slot: SessionSlot;
  canonical: Answer | undefined;
  redoAttempts: RedoAttempt[];
  isEditingCanonical: boolean;
  isRedoing: boolean;
  onStartEdit: () => void;
  onCancelEdit: () => void;
  onStartRedo: () => void;
  onCancelRedo: () => void;
  onChanged: () => void;
}) {
  const theme = useTheme();
  const protectedRecording = isRecordingProtected(day);
  const attempts = toAttempts(canonical, redoAttempts);

  const handleDeleteText = (attempt: AttemptView) => {
    Alert.alert("Delete this answer?", undefined, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          if (attempt.kind === "canonical") await clearTextAnswer(runId, day, slot);
          else await clearRedoAttemptText(runId, day, slot, attempt.id);
          onChanged();
        },
      },
    ]);
  };

  const handleDeleteAudio = (attempt: AttemptView) => {
    Alert.alert("Delete this recording?", "This can't be undone.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          deleteRecordingFile(attempt.audioUri!);
          if (attempt.kind === "canonical") await clearAudioAnswer(runId, day, slot);
          else await clearRedoAttemptAudio(runId, day, slot, attempt.id);
          onChanged();
        },
      },
    ]);
  };

  return (
    <View style={styles.slotAttempts}>
      {attempts.length === 0 ? (
        <ThemedText variant="body" color={theme.muted}>
          Nothing recorded here.
        </ThemedText>
      ) : (
        attempts.map((attempt) => {
          if (attempt.kind === "canonical" && isEditingCanonical) {
            return (
              <CanonicalEditForm
                key={attempt.id}
                runId={runId}
                day={day}
                slot={slot}
                answer={canonical}
                onCancel={onCancelEdit}
                onChanged={onChanged}
              />
            );
          }

          const isProtectedHere = attempt.kind === "canonical" && protectedRecording;

          return (
            <View key={attempt.id} style={[styles.attemptCard, { borderColor: theme.line }]}>
              <ThemedText variant="meta">
                {attempt.kind === "canonical" ? "Original" : "Redo"} · {formatRelativeDate(attempt.date)}
              </ThemedText>
              {attempt.text ? <ThemedText variant="body">{attempt.text}</ThemedText> : null}
              {attempt.audioUri ? (
                <AudioPlayer
                  uri={attempt.audioUri}
                  isProtected={isProtectedHere}
                  onDelete={isProtectedHere ? undefined : () => handleDeleteAudio(attempt)}
                />
              ) : null}
              {!attempt.text && !attempt.audioUri ? (
                <ThemedText variant="body" color={theme.muted}>
                  Marked done — nothing written.
                </ThemedText>
              ) : null}

              <View style={styles.attemptActions}>
                {attempt.text ? (
                  <Pressable onPress={() => handleDeleteText(attempt)} hitSlop={HIT_SLOP} style={styles.editLink}>
                    <ThemedText variant="bodySmall" color={theme.muted}>
                      Delete answer
                    </ThemedText>
                  </Pressable>
                ) : null}
                {attempt.kind === "canonical" ? (
                  <Pressable onPress={onStartEdit} hitSlop={HIT_SLOP} style={styles.editLink}>
                    <ThemedText variant="button" color={theme.accent}>
                      Edit
                    </ThemedText>
                  </Pressable>
                ) : null}
              </View>
            </View>
          );
        })
      )}

      {isRedoing ? (
        <RedoForm
          runId={runId}
          day={day}
          slot={slot}
          onCancel={onCancelRedo}
          onSaved={() => {
            onCancelRedo();
            onChanged();
          }}
        />
      ) : (
        <Pressable onPress={onStartRedo} hitSlop={HIT_SLOP} style={styles.editLink}>
          <ThemedText variant="button" color={theme.accent}>
            Answer this again
          </ThemedText>
        </Pressable>
      )}
    </View>
  );
}

function CanonicalEditForm({
  runId,
  day,
  slot,
  answer,
  onCancel,
  onChanged,
}: {
  runId: string;
  day: number;
  slot: SessionSlot;
  answer: Answer | undefined;
  onCancel: () => void;
  onChanged: () => void;
}) {
  const theme = useTheme();
  const isProtected = isRecordingProtected(day);
  const [inputMode, setInputMode] = useState<InputMode>(answer?.audioUri && !answer?.text ? "voice" : "text");
  const [text, setText] = useState(answer?.text ?? "");
  const [audioUri, setAudioUri] = useState(answer?.audioUri);
  const [reRecording, setReRecording] = useState(false);
  const recorderRef = useRef<AudioRecorderHandle>(null);

  // Text and audio are independent: switching the toggle only changes
  // which one is visible, never what's held. Audio commits the moment
  // it's recorded or deleted, same as a new session; Save/Cancel here
  // only concerns the text side and closes the form.
  const handleSave = async () => {
    await editAnswerText(runId, day, slot, text.trim());
    onCancel();
    onChanged();
  };

  // The recorder writes to this same day/slot's file, so a re-record
  // already overwrites the old one on disk — nothing extra to delete.
  const handleNewRecording = async (uri: string) => {
    await editAnswerAudio(runId, day, slot, uri);
    setAudioUri(uri);
    setReRecording(false);
    onChanged();
  };

  const handleDeleteAudio = async () => {
    if (!audioUri) return;
    deleteRecordingFile(audioUri);
    await clearAudioAnswer(runId, day, slot);
    setAudioUri(undefined);
    onChanged();
  };

  return (
    <View style={styles.editArea}>
      <ModeToggle inputMode={inputMode} onChange={setInputMode} />

      {inputMode === "text" ? (
        <TextInput
          style={[styles.input, { borderColor: theme.line, color: theme.ink }]}
          multiline
          value={text}
          onChangeText={setText}
          placeholder="Write it here."
          placeholderTextColor={theme.muted}
          inputAccessoryViewID={keyboardDoneAccessoryId}
        />
      ) : audioUri && !reRecording ? (
        <View style={styles.audioEditArea}>
          <AudioPlayer uri={audioUri} isProtected={isProtected} onDelete={isProtected ? undefined : handleDeleteAudio} />
          {!isProtected ? (
            <Pressable onPress={() => setReRecording(true)} hitSlop={HIT_SLOP} style={styles.editLink}>
              <ThemedText variant="button" color={theme.accent}>
                Record a new one
              </ThemedText>
            </Pressable>
          ) : null}
        </View>
      ) : (
        <View style={styles.audioEditArea}>
          <AudioRecorder ref={recorderRef} runId={runId} unit={day} slot={slot} onSaved={handleNewRecording} />
          {reRecording ? (
            <Pressable onPress={() => setReRecording(false)} hitSlop={HIT_SLOP} style={styles.editLink}>
              <ThemedText variant="button" color={theme.muted}>
                Keep the original
              </ThemedText>
            </Pressable>
          ) : null}
        </View>
      )}

      <View style={styles.editActions}>
        <Pressable onPress={onCancel} hitSlop={HIT_SLOP} style={styles.editLink}>
          <ThemedText variant="button" color={theme.muted}>
            Cancel
          </ThemedText>
        </Pressable>
        <Pressable onPress={handleSave} hitSlop={HIT_SLOP} style={styles.editLink}>
          <ThemedText variant="button" color={theme.accent}>
            Save
          </ThemedText>
        </Pressable>
      </View>
    </View>
  );
}

function RedoForm({
  runId,
  day,
  slot,
  onCancel,
  onSaved,
}: {
  runId: string;
  day: number;
  slot: SessionSlot;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const theme = useTheme();
  const isProtected = isRecordingProtected(day);
  const [inputMode, setInputMode] = useState<InputMode>("text");
  const [text, setText] = useState("");
  const recorderRef = useRef<AudioRecorderHandle>(null);

  const showTextInput = inputMode === "text" || isProtected;

  const handleSave = async () => {
    await addRedoAttempt(runId, day, slot, { text: text.trim() || undefined });
    onSaved();
  };

  const handleVoiceSaved = async (uri: string) => {
    await addRedoAttempt(runId, day, slot, { audioUri: uri });
    onSaved();
  };

  return (
    <View style={[styles.editArea, styles.redoForm, { borderColor: theme.line }]}>
      <ThemedText variant="meta">Answer this again</ThemedText>

      {!isProtected ? <ModeToggle inputMode={inputMode} onChange={setInputMode} /> : null}

      {showTextInput ? (
        <TextInput
          style={[styles.input, { borderColor: theme.line, color: theme.ink }]}
          multiline
          value={text}
          onChangeText={setText}
          placeholder="Write it here."
          placeholderTextColor={theme.muted}
          inputAccessoryViewID={keyboardDoneAccessoryId}
        />
      ) : (
        <AudioRecorder ref={recorderRef} runId={runId} unit={day} slot={`${slot}-redo`} onSaved={handleVoiceSaved} />
      )}

      <View style={styles.editActions}>
        <Pressable onPress={onCancel} hitSlop={HIT_SLOP} style={styles.editLink}>
          <ThemedText variant="button" color={theme.muted}>
            Cancel
          </ThemedText>
        </Pressable>
        {showTextInput ? (
          <Pressable onPress={handleSave} hitSlop={HIT_SLOP} style={styles.editLink}>
            <ThemedText variant="button" color={theme.accent}>
              Save
            </ThemedText>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

function ModeToggle({ inputMode, onChange }: { inputMode: InputMode; onChange: (mode: InputMode) => void }) {
  const theme = useTheme();
  return (
    <View style={[styles.modeToggle, { backgroundColor: theme.surface, borderColor: theme.line }]}>
      <Pressable
        style={[styles.modeButton, inputMode === "text" ? { backgroundColor: theme.line } : null]}
        onPress={() => onChange("text")}
      >
        <ThemedText variant="button" color={inputMode === "text" ? theme.ink : theme.muted}>
          Text
        </ThemedText>
      </Pressable>
      <Pressable
        style={[styles.modeButton, inputMode === "voice" ? { backgroundColor: theme.line } : null]}
        onPress={() => onChange("voice")}
      >
        <ThemedText variant="button" color={inputMode === "voice" ? theme.ink : theme.muted}>
          Voice
        </ThemedText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  center: {
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    padding: space.xl,
    gap: space.xl,
    paddingBottom: space.xxxl,
  },
  runBlock: {
    gap: space.xl,
  },
  session: {
    gap: space.sm,
  },
  slotAttempts: {
    gap: space.md,
  },
  attemptCard: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.md,
    padding: space.md,
    gap: space.sm,
  },
  attemptActions: {
    flexDirection: "row",
    gap: space.lg,
  },
  editLink: {
    minHeight: 44,
    justifyContent: "center",
    alignSelf: "flex-start",
  },
  editArea: {
    gap: space.sm,
  },
  audioEditArea: {
    gap: space.sm,
  },
  redoForm: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.md,
    padding: space.md,
  },
  editActions: {
    flexDirection: "row",
    gap: space.lg,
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
    minHeight: 100,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.md,
    padding: space.md,
    fontSize: 16,
    textAlignVertical: "top",
  },
});
