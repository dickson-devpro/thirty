import { useCallback, useEffect, useState } from "react";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import Feather from "@expo/vector-icons/Feather";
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
import { KeyboardDoneAccessory, keyboardDoneAccessoryId } from "@/components/keyboard-done-accessory";
import { ThemedText } from "@/components/themed-text";
import { ThemedScreen } from "@/components/themed-screen";
import {
  createPrayerId,
  deletePrayer,
  editPrayer,
  getOpenPrayers,
  getPrayer,
  MAX_PINNED,
  addPrayer as savePrayer,
  setPinned,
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

  const [title, setTitle] = useState(prefill ?? "");
  const [detail, setDetail] = useState("");
  const [person, setPerson] = useState("");
  const [scriptureRef, setScriptureRef] = useState("");
  const [tag, setTag] = useState<PrayerTag>("family");
  const [pinned, setPinnedState] = useState(false);
  const [pinCapReached, setPinCapReached] = useState(false);
  const [audioUri, setAudioUri] = useState<string | undefined>();
  const [inputMode, setInputMode] = useState<InputMode>("text");
  const [loading, setLoading] = useState(isEditing);

  const load = useCallback(async () => {
    const settings = await getSettings();
    setInputMode(settings.inputMode);

    const open = await getOpenPrayers();
    const pinnedElsewhere = open.filter((p) => p.pinned && p.id !== id).length;
    setPinCapReached(pinnedElsewhere >= MAX_PINNED);

    if (!id) {
      setLoading(false);
      return;
    }
    const existing = await getPrayer(id);
    if (existing) {
      setTitle(existing.title);
      setDetail(existing.detail ?? "");
      setPerson(existing.person ?? "");
      setScriptureRef(existing.scriptureRef ?? "");
      setTag(existing.tag);
      setPinnedState(Boolean(existing.pinned));
      setAudioUri(existing.audioUri);
      if (existing.audioUri) setInputMode("voice");
    }
    setLoading(false);
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const canSave = Boolean(title.trim());

  const handleTogglePin = async () => {
    if (!pinned && pinCapReached) {
      Alert.alert(`Only ${MAX_PINNED} at a time`, "Unpin another request first.");
      return;
    }
    setPinnedState((p) => !p);
  };

  const handleSave = async () => {
    if (!canSave) return;

    if (id) {
      await editPrayer(id, {
        title: title.trim(),
        detail: detail.trim(),
        person: person.trim(),
        scriptureRef: scriptureRef.trim(),
        tag,
        audioUri,
      });
      await setPinned(id, pinned);
    } else {
      const created = await savePrayer(title.trim(), tag, {
        id: prayerId,
        detail: detail.trim() || undefined,
        person: person.trim() || undefined,
        scriptureRef: scriptureRef.trim() || undefined,
        audioUri,
        pinned,
      });
      if (pinned && !created.pinned) {
        Alert.alert(`Only ${MAX_PINNED} at a time`, "Unpin another request first.");
      }
    }
    router.back();
  };

  const handleDelete = () => {
    if (!id) return;
    Alert.alert("Delete this request?", title, [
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
                <TextInput
                  style={[styles.titleInput, { borderColor: theme.line, color: theme.ink }]}
                  autoFocus={!isEditing}
                  placeholder="What do you want to ask for?"
                  placeholderTextColor={theme.muted}
                  value={title}
                  onChangeText={setTitle}
                  inputAccessoryViewID={keyboardDoneAccessoryId}
                />

                <TextInput
                  style={[styles.singleLineInput, { borderColor: theme.line, color: theme.ink }]}
                  placeholder="Who's this for? (optional)"
                  placeholderTextColor={theme.muted}
                  value={person}
                  onChangeText={setPerson}
                  inputAccessoryViewID={keyboardDoneAccessoryId}
                />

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
                    placeholder="Add more detail (optional)"
                    placeholderTextColor={theme.muted}
                    value={detail}
                    onChangeText={setDetail}
                    inputAccessoryViewID={keyboardDoneAccessoryId}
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

                <TextInput
                  style={[styles.singleLineInput, { borderColor: theme.line, color: theme.ink }]}
                  placeholder="Attach a verse (optional) — e.g. Psalm 23:1"
                  placeholderTextColor={theme.muted}
                  value={scriptureRef}
                  onChangeText={setScriptureRef}
                  inputAccessoryViewID={keyboardDoneAccessoryId}
                />

                <Pressable onPress={handleTogglePin} style={styles.pinRow} hitSlop={HIT_SLOP}>
                  <Feather
                    name="star"
                    size={18}
                    color={pinned ? theme.accent : theme.muted}
                  />
                  <ThemedText variant="button" color={pinned ? theme.accent : theme.ink}>
                    Pin to top
                  </ThemedText>
                </Pressable>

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
          <KeyboardDoneAccessory />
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
  titleInput: {
    minHeight: 44,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    fontSize: 17,
    fontWeight: "600",
  },
  singleLineInput: {
    minHeight: 44,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    fontSize: 16,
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
  pinRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    minHeight: 44,
  },
  button: {
    minHeight: control.buttonHeight,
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
