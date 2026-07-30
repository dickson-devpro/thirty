import { useCallback, useState } from "react";
import { useFocusEffect, useRouter } from "expo-router";
import { Alert, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ThemedScreen } from "@/components/themed-screen";
import { ThemedText } from "@/components/themed-text";
import {
  daysOpenFor,
  deletePrayer,
  formatShortDate,
  formatSpan,
  getOpenPrayers,
  getTestimony,
  groupOpenByTag,
  PrayerRequest,
} from "@/lib/prayers";
import { control, HIT_SLOP, radius, space, useTheme } from "@/theme/tokens";

export default function PrayersScreen() {
  const theme = useTheme();
  const router = useRouter();

  const [open, setOpen] = useState<PrayerRequest[]>([]);
  const [testimony, setTestimony] = useState<PrayerRequest[]>([]);

  const load = useCallback(async () => {
    setOpen(await getOpenPrayers());
    setTestimony(await getTestimony());
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const handleDelete = (prayer: PrayerRequest) => {
    Alert.alert("Delete this request?", prayer.text, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          await deletePrayer(prayer.id);
          load();
        },
      },
    ]);
  };

  const groups = groupOpenByTag(open);

  return (
    <ThemedScreen>
      <SafeAreaView style={styles.flex} edges={["top"]}>
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.header}>
            <ThemedText variant="title">Prayers</ThemedText>
            <Pressable onPress={() => router.push("/prayer-add")} hitSlop={HIT_SLOP} style={styles.addLink}>
              <ThemedText variant="button" color={theme.accent}>
                Add
              </ThemedText>
            </Pressable>
          </View>

          {open.length > 0 ? (
            <Pressable
              style={[styles.walkButton, { backgroundColor: theme.accent }]}
              onPress={() => router.push("/prayer-walk")}
            >
              <ThemedText variant="button" color={theme.accentInk}>
                Pray through your list
              </ThemedText>
            </Pressable>
          ) : null}

          <View style={styles.section}>
            <ThemedText variant="title">Open</ThemedText>
            {groups.length === 0 ? (
              <ThemedText variant="body" color={theme.muted}>
                Nothing on your list yet. Add the first thing you&rsquo;re carrying.
              </ThemedText>
            ) : (
              groups.map((group) => (
                <View key={group.tag} style={styles.group}>
                  <ThemedText variant="meta">{group.label}</ThemedText>
                  {group.items.map((item) => (
                    <Pressable
                      key={item.id}
                      style={[styles.card, { borderColor: theme.line }]}
                      onPress={() => router.push({ pathname: "/prayer-add", params: { id: item.id } })}
                      onLongPress={() => handleDelete(item)}
                    >
                      <ThemedText variant="body">{item.text}</ThemedText>
                      <ThemedText variant="bodySmall" color={theme.muted}>
                        Added {formatShortDate(item.createdAt)}
                      </ThemedText>
                    </Pressable>
                  ))}
                </View>
              ))
            )}
          </View>

          <View style={styles.section}>
            <ThemedText variant="title">Testimony</ThemedText>
            {testimony.length === 0 ? (
              <ThemedText variant="body" color={theme.muted}>
                Answered requests will land here.
              </ThemedText>
            ) : (
              testimony.map((item) => (
                <View key={item.id} style={[styles.card, { borderColor: theme.line }]}>
                  <ThemedText variant="body">{item.text}</ThemedText>
                  {item.resolutionNote ? (
                    <ThemedText variant="bodySmall" color={theme.ink} style={styles.note}>
                      {item.resolutionNote}
                    </ThemedText>
                  ) : null}
                  <ThemedText variant="bodySmall" color={theme.muted}>
                    {item.status === "answered" ? "Answered" : "Changed"} · open{" "}
                    {formatSpan(daysOpenFor(item))}
                  </ThemedText>
                </View>
              ))
            )}
          </View>
        </ScrollView>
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
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  addLink: {
    minHeight: 44,
    justifyContent: "center",
  },
  walkButton: {
    height: control.buttonHeight,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  section: {
    gap: space.sm,
  },
  group: {
    gap: space.sm,
  },
  card: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.md,
    padding: space.md,
    gap: space.xs,
  },
  note: {
    fontStyle: "italic",
  },
});
