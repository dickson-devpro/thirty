import { useCallback, useState } from "react";
import { useFocusEffect, useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { Colors } from "@/constants/theme";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { blocks } from "@/content";
import { DayStatus, getDayStatus, getProgress, Progress } from "@/lib/progress";

export default function RoadmapScreen() {
  const colorScheme = useColorScheme() ?? "light";
  const palette = Colors[colorScheme];
  const router = useRouter();

  const [progress, setProgress] = useState<Progress | null>(null);

  useFocusEffect(
    useCallback(() => {
      getProgress().then(setProgress);
    }, [])
  );

  return (
    <ThemedView style={styles.flex}>
      <SafeAreaView style={styles.flex} edges={["top"]}>
        <ScrollView contentContainerStyle={styles.content}>
          <ThemedText type="title" style={styles.title}>
            Roadmap
          </ThemedText>

          {progress
            ? blocks.map((block) => (
                <View key={block.id} style={styles.block}>
                  <ThemedText type="subtitle">{block.title}</ThemedText>
                  <ThemedText style={[styles.subtitle, { color: palette.icon }]}>
                    {block.subtitle}
                  </ThemedText>

                  <View style={styles.row}>
                    {Array.from(
                      { length: block.lastDay - block.firstDay + 1 },
                      (_, i) => block.firstDay + i
                    ).map((day) => {
                      const status = getDayStatus(day, progress);
                      return (
                        <DayMarker
                          key={day}
                          day={day}
                          status={status}
                          onPress={
                            status === "done"
                              ? () =>
                                  router.push({
                                    pathname: "/day/[day]",
                                    params: { day: String(day) },
                                  })
                              : undefined
                          }
                        />
                      );
                    })}
                  </View>
                </View>
              ))
            : null}
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

function DayMarker({
  day,
  status,
  onPress,
}: {
  day: number;
  status: DayStatus;
  onPress?: () => void;
}) {
  const colorScheme = useColorScheme() ?? "light";
  const palette = Colors[colorScheme];

  const markerStyle = [
    styles.marker,
    status === "done" ? { backgroundColor: palette.tint } : null,
    status === "current" ? { borderColor: palette.tint, borderWidth: 2 } : null,
    status === "upcoming"
      ? { borderColor: palette.icon, borderWidth: StyleSheet.hairlineWidth }
      : null,
  ];

  const textColor = status === "done" ? "#fff" : palette.text;

  return (
    <Pressable style={markerStyle} onPress={onPress} disabled={!onPress}>
      <ThemedText style={[styles.markerText, { color: textColor }]}>{day}</ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    padding: 20,
    gap: 24,
  },
  title: {
    fontSize: 28,
  },
  block: {
    gap: 8,
  },
  subtitle: {
    fontSize: 14,
  },
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 4,
  },
  marker: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  markerText: {
    fontSize: 13,
    fontWeight: "600",
  },
});
