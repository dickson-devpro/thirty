import { useCallback, useEffect, useState } from "react";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import {
  Alert,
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
import { ThemedScreen } from "@/components/themed-screen";
import {
  addPrayer,
  createPrayerId,
  deletePrayer,
  editPrayer,
  getPrayers,
  PRAYER_TAGS,
  PrayerTag,
} from "@/lib/prayers";
import { deleteRecordingFile } from "@/lib/recordings";
import { getSettings, InputMode } from "@/lib/settings";
import { HIT_SLOP, control, radius, space, useTheme } from "@/theme/tokens";

const RECORDING_RUN_ID = "prayers";

export default function PrayerAddScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { id, prefill } = useLocalSearchParams<{ id?: string; prefill?: string }>();
  const isEditing = Boolean(id);
  const [prayerId] = useState(() => id ?? createPrayerId());

  const [text, setText] = useState(prefill ?? "");
  const [tag, setTag] = useState<PrayerTag>("family");
  const [audioUri, setAudioUri] = useState<string | undefined>();
  const [inputMode, setInputMode] = useState<InputMode>("text");
  const [loading, setLoading] = useState(isEditing);

  const load = useCallback(async () => {
    const settings = await getSettings();
    setInputMode(settings.inputMode);

    if (!id) return;
    const prayers = await getPrayers();
    const existing = prayers.find((p) => p.id === id);
    if (existing) {
      setText(existing.text);
      setTag(existing.tag);
      setAudioUri(existing.audioUri);
      if (existing.audioUri) setInputMode("voice");
    }
    setLoading(false);
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const canSave = Boolean(text.trim() || audioUri);

  const handleSave = async () => {
    if (!canSave) return;
    if (id) {
      await editPrayer(id, { text: text.trim(), tag, audioUri });
    } else {
      await addPrayer(text.trim(), tag, { id: prayerId, audioUri });
    }
    router.back();
  };

  const handleDelete = () => {
    if (!id) return;
    Alert.alert("Delete this request?", text, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          if (audioUri) deleteRecordingFile(audioUri);
          await deletePrayer(id);
          router.back();
        },
      },
    ]);
  };

  return (
    <ThemedScreen>
      <Stack.Screen options={{ title: isEditing ? "Edit request" : "Add to prayer list" }} />
      <SafeAreaView style={styles.flex} edges={["bottom"]}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <ScrollView
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="interactive"
          >
            {loading ? null : (
              <>
                <View style={[styles.modeToggle, { borderColor: theme.line }]}>
                  <Pressable
                    style={[styles.modeButton, inputMode === "text" ? { backgroundColor: theme.accent } : null]}
                    onPress={() => setInputMode("text")}
                    hitSlop={HIT_SLOP}
                  >
                    <ThemedText
                      variant="button"
                      color={inputMode === "text" ? theme.accentInk : theme.ink}
                    >
                      Text
                    </ThemedText>
                  </Pressable>
                  <Pressable
                    style={[styles.modeButton, inputMode === "voice" ? { backgroundColor: theme.accent } : null]}
                    onPress={() => setInputMode("voice")}
                    hitSlop={HIT_SLOP}
                  >
                    <ThemedText
                      variant="button"
                      color={inputMode === "voice" ? theme.accentInk : theme.ink}
                    >
                      Voice
                    </ThemedText>
                  </Pressable>
                </View>

                {inputMode === "text" ? (
                  <TextInput
                    style={[styles.input, { borderColor: theme.line, color: theme.ink }]}
                    multiline
                    autoFocus={!isEditing}
                    placeholder="What do you want to ask for?"
                    placeholderTextColor={theme.muted}
                    value={text}
                    onChangeText={setText}
                  />
                ) : audioUri ? (
                  <AudioPlayer
                    uri={audioUri}
                    onDelete={() => {
                      deleteRecordingFile(audioUri);
                      setAudioUri(undefined);
                    }}
                  />
                ) : (
                  <AudioRecorder
                    runId={RECORDING_RUN_ID}
                    unit={prayerId}
                    slot="note"
                    onSaved={setAudioUri}
                  />
                )}

                <View style={styles.tags}>
                  {PRAYER_TAGS.map((t) => (
                    <Pressable
                      key={t.id}
                      style={[
                        styles.tagChip,
                        { borderColor: theme.line },
                        tag === t.id ? { backgroundColor: theme.accent, borderColor: theme.accent } : null,
                      ]}
                      onPress={() => setTag(t.id)}
                      hitSlop={HIT_SLOP}
                    >
                      <ThemedText variant="button" color={tag === t.id ? theme.accentInk : theme.ink}>
                        {t.label}
                      </ThemedText>
                    </Pressable>
                  ))}
                </View>

                <Pressable
                  style={[
                    styles.button,
                    { backgroundColor: theme.accent },
                    !canSave && styles.buttonDisabled,
                  ]}
                  onPress={handleSave}
                  disabled={!canSave}
                >
                  <ThemedText variant="button" color={theme.accentInk}>
                    Save request
                  </ThemedText>
                </Pressable>

                {isEditing ? (
                  <Pressable onPress={handleDelete} style={styles.deleteLink} hitSlop={HIT_SLOP}>
                    <ThemedText variant="button" color={theme.danger}>
                      Delete
                    </ThemedText>
                  </Pressable>
                ) : null}
              </>
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </ThemedScreen>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    padding: space.xl,
    gap: space.lg,
    paddingBottom: control.buttonHeight + space.xl,
  },
  input: {
    minHeight: control.inputMinHeight,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.md,
    padding: space.md,
    fontSize: 16,
    textAlignVertical: "top",
  },
  tags: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: space.sm,
  },
  tagChip: {
    minHeight: 44,
    justifyContent: "center",
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.pill,
    paddingVertical: space.sm,
    paddingHorizontal: space.lg,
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
  button: {
    height: control.buttonHeight,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonDisabled: {
    opacity: 0.4,
  },
  deleteLink: {
    alignItems: "center",
    paddingVertical: space.sm,
    minHeight: 44,
    justifyContent: "center",
  },
});
