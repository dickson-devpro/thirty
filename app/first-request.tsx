/**
 * Shown once, after Day 1's evening session completes (see app/session.tsx
 * and Run.firstRequestPrompted in lib/runs.ts). Creates the first
 * PrayerRequest, which powers the answered-prayer resurfacing later.
 */

import { useState } from "react";
import { useRouter } from "expo-router";
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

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
          <View style={styles.content}>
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
            />

            <Pressable
              style={[styles.button, styles.pinnedButton, { backgroundColor: theme.accent }]}
              onPress={handleSave}
            >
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
    flex: 1,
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
  button: {
    height: control.buttonHeight,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  pinnedButton: {
    marginTop: "auto",
  },
  skipButton: {
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
  },
});
