import { useCallback, useEffect, useState } from "react";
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
import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { Colors } from "@/constants/theme";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { getBlockForDay, getDay, SessionSlot, TOTAL_DAYS } from "@/content";
import {
  clearAudioAnswer,
  daysSinceLastActive,
  getAnswer,
  recalculateStreak,
  saveTextAnswer,
  saveVoiceAnswer,
} from "@/lib/progress";
import { isRecordingProtected } from "@/lib/recordings";
import { getSettings, InputMode, saveSettings } from "@/lib/settings";

export default function TodayScreen() {
  const colorScheme = useColorScheme() ?? "light";
  const palette = Colors[colorScheme];

  const [loading, setLoading] = useState(true);
  const [currentDay, setCurrentDay] = useState<number | null>(null);
  const [slot, setSlot] = useState<SessionSlot>("morning");
  const [inputMode, setInputMode] = useState<InputMode>("text");
  const [answerText, setAnswerText] = useState("");
  const [audioUri, setAudioUri] = useState<string | undefined>();
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [streakDays, setStreakDays] = useState(0);
  const [showGapMessage, setShowGapMessage] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const progress = await recalculateStreak();
    const settings = await getSettings();

    const morningAnswer = await getAnswer(progress.currentDay, "morning");
    const nextSlot: SessionSlot = morningAnswer ? "evening" : "morning";
    const existing = await getAnswer(progress.currentDay, nextSlot);
    const gap = daysSinceLastActive(progress);

    setCurrentDay(progress.currentDay);
    setSlot(nextSlot);
    setInputMode(settings.inputMode);
    setAnswerText(existing?.text ?? "");
    setAudioUri(existing?.audioUri);
    setSaved(Boolean(existing?.text));
    setStreakDays(progress.streakDays);
    setShowGapMessage(gap !== null && gap >= 2);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleModeChange = async (mode: InputMode) => {
    setInputMode(mode);
    const settings = await getSettings();
    await saveSettings({ ...settings, inputMode: mode });
  };

  const handleSaveText = async () => {
    if (!currentDay || !answerText.trim()) return;
    setSaving(true);
    await saveTextAnswer(currentDay, slot, answerText.trim());
    setSaving(false);
    await load();
  };

  const handleVoiceSaved = async (uri: string) => {
    if (!currentDay) return;
    await saveVoiceAnswer(currentDay, slot, uri);
    await load();
  };

  const handleDeleteAudio = async () => {
    if (!currentDay) return;
    await clearAudioAnswer(currentDay, slot);
    await load();
  };

  if (loading || currentDay === null) {
    return (
      <ThemedView style={styles.flex}>
        <SafeAreaView style={styles.center}>
          <ActivityIndicator />
        </SafeAreaView>
      </ThemedView>
    );
  }

  if (currentDay > TOTAL_DAYS) {
    return (
      <ThemedView style={styles.flex}>
        <SafeAreaView style={styles.center}>
          <ThemedText type="subtitle">That&rsquo;s all 30 days.</ThemedText>
          <ThemedText>Evergreen mode isn&rsquo;t built yet.</ThemedText>
        </SafeAreaView>
      </ThemedView>
    );
  }

  const day = getDay(currentDay);
  const block = getBlockForDay(currentDay);

  if (!day) {
    return (
      <ThemedView style={styles.flex}>
        <SafeAreaView style={styles.center}>
          <ThemedText>No content for day {currentDay}.</ThemedText>
        </SafeAreaView>
      </ThemedView>
    );
  }

  const prompt = day[slot];

  return (
    <ThemedView style={styles.flex}>
      <SafeAreaView style={styles.flex} edges={["top"]}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <ScrollView
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
          >
            <ThemedText style={[styles.meta, { color: palette.icon }]}>
              Day {day.day} of {TOTAL_DAYS} · {block?.title}
            </ThemedText>

            <ThemedText style={[styles.streak, { color: palette.icon }]}>
              {streakDays === 1 ? "1 day streak" : `${streakDays} day streak`}
            </ThemedText>

            {showGapMessage ? (
              <ThemedText style={styles.gapMessage}>
                You&rsquo;re not behind. Day {day.day} is waiting.
              </ThemedText>
            ) : null}

            <ThemedText type="title" style={styles.title}>
              {day.title}
            </ThemedText>

            <ThemedText style={styles.idea}>{day.idea}</ThemedText>

            <View style={styles.session}>
              <ThemedText style={[styles.slotLabel, { color: palette.icon }]}>
                {slot.toUpperCase()}
              </ThemedText>
              <ThemedText type="subtitle" style={styles.question}>
                {prompt.question}
              </ThemedText>
              {prompt.helper ? (
                <ThemedText style={[styles.helper, { color: palette.icon }]}>
                  {prompt.helper}
                </ThemedText>
              ) : null}
            </View>

            <View style={[styles.modeToggle, { borderColor: palette.icon }]}>
              <Pressable
                style={[
                  styles.modeButton,
                  inputMode === "text" ? { backgroundColor: palette.tint } : null,
                ]}
                onPress={() => handleModeChange("text")}
              >
                <ThemedText
                  style={inputMode === "text" ? styles.modeTextActive : styles.modeText}
                >
                  Text
                </ThemedText>
              </Pressable>
              <Pressable
                style={[
                  styles.modeButton,
                  inputMode === "voice" ? { backgroundColor: palette.tint } : null,
                ]}
                onPress={() => handleModeChange("voice")}
              >
                <ThemedText
                  style={inputMode === "voice" ? styles.modeTextActive : styles.modeText}
                >
                  Voice
                </ThemedText>
              </Pressable>
            </View>

            {inputMode === "text" ? (
              <>
                <TextInput
                  style={[
                    styles.input,
                    { borderColor: palette.icon, color: palette.text },
                  ]}
                  multiline
                  placeholder="Write it here."
                  placeholderTextColor={palette.icon}
                  value={answerText}
                  onChangeText={(text) => {
                    setAnswerText(text);
                    setSaved(false);
                  }}
                />

                <Pressable
                  style={[
                    styles.button,
                    { backgroundColor: palette.tint },
                    !answerText.trim() && styles.buttonDisabled,
                  ]}
                  onPress={handleSaveText}
                  disabled={!answerText.trim() || saving}
                >
                  <ThemedText style={styles.buttonText}>
                    {saving ? "Saving…" : saved ? "Saved" : "Save"}
                  </ThemedText>
                </Pressable>
              </>
            ) : audioUri ? (
              <AudioPlayer
                uri={audioUri}
                isProtected={isRecordingProtected(currentDay)}
                onDelete={handleDeleteAudio}
              />
            ) : (
              <AudioRecorder
                day={currentDay}
                slot={slot}
                silenceSeconds={prompt.silenceSeconds}
                durationSeconds={prompt.durationSeconds}
                onSaved={handleVoiceSaved}
              />
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </ThemedView>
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
    gap: 8,
  },
  content: {
    padding: 20,
    gap: 16,
  },
  meta: {
    fontSize: 13,
  },
  streak: {
    fontSize: 13,
  },
  gapMessage: {
    fontSize: 15,
    fontWeight: "600",
  },
  title: {
    fontSize: 28,
  },
  idea: {
    fontSize: 16,
  },
  session: {
    gap: 6,
  },
  slotLabel: {
    fontSize: 12,
    fontWeight: "600",
    letterSpacing: 1,
  },
  question: {
    fontSize: 20,
  },
  helper: {
    fontSize: 14,
  },
  modeToggle: {
    flexDirection: "row",
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 8,
    overflow: "hidden",
  },
  modeButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: "center",
  },
  modeText: {
    fontSize: 14,
    fontWeight: "600",
  },
  modeTextActive: {
    fontSize: 14,
    fontWeight: "600",
    color: "#fff",
  },
  input: {
    minHeight: 140,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    textAlignVertical: "top",
  },
  button: {
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: "center",
  },
  buttonDisabled: {
    opacity: 0.4,
  },
  buttonText: {
    color: "#fff",
    fontWeight: "600",
    fontSize: 16,
  },
});
