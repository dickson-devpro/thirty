import { useState } from "react";
import { Pressable, StyleSheet, TextInput, View } from "react-native";

import { KeyboardDoneAccessory, keyboardDoneAccessoryId } from "@/components/keyboard-done-accessory";
import { ThemedText } from "@/components/themed-text";
import { RuleMovement } from "@/lib/settings";
import { control, HIT_SLOP, radius, space, useTheme } from "@/theme/tokens";

const MIN_MOVEMENTS = 3;
const MAX_MOVEMENTS = 5;

interface Row {
  name: string;
  minutes: string;
}

function toRows(rule?: RuleMovement[]): Row[] {
  if (rule && rule.length > 0) {
    return rule.map((m) => ({ name: m.name, minutes: String(Math.round(m.durationSeconds / 60)) }));
  }
  return [{ name: "", minutes: "" }, { name: "", minutes: "" }, { name: "", minutes: "" }];
}

export function RuleBuilder({
  initialRule,
  saveLabel = "Save",
  onSave,
}: {
  initialRule?: RuleMovement[];
  saveLabel?: string;
  onSave: (rule: RuleMovement[]) => void;
}) {
  const theme = useTheme();

  const [rows, setRows] = useState<Row[]>(() => toRows(initialRule));

  const updateRow = (index: number, patch: Partial<Row>) => {
    setRows((prev) => prev.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  };

  const addRow = () => {
    if (rows.length >= MAX_MOVEMENTS) return;
    setRows((prev) => [...prev, { name: "", minutes: "" }]);
  };

  const removeRow = (index: number) => {
    if (rows.length <= MIN_MOVEMENTS) return;
    setRows((prev) => prev.filter((_, i) => i !== index));
  };

  const isValid =
    rows.length >= MIN_MOVEMENTS &&
    rows.length <= MAX_MOVEMENTS &&
    rows.every((r) => r.name.trim().length > 0 && Number(r.minutes) > 0);

  const handleSave = () => {
    if (!isValid) return;
    onSave(rows.map((r) => ({ name: r.name.trim(), durationSeconds: Number(r.minutes) * 60 })));
  };

  return (
    <View style={styles.container}>
      {rows.map((row, index) => (
        <View key={index} style={styles.row}>
          <TextInput
            style={[styles.nameInput, { borderColor: theme.line, color: theme.ink }]}
            placeholder="Movement"
            placeholderTextColor={theme.muted}
            value={row.name}
            onChangeText={(text) => updateRow(index, { name: text })}
            inputAccessoryViewID={keyboardDoneAccessoryId}
          />
          <TextInput
            style={[styles.minutesInput, { borderColor: theme.line, color: theme.ink }]}
            placeholder="Min"
            placeholderTextColor={theme.muted}
            keyboardType="number-pad"
            value={row.minutes}
            onChangeText={(text) => updateRow(index, { minutes: text.replace(/[^0-9]/g, "") })}
            inputAccessoryViewID={keyboardDoneAccessoryId}
          />
          <Pressable
            onPress={() => removeRow(index)}
            disabled={rows.length <= MIN_MOVEMENTS}
            hitSlop={HIT_SLOP}
            style={styles.removeButton}
          >
            <ThemedText variant="bodySmall" color={rows.length <= MIN_MOVEMENTS ? theme.muted : theme.danger}>
              Remove
            </ThemedText>
          </Pressable>
        </View>
      ))}

      {rows.length < MAX_MOVEMENTS ? (
        <Pressable onPress={addRow} style={styles.addLink} hitSlop={HIT_SLOP}>
          <ThemedText variant="button" color={theme.accent}>
            + Add a movement
          </ThemedText>
        </Pressable>
      ) : null}

      <Pressable
        style={[styles.saveButton, { backgroundColor: theme.accent }, !isValid && styles.saveDisabled]}
        onPress={handleSave}
        disabled={!isValid}
      >
        <ThemedText variant="button" color={theme.accentInk}>
          {saveLabel}
        </ThemedText>
      </Pressable>
      <KeyboardDoneAccessory />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: space.md,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
  },
  nameInput: {
    flex: 1,
    minHeight: 44,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.md,
    paddingVertical: space.sm,
    paddingHorizontal: space.md,
    fontSize: 15,
  },
  minutesInput: {
    width: 56,
    minHeight: 44,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.md,
    paddingVertical: space.sm,
    paddingHorizontal: space.sm,
    fontSize: 15,
    textAlign: "center",
  },
  removeButton: {
    minHeight: 44,
    minWidth: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  addLink: {
    minHeight: 44,
    justifyContent: "center",
  },
  saveButton: {
    minHeight: control.buttonHeight,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
    marginTop: space.xs,
  },
  saveDisabled: {
    opacity: 0.4,
  },
});
