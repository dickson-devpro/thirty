import { useEffect, useState } from "react";
import { Stack, useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ThemedScreen } from "@/components/themed-screen";
import { ThemedText } from "@/components/themed-text";
import { getOpenPrayers, getPrayWalkOrder, markAsked, PrayerRequest, tagLabel } from "@/lib/prayers";
import { control, HIT_SLOP, radius, space, useTheme } from "@/theme/tokens";

export default function PrayerWalkScreen() {
  const theme = useTheme();
  const router = useRouter();

  const [items, setItems] = useState<PrayerRequest[] | null>(null);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    getOpenPrayers().then((open) => {
      setItems(getPrayWalkOrder(open));
    });
  }, []);

  const handleNext = async () => {
    if (!items) return;
    await markAsked(items[index].id);
    if (index + 1 < items.length) {
      setIndex(index + 1);
    } else {
      router.back();
    }
  };

  if (items === null) {
    return <ThemedScreen />;
  }

  if (items.length === 0) {
    return (
      <ThemedScreen style={styles.center}>
        <Stack.Screen options={{ title: "Pray through your list" }} />
        <SafeAreaView>
          <ThemedText variant="title">Nothing on your list yet.</ThemedText>
          <Pressable onPress={() => router.back()} style={styles.closeLink} hitSlop={HIT_SLOP}>
            <ThemedText variant="button" color={theme.accent}>
              Close
            </ThemedText>
          </Pressable>
        </SafeAreaView>
      </ThemedScreen>
    );
  }

  const current = items[index];
  const isLast = index === items.length - 1;

  return (
    <ThemedScreen>
      <Stack.Screen options={{ title: "Pray through your list" }} />
      <SafeAreaView style={styles.flex} edges={["bottom"]}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <ThemedText variant="meta">
            {tagLabel(current.tag)}
            {current.person ? ` · ${current.person}` : ""}
          </ThemedText>
          <ThemedText variant="question">{current.title}</ThemedText>
          {current.detail ? (
            <ThemedText variant="body" color={theme.muted}>
              {current.detail}
            </ThemedText>
          ) : null}
          {current.scriptureRef ? (
            <ThemedText variant="bodySmall" color={theme.muted}>
              {current.scriptureRef}
            </ThemedText>
          ) : null}
        </ScrollView>

        <View style={styles.footer}>
          <Pressable style={[styles.button, { backgroundColor: theme.accent }]} onPress={handleNext}>
            <ThemedText variant="button" color={theme.accentInk}>
              {isLast ? "Done" : "Next"}
            </ThemedText>
          </Pressable>
        </View>
      </SafeAreaView>
    </ThemedScreen>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: space.lg,
  },
  content: {
    flexGrow: 1,
    justifyContent: "center",
    padding: space.xxl,
    gap: space.md,
  },
  footer: {
    padding: space.xl,
  },
  button: {
    minHeight: control.buttonHeight,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  closeLink: {
    minHeight: 44,
    justifyContent: "center",
  },
});
