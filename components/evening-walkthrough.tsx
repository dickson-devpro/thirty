import { useEffect, useState } from "react";
import { useRouter } from "expo-router";
import * as Haptics from "expo-haptics";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from "react-native";

import { AudioPlayer } from "@/components/audio-player";
import { AudioRecorder } from "@/components/audio-recorder";
import { KeyboardDoneAccessory, keyboardDoneAccessoryId } from "@/components/keyboard-done-accessory";
import { ThemedText } from "@/components/themed-text";
import { eveningPattern } from "@/content/evergreen";
import { EveningField, completeEvening, saveEveningField } from "@/lib/progress";
import { deleteRecordingFile } from "@/lib/recordings";
import { getSettings, InputMode } from "@/lib/settings";
import { control, HIT_SLOP, radius, space, useTheme } from "@/theme/tokens";

type FieldKey = "thank" | "review" | "release";

const FIELD_KEYS: Record<string, FieldKey | undefined> = {
  thank: "thank",
  review: "review",
  release: "release",
};

export function EveningWalkthrough({
  runId,
  date,
  onDone,
}: {
  runId: string;
  date: string;
  onDone: () => void;
}) {
  const theme = useTheme();
  const router = useRouter();

  const [index, setIndex] = useState(0);
  const [inputMode, setInputMode] = useState<InputMode>("text");
  const [fields, setFields] = useState<Record<FieldKey, EveningField>>({
    thank: {},
    review: {},
    release: {},
  });
  const [countdown, setCountdown] = useState(eveningPattern[0].silenceSeconds ?? 0);

  useEffect(() => {
    getSettings().then((s) => setInputMode(s.inputMode));
  }, []);

  const movement = eveningPattern[index];
  const fieldKey = FIELD_KEYS[movement.id];
  const isLast = index === eveningPattern.length - 1;
  const isPause = movement.id === "pause";

  useEffect(() => {
    if (!isPause) return;
    if (countdown <= 0) return;
    const timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [isPause, countdown]);

  const handleNext = async () => {
    if (fieldKey) {
      const value = fields[fieldKey];
      if (value.text || value.audioUri) {
        await saveEveningField(runId, date, fieldKey, value);
      }
    }

    if (isLast) {
      await completeEvening(runId, date);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      onDone();
      return;
    }

    setIndex(index + 1);
  };

  const updateField = (key: FieldKey, patch: EveningField) => {
    setFields((prev) => ({ ...prev, [key]: { ...prev[key], ...patch } }));
  };

  const handleAddToPrayerList = () => {
    const text = fields.release.text?.trim();
    if (!text) return;
    router.push({ pathname: "/prayer-add", params: { prefill: text } });
  };

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
      >
        <ThemedText variant="meta">{movement.title}</ThemedText>
        <ThemedText variant="question">{movement.line}</ThemedText>

        {isPause ? (
          <View style={styles.pauseArea}>
            <ThemedText variant="body" style={styles.countdown}>
              {countdown}
            </ThemedText>
          </View>
        ) : null}

        {fieldKey ? (
          <View style={styles.fieldArea}>
            {inputMode === "text" ? (
              <TextInput
                style={[
                  fieldKey === "thank" ? styles.singleLineInput : styles.multilineInput,
                  { borderColor: theme.line, color: theme.ink },
                ]}
                multiline={fieldKey !== "thank"}
                autoFocus={fieldKey === "thank"}
                placeholder="Optional"
                placeholderTextColor={theme.muted}
                value={fields[fieldKey].text ?? ""}
                onChangeText={(text) => updateField(fieldKey, { text })}
                inputAccessoryViewID={keyboardDoneAccessoryId}
              />
            ) : fields[fieldKey].audioUri ? (
              <AudioPlayer
                uri={fields[fieldKey].audioUri!}
                onDelete={() => {
                  deleteRecordingFile(fields[fieldKey].audioUri!);
                  updateField(fieldKey, { audioUri: undefined });
                }}
              />
            ) : (
              <AudioRecorder
                runId={runId}
                unit={`evening:${date}`}
                slot={fieldKey}
                onSaved={(uri) => updateField(fieldKey, { audioUri: uri })}
              />
            )}

            <View style={styles.modeToggle}>
              <Pressable onPress={() => setInputMode("text")} hitSlop={HIT_SLOP} style={styles.modeToggleButton}>
                <ThemedText variant="button" color={inputMode === "text" ? theme.accent : theme.muted}>
                  Text
                </ThemedText>
              </Pressable>
              <Pressable onPress={() => setInputMode("voice")} hitSlop={HIT_SLOP} style={styles.modeToggleButton}>
                <ThemedText variant="button" color={inputMode === "voice" ? theme.accent : theme.muted}>
                  Voice
                </ThemedText>
              </Pressable>
            </View>

            {fieldKey === "release" ? (
              <Pressable
                onPress={handleAddToPrayerList}
                disabled={!fields.release.text?.trim()}
                style={styles.prayerListLink}
                hitSlop={HIT_SLOP}
              >
                <ThemedText variant="button" color={fields.release.text?.trim() ? theme.accent : theme.muted}>
                  Add to prayer list
                </ThemedText>
              </Pressable>
            ) : null}
          </View>
        ) : null}
      </ScrollView>

      <View style={styles.footer}>
        <Pressable
          style={[
            styles.nextButton,
            { backgroundColor: theme.accent },
            isPause && countdown > 0 ? styles.nextDisabled : null,
          ]}
          onPress={handleNext}
          disabled={isPause && countdown > 0}
        >
          <ThemedText variant="button" color={theme.accentInk}>
            {isLast ? "Goodnight" : "Next"}
          </ThemedText>
        </Pressable>
      </View>
      <KeyboardDoneAccessory />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    justifyContent: "center",
    gap: space.xl,
    padding: space.xxl,
  },
  pauseArea: {
    alignItems: "center",
    paddingVertical: space.xl,
  },
  countdown: {
    fontSize: 48,
    fontWeight: "600",
  },
  fieldArea: {
    gap: space.md,
  },
  singleLineInput: {
    minHeight: 44,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.md,
    padding: space.md,
    fontSize: 16,
  },
  multilineInput: {
    minHeight: control.inputMinHeight,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.md,
    padding: space.md,
    fontSize: 16,
    textAlignVertical: "top",
  },
  modeToggle: {
    flexDirection: "row",
    gap: space.lg,
  },
  modeToggleButton: {
    minHeight: 44,
    justifyContent: "center",
  },
  prayerListLink: {
    minHeight: 44,
    justifyContent: "center",
    alignSelf: "flex-start",
  },
  footer: {
    padding: space.xl,
  },
  nextButton: {
    minHeight: control.buttonHeight,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  nextDisabled: {
    opacity: 0.4,
  },
});
