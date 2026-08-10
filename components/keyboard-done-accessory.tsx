/**
 * Shared "Done" bar above the keyboard, dismissing it. One nativeID for
 * the whole app — only ever one screen has a focused TextInput at a
 * time, so a single shared accessory is enough. Every TextInput that
 * wants it sets inputAccessoryViewID={KEYBOARD_DONE_ACCESSORY_ID} (iOS
 * only — InputAccessoryView doesn't exist on Android, which has its own
 * system "done" affordance).
 */

import { InputAccessoryView, Keyboard, Platform, Pressable, StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { HIT_SLOP, space, useTheme } from "@/theme/tokens";

export const KEYBOARD_DONE_ACCESSORY_ID = "keyboard-done-accessory";

/** Pass to a TextInput's inputAccessoryViewID — undefined on Android, where the prop is a no-op anyway. */
export const keyboardDoneAccessoryId = Platform.OS === "ios" ? KEYBOARD_DONE_ACCESSORY_ID : undefined;

export function KeyboardDoneAccessory() {
  const theme = useTheme();

  if (Platform.OS !== "ios") return null;

  return (
    <InputAccessoryView nativeID={KEYBOARD_DONE_ACCESSORY_ID}>
      <View style={[styles.bar, { backgroundColor: theme.surface, borderTopColor: theme.line }]}>
        <Pressable onPress={() => Keyboard.dismiss()} hitSlop={HIT_SLOP} style={styles.button}>
          <ThemedText variant="button" color={theme.accent}>
            Done
          </ThemedText>
        </Pressable>
      </View>
    </InputAccessoryView>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    justifyContent: "flex-end",
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  button: {
    minHeight: 44,
    justifyContent: "center",
  },
});
