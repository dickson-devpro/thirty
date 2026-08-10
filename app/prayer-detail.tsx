import { useCallback, useState } from "react";
import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import DateTimePicker, { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import Feather from "@expo/vector-icons/Feather";
import * as Haptics from "expo-haptics";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AudioPlayer } from "@/components/audio-player";
import { KeyboardDoneAccessory, keyboardDoneAccessoryId } from "@/components/keyboard-done-accessory";
import { ThemedScreen } from "@/components/themed-screen";
import { ThemedText } from "@/components/themed-text";
import {
  addNote,
  formatLastPrayed,
  formatShortDate,
  getPrayer,
  markAsked,
  PrayerRequest,
  resolvePrayer,
  tagLabel,
} from "@/lib/prayers";
import { deleteRecordingFile } from "@/lib/recordings";
import { HIT_SLOP, control, radius, space, useTheme } from "@/theme/tokens";

function formatNoteDateTime(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

export default function PrayerDetailScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [prayer, setPrayer] = useState<PrayerRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [addingNote, setAddingNote] = useState(false);
  const [noteText, setNoteText] = useState("");
  const [resolving, setResolving] = useState(false);
  const [resolveStatus, setResolveStatus] = useState<"answered" | "changed">("answered");
  const [resolutionNote, setResolutionNote] = useState("");
  const [resolvedDate, setResolvedDate] = useState(new Date());

  const load = useCallback(async () => {
    const existing = await getPrayer(id);
    if (!existing) {
      router.back();
      return;
    }
    setPrayer(existing);
    setLoading(false);
  }, [id, router]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const handlePrayNow = async () => {
    await markAsked(id);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await load();
  };

  const handleAddNote = async () => {
    if (!noteText.trim()) return;
    await addNote(id, noteText.trim());
    setNoteText("");
    setAddingNote(false);
    await load();
  };

  const handleConfirmResolve = async () => {
    await resolvePrayer(id, resolveStatus, resolutionNote, resolvedDate.toISOString());
    router.back();
  };

  const handleDeleteRecording = () => {
    if (!prayer?.audioUri) return;
    deleteRecordingFile(prayer.audioUri);
  };

  const handleDatePress = () => {
    if (Platform.OS === "android") {
      DateTimePickerAndroid.open({
        value: resolvedDate,
        mode: "date",
        maximumDate: new Date(),
        onChange: (_event, date) => {
          if (date) setResolvedDate(date);
        },
      });
    }
  };

  if (loading || !prayer) {
    return <ThemedScreen />;
  }

  const isOpen = prayer.status === "open";

  return (
    <ThemedScreen>
      <Stack.Screen options={{ title: isOpen ? "Prayer request" : "Testimony" }} />
      <SafeAreaView style={styles.flex} edges={["bottom"]}>
        <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <ScrollView
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="interactive"
          >
            <View style={styles.header}>
              {prayer.pinned ? <Feather name="star" size={16} color={theme.accent} /> : null}
              <ThemedText variant="title">{prayer.title}</ThemedText>
            </View>

            <View style={styles.metaRow}>
              <ThemedText variant="meta">{tagLabel(prayer.tag)}</ThemedText>
              {prayer.person ? <ThemedText variant="meta">· For {prayer.person}</ThemedText> : null}
            </View>

            {prayer.detail ? <ThemedText variant="body">{prayer.detail}</ThemedText> : null}

            {prayer.audioUri ? (
              <AudioPlayer uri={prayer.audioUri} onDelete={handleDeleteRecording} />
            ) : null}

            {prayer.scriptureRef ? (
              <View style={[styles.scriptureChip, { borderColor: theme.line }]}>
                <Feather name="book-open" size={14} color={theme.muted} />
                <ThemedText variant="bodySmall" color={theme.muted}>
                  {prayer.scriptureRef}
                </ThemedText>
              </View>
            ) : null}

            {isOpen ? (
              <ThemedText variant="bodySmall" color={theme.muted}>
                Added {formatShortDate(prayer.createdAt)} · {formatLastPrayed(prayer.lastAskedAt)}
              </ThemedText>
            ) : (
              <View style={styles.resolutionCard}>
                <ThemedText variant="bodySmall" color={theme.muted}>
                  {prayer.status === "answered" ? "Answered" : "Changed"}
                  {prayer.resolvedAt ? ` ${formatShortDate(prayer.resolvedAt)}` : ""}
                </ThemedText>
                {prayer.resolutionNote ? <ThemedText variant="body">{prayer.resolutionNote}</ThemedText> : null}
              </View>
            )}

            {isOpen ? (
              <View style={styles.actions}>
                <Pressable
                  style={[styles.button, { backgroundColor: theme.accent }]}
                  onPress={handlePrayNow}
                >
                  <ThemedText variant="button" color={theme.accentInk}>
                    Pray for this now
                  </ThemedText>
                </Pressable>

                {resolving ? (
                  <View style={[styles.resolveForm, { borderColor: theme.line }]}>
                    <View style={styles.statusToggle}>
                      <Pressable
                        style={[
                          styles.statusButton,
                          resolveStatus === "answered" ? { backgroundColor: theme.accent } : { borderColor: theme.line, borderWidth: StyleSheet.hairlineWidth },
                        ]}
                        onPress={() => setResolveStatus("answered")}
                      >
                        <ThemedText variant="button" color={resolveStatus === "answered" ? theme.accentInk : theme.ink}>
                          Answered
                        </ThemedText>
                      </Pressable>
                      <Pressable
                        style={[
                          styles.statusButton,
                          resolveStatus === "changed" ? { backgroundColor: theme.accent } : { borderColor: theme.line, borderWidth: StyleSheet.hairlineWidth },
                        ]}
                        onPress={() => setResolveStatus("changed")}
                      >
                        <ThemedText variant="button" color={resolveStatus === "changed" ? theme.accentInk : theme.ink}>
                          Changed
                        </ThemedText>
                      </Pressable>
                    </View>

                    <TextInput
                      style={[styles.noteInput, { borderColor: theme.line, color: theme.ink }]}
                      multiline
                      placeholder="What happened? (optional)"
                      placeholderTextColor={theme.muted}
                      value={resolutionNote}
                      onChangeText={setResolutionNote}
                      inputAccessoryViewID={keyboardDoneAccessoryId}
                    />

                    {Platform.OS === "android" ? (
                      <Pressable onPress={handleDatePress} style={[styles.dateRow, { borderColor: theme.line }]}>
                        <ThemedText variant="button">Date answered</ThemedText>
                        <ThemedText variant="button" color={theme.accent}>
                          {resolvedDate.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}
                        </ThemedText>
                      </Pressable>
                    ) : (
                      <View style={[styles.dateRow, { borderColor: theme.line }]}>
                        <ThemedText variant="button">Date answered</ThemedText>
                        <DateTimePicker
                          mode="date"
                          display="compact"
                          value={resolvedDate}
                          maximumDate={new Date()}
                          onChange={(_event, date) => {
                            if (date) setResolvedDate(date);
                          }}
                        />
                      </View>
                    )}

                    <View style={styles.resolveActions}>
                      <Pressable onPress={() => setResolving(false)} hitSlop={HIT_SLOP} style={styles.editLink}>
                        <ThemedText variant="button" color={theme.muted}>
                          Cancel
                        </ThemedText>
                      </Pressable>
                      <Pressable onPress={handleConfirmResolve} hitSlop={HIT_SLOP} style={styles.editLink}>
                        <ThemedText variant="button" color={theme.accent}>
                          Save
                        </ThemedText>
                      </Pressable>
                    </View>
                  </View>
                ) : (
                  <Pressable
                    style={[styles.button, { backgroundColor: theme.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: theme.line }]}
                    onPress={() => setResolving(true)}
                  >
                    <ThemedText variant="button" color={theme.ink}>
                      Mark answered
                    </ThemedText>
                  </Pressable>
                )}
              </View>
            ) : null}

            <View style={styles.notesSection}>
              <View style={styles.notesHeader}>
                <ThemedText variant="body" color={theme.muted} style={styles.sectionHeader}>
                  Notes
                </ThemedText>
                {!addingNote ? (
                  <Pressable onPress={() => setAddingNote(true)} hitSlop={HIT_SLOP} style={styles.editLink}>
                    <ThemedText variant="button" color={theme.accent}>
                      Add a note
                    </ThemedText>
                  </Pressable>
                ) : null}
              </View>

              {addingNote ? (
                <View style={styles.addNoteRow}>
                  <TextInput
                    style={[styles.noteInput, { borderColor: theme.line, color: theme.ink }]}
                    multiline
                    autoFocus
                    placeholder="What's new?"
                    placeholderTextColor={theme.muted}
                    value={noteText}
                    onChangeText={setNoteText}
                    inputAccessoryViewID={keyboardDoneAccessoryId}
                  />
                  <View style={styles.resolveActions}>
                    <Pressable
                      onPress={() => {
                        setAddingNote(false);
                        setNoteText("");
                      }}
                      hitSlop={HIT_SLOP}
                      style={styles.editLink}
                    >
                      <ThemedText variant="button" color={theme.muted}>
                        Cancel
                      </ThemedText>
                    </Pressable>
                    <Pressable onPress={handleAddNote} hitSlop={HIT_SLOP} style={styles.editLink}>
                      <ThemedText variant="button" color={theme.accent}>
                        Save
                      </ThemedText>
                    </Pressable>
                  </View>
                </View>
              ) : null}

              {prayer.notes.length === 0 ? (
                <ThemedText variant="bodySmall" color={theme.muted}>
                  Nothing added yet.
                </ThemedText>
              ) : (
                [...prayer.notes].reverse().map((note) => (
                  <View key={note.id} style={[styles.noteCard, { borderColor: theme.line }]}>
                    <ThemedText variant="meta">{formatNoteDateTime(note.date)}</ThemedText>
                    <ThemedText variant="body">{note.text}</ThemedText>
                  </View>
                ))
              )}
            </View>

            <Pressable
              onPress={() => router.push({ pathname: "/prayer-add", params: { id: prayer.id } })}
              hitSlop={HIT_SLOP}
              style={styles.editLink}
            >
              <ThemedText variant="button" color={theme.accent}>
                Edit
              </ThemedText>
            </Pressable>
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
    paddingBottom: space.xxxl,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
  },
  metaRow: {
    flexDirection: "row",
    gap: space.sm,
  },
  scriptureChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.xs,
    alignSelf: "flex-start",
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.pill,
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
  },
  resolutionCard: {
    gap: space.xs,
  },
  actions: {
    gap: space.md,
  },
  button: {
    minHeight: control.buttonHeight,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  resolveForm: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.md,
    padding: space.lg,
    gap: space.md,
  },
  statusToggle: {
    flexDirection: "row",
    gap: space.sm,
  },
  statusButton: {
    flex: 1,
    minHeight: 44,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  noteInput: {
    minHeight: 80,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.md,
    padding: space.md,
    fontSize: 16,
    textAlignVertical: "top",
  },
  dateRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 44,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
  },
  resolveActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: space.lg,
  },
  editLink: {
    minHeight: 44,
    justifyContent: "center",
    alignSelf: "flex-start",
  },
  notesSection: {
    gap: space.sm,
  },
  notesHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionHeader: {
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  addNoteRow: {
    gap: space.sm,
  },
  noteCard: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.md,
    padding: space.md,
    gap: space.xs,
  },
});
