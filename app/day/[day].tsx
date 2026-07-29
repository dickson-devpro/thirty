import { useEffect, useState } from "react";
import { Stack, useLocalSearchParams } from "expo-router";
import { ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { Colors } from "@/constants/theme";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { getBlockForDay, getDay } from "@/content";
import { Answer, getDayAnswers } from "@/lib/progress";

export default function DayDetailScreen() {
  const colorScheme = useColorScheme() ?? "light";
  const palette = Colors[colorScheme];
  const { day: dayParam } = useLocalSearchParams<{ day: string }>();
  const dayNumber = Number(dayParam);

  const [answers, setAnswers] = useState<Record<"morning" | "evening", Answer | undefined>>();

  useEffect(() => {
    getDayAnswers(dayNumber).then(setAnswers);
  }, [dayNumber]);

  const day = getDay(dayNumber);
  const block = getBlockForDay(dayNumber);

  if (!day) {
    return (
      <ThemedView style={styles.flex}>
        <SafeAreaView style={styles.center}>
          <ThemedText>No content for day {dayNumber}.</ThemedText>
        </SafeAreaView>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.flex}>
      <Stack.Screen options={{ title: `Day ${day.day}` }} />
      <SafeAreaView style={styles.flex} edges={["bottom"]}>
        <ScrollView contentContainerStyle={styles.content}>
          <ThemedText style={[styles.meta, { color: palette.icon }]}>
            Day {day.day} · {block?.title}
          </ThemedText>

          <ThemedText type="title" style={styles.title}>
            {day.title}
          </ThemedText>

          <View style={styles.session}>
            <ThemedText style={[styles.slotLabel, { color: palette.icon }]}>
              MORNING
            </ThemedText>
            <ThemedText type="subtitle" style={styles.question}>
              {day.morning.question}
            </ThemedText>
            <ThemedText style={styles.answer}>
              {answers?.morning?.text ?? "Not answered."}
            </ThemedText>
          </View>

          <View style={styles.session}>
            <ThemedText style={[styles.slotLabel, { color: palette.icon }]}>
              EVENING
            </ThemedText>
            <ThemedText type="subtitle" style={styles.question}>
              {day.evening.question}
            </ThemedText>
            <ThemedText style={styles.answer}>
              {answers?.evening?.text ?? "Not answered."}
            </ThemedText>
          </View>
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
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
  },
  content: {
    padding: 20,
    gap: 20,
  },
  meta: {
    fontSize: 13,
  },
  title: {
    fontSize: 26,
  },
  session: {
    gap: 6,
  },
  slotLabel: {
    fontSize: 12,
    fontWeight: "600",
    letterSpacing: 1,
  },
  question: {
    fontSize: 18,
  },
  answer: {
    fontSize: 16,
  },
});
