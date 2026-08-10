import { useState } from "react";
import { Stack, useRouter } from "expo-router";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Share, StyleSheet, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { KeyboardDoneAccessory, keyboardDoneAccessoryId } from "@/components/keyboard-done-accessory";
import { ThemedScreen } from "@/components/themed-screen";
import { ThemedText } from "@/components/themed-text";
import { buildReadableExport } from "@/lib/export";
import { deleteAllData } from "@/lib/privacy";
import { control, radius, space, useTheme } from "@/theme/tokens";

const CONFIRM_WORD = "DELETE";

const WHAT_GOES = [
  "Every day's answers — text and recordings, including redo attempts",
  "Your prayer list and testimony",
  "Reminder times and other settings",
];

export default function DeleteEverythingScreen() {
  const theme = useTheme();
  const router = useRouter();

  const [confirmText, setConfirmText] = useState("");
  const [exporting, setExporting] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const canDelete = confirmText === CONFIRM_WORD;

  const handleExport = async () => {
    setExporting(true);
    try {
      const text = await buildReadableExport();
      await Share.share({ message: text });
    } finally {
      setExporting(false);
    }
  };

  const handleDelete = async () => {
    if (!canDelete || deleting) return;
    setDeleting(true);
    await deleteAllData();
    router.replace("/");
  };

  return (
    <ThemedScreen>
      <Stack.Screen options={{ title: "Delete everything" }} />
      <SafeAreaView style={styles.flex} edges={["bottom"]}>
        <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
        >
          <ThemedText variant="title">This deletes everything</ThemedText>

          <View style={styles.list}>
            {WHAT_GOES.map((line) => (
              <ThemedText key={line} variant="body">
                · {line}
              </ThemedText>
            ))}
          </View>

          <ThemedText variant="body" color={theme.muted}>
            It&rsquo;s all on this phone only — once it&rsquo;s gone, it&rsquo;s gone.
          </ThemedText>

          <Pressable
            style={[styles.button, { backgroundColor: theme.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: theme.line }]}
            onPress={handleExport}
            disabled={exporting}
          >
            <ThemedText variant="button" color={theme.ink}>
              {exporting ? "Preparing…" : "Export a copy first"}
            </ThemedText>
          </Pressable>

          <View style={styles.confirmArea}>
            <ThemedText variant="body">
              Type <ThemedText variant="body" style={styles.confirmWord}>{CONFIRM_WORD}</ThemedText> to confirm.
            </ThemedText>
            <TextInput
              style={[styles.input, { borderColor: theme.line, color: theme.ink }]}
              autoCapitalize="characters"
              autoCorrect={false}
              value={confirmText}
              onChangeText={setConfirmText}
              placeholder={CONFIRM_WORD}
              placeholderTextColor={theme.muted}
              inputAccessoryViewID={keyboardDoneAccessoryId}
            />
          </View>

          <Pressable
            style={[styles.button, { backgroundColor: canDelete ? theme.danger : theme.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: canDelete ? theme.danger : theme.line }]}
            onPress={handleDelete}
            disabled={!canDelete || deleting}
          >
            <ThemedText variant="button" color={canDelete ? theme.accentInk : theme.muted}>
              {deleting ? "Deleting…" : "Delete everything"}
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
    gap: space.xl,
    paddingBottom: space.xxxl,
  },
  list: {
    gap: space.sm,
  },
  confirmArea: {
    gap: space.sm,
  },
  confirmWord: {
    fontWeight: "600",
  },
  input: {
    minHeight: 44,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    fontSize: 16,
  },
  button: {
    minHeight: control.buttonHeight,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
});
