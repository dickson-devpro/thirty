import { useCallback, useState } from "react";
import { useFocusEffect, useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ThemedScreen } from "@/components/themed-screen";
import { ThemedText } from "@/components/themed-text";
import { blocks } from "@/content";
import { DayStatus, getDayStatus } from "@/lib/progress";
import { getActiveRun } from "@/lib/runs";
import { HIT_SLOP, MIN_TAP, radius, space, useTheme } from "@/theme/tokens";

export default function RoadmapScreen() {
  const theme = useTheme();
  const router = useRouter();

  const [currentDay, setCurrentDay] = useState<number | null>(null);

  useFocusEffect(
    useCallback(() => {
      getActiveRun().then((run) => setCurrentDay(run.currentDay));
    }, [])
  );

  return (
    <ThemedScreen>
      <SafeAreaView style={styles.flex} edges={["top"]}>
        <ScrollView contentContainerStyle={styles.content}>
          <ThemedText variant="title">Roadmap</ThemedText>

          {currentDay !== null
            ? blocks.map((block) => (
                <View key={block.id} style={styles.block}>
                  <ThemedText variant="title">{block.title}</ThemedText>
                  <ThemedText variant="bodySmall" color={theme.muted}>
                    {block.subtitle}
                  </ThemedText>

                  <View style={styles.row}>
                    {Array.from(
                      { length: block.lastDay - block.firstDay + 1 },
                      (_, i) => block.firstDay + i
                    ).map((day) => {
                      const status = getDayStatus(day, currentDay);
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
    </ThemedScreen>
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
  const theme = useTheme();

  const markerStyle = [
    styles.marker,
    status === "done" ? { backgroundColor: theme.accent } : null,
    status === "current" ? { borderColor: theme.accent, borderWidth: 2 } : null,
    status === "upcoming" ? { borderColor: theme.line, borderWidth: StyleSheet.hairlineWidth } : null,
  ];

  const textColor = status === "done" ? theme.accentInk : theme.ink;

  return (
    <Pressable style={markerStyle} onPress={onPress} disabled={!onPress} hitSlop={HIT_SLOP}>
      <ThemedText variant="bodySmall" color={textColor} style={styles.markerText}>
        {day}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    padding: space.xl,
    gap: space.xxl,
    paddingBottom: space.xxxl,
  },
  block: {
    gap: space.sm,
  },
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: space.sm,
    marginTop: space.xs,
  },
  marker: {
    width: MIN_TAP,
    height: MIN_TAP,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  markerText: {
    fontWeight: "600",
  },
});
