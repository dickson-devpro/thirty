/**
 * Shown once, after Day 1's evening session completes (see app/session.tsx
 * and Run.firstRequestPrompted in lib/runs.ts). Creates the first
 * PrayerRequest, which powers the answered-prayer resurfacing later.
 */

import { useState } from "react";
import { useRouter } from "expo-router";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { KeyboardDoneAccessory, keyboardDoneAccessoryId } from "@/components/keyboard-done-accessory";
import { ThemedScreen } from "@/components/themed-screen";
import { ThemedText } from "@/components/themed-text";
import { addPrayer } from "@/lib/prayers";
import { control, HIT_SLOP, radius, space, useTheme } from "@/theme/tokens";

export default function FirstRequestScreen() {
  const theme = useTheme();
  const router = useRouter();
  const [text, setText] = useState("");

  const handleSave = async () => {
    if (text.trim()) {
      await addPrayer(text.trim(), "others");
    }
    router.back();
  };

  return (
    <ThemedScreen>
      <SafeAreaView style={styles.flex} edges={["top", "bottom"]}>
        <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <ScrollView
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="interactive"
            showsVerticalScrollIndicator={false}
          >
            <ThemedText variant="question">Is there something you want God to do?</ThemedText>
            <ThemedText variant="body" color={theme.muted}>
              We&rsquo;ll save it, and ask you about it in a month.
            </ThemedText>

            <TextInput
              style={[styles.input, { borderColor: theme.line, color: theme.ink }]}
              multiline
              autoFocus
              placeholder="What do you want to ask for?"
              placeholderTextColor={theme.muted}
              value={text}
              onChangeText={setText}
              inputAccessoryViewID={keyboardDoneAccessoryId}
            />
          </ScrollView>
          <KeyboardDoneAccessory />

          <View style={styles.footer}>
            <Pressable style={[styles.button, { backgroundColor: theme.accent }]} onPress={handleSave}>
              <ThemedText variant="button" color={theme.accentInk}>
                Save
              </ThemedText>
            </Pressable>
            <Pressable onPress={() => router.back()} style={styles.skipButton} hitSlop={HIT_SLOP}>
              <ThemedText variant="button" color={theme.muted}>
                Skip
              </ThemedText>
            </Pressable>
          </View>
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
  },
  input: {
    minHeight: control.inputMinHeight,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.md,
    padding: space.md,
    fontSize: 16,
    textAlignVertical: "top",
  },
  footer: {
    paddingHorizontal: space.xl,
    paddingBottom: space.md,
    gap: space.md,
  },
  button: {
    minHeight: control.buttonHeight,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  skipButton: {
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
  },
});
