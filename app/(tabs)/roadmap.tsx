import { useCallback, useRef, useState } from "react";
import { useFocusEffect, useRouter } from "expo-router";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import Feather from "@expo/vector-icons/Feather";
import { Alert, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ThemedScreen } from "@/components/themed-screen";
import { ThemedText } from "@/components/themed-text";
import { blocks, TOTAL_DAYS } from "@/content";
import { HARD_PARTS } from "@/content/onboarding";
import { maybeAdvanceDay } from "@/lib/day-advance";
import { needsPaywall } from "@/lib/gating";
import { DayStatus, getDayAnswers, getDayStatus } from "@/lib/progress";
import { getRedoCountsByDay } from "@/lib/redo";
import { getSettings } from "@/lib/settings";
import { HIT_SLOP, MIN_TAP, radius, space, useTheme } from "@/theme/tokens";

export default function RoadmapScreen() {
  const theme = useTheme();
  const router = useRouter();
  const tabBarHeight = useBottomTabBarHeight();
  const scrollRef = useRef<ScrollView>(null);

  const [currentDay, setCurrentDay] = useState<number | null>(null);
  const [attemptCounts, setAttemptCounts] = useState<Record<number, number>>({});
  const [flagDay, setFlagDay] = useState<number | null>(null);

  useFocusEffect(
    useCallback(() => {
      (async () => {
        const run = await maybeAdvanceDay();
        setCurrentDay(run.currentDay);
        if (await needsPaywall(run.currentDay)) {
          router.push("/paywall");
        }

        const redoCounts = await getRedoCountsByDay(run.id);
        const lastDay = Math.min(run.currentDay, TOTAL_DAYS);
        const counts: Record<number, number> = {};
        for (let day = 1; day <= lastDay; day++) {
          const { morning, evening } = await getDayAnswers(run.id, day);
          const total = (morning ? 1 : 0) + (evening ? 1 : 0) + (redoCounts[day] ?? 0);
          if (total > 1) counts[day] = total;
        }
        setAttemptCounts(counts);

        const settings = await getSettings();
        const hardPart = HARD_PARTS.find((h) => h.id === settings.hardParts[0]);
        setFlagDay(hardPart?.flagDay ?? null);
      })();
    }, [])
  );

  const handleMarkerPress = (day: number, status: DayStatus) => {
    if (status === "upcoming") {
      Alert.alert(`Day ${day} opens when you get there.`);
      return;
    }
    router.push({ pathname: "/day/[day]", params: { day: String(day) } });
  };

  return (
    <ThemedScreen>
      <SafeAreaView style={styles.flex} edges={["top"]}>
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={[styles.content, { paddingBottom: tabBarHeight + space.xxl }]}
          showsVerticalScrollIndicator={false}
        >
          <ThemedText variant="title">Roadmap</ThemedText>

          <Pressable
            onPress={() => scrollRef.current?.scrollTo({ y: 0, animated: true })}
            hitSlop={HIT_SLOP}
            style={styles.redoLink}
          >
            <ThemedText variant="bodySmall" color={theme.muted}>
              Any day is open to redo.
            </ThemedText>
          </Pressable>

          {currentDay !== null
            ? blocks.map((block) => {
                const total = block.lastDay - block.firstDay + 1;
                const completed = Math.max(0, Math.min(currentDay, block.lastDay + 1) - block.firstDay);
                const isUpcoming = block.firstDay > currentDay;

                return (
                  <View key={block.id} style={[styles.block, isUpcoming && styles.blockUpcoming]}>
                    <View style={styles.blockHeader}>
                      <ThemedText
                        variant="body"
                        color={theme.muted}
                        style={styles.blockTitle}
                      >
                        {block.title}
                      </ThemedText>
                      <ThemedText variant="bodySmall" color={theme.muted}>
                        {completed} of {total}
                      </ThemedText>
                    </View>
                    <ThemedText variant="bodySmall" color={theme.muted}>
                      {block.subtitle}
                    </ThemedText>

                    {flagDay !== null && flagDay >= block.firstDay && flagDay <= block.lastDay ? (
                      <ThemedText variant="bodySmall" color={theme.accent}>
                        Day {flagDay} — this one&rsquo;s for you
                      </ThemedText>
                    ) : null}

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
                            count={attemptCounts[day]}
                            onPress={() => handleMarkerPress(day, status)}
                          />
                        );
                      })}
                    </View>
                  </View>
                );
              })
            : null}
        </ScrollView>
      </SafeAreaView>
    </ThemedScreen>
  );
}

function DayMarker({
  day,
  status,
  count,
  onPress,
}: {
  day: number;
  status: DayStatus;
  count?: number;
  onPress: () => void;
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
    <View style={styles.markerWrap}>
      <Pressable style={markerStyle} onPress={onPress} hitSlop={HIT_SLOP}>
        {status === "done" ? (
          <Feather name="check" size={18} color={textColor} />
        ) : (
          <ThemedText variant="bodySmall" color={textColor} style={styles.markerText}>
            {day}
          </ThemedText>
        )}
      </Pressable>
      {count ? (
        <View style={[styles.countBadge, { backgroundColor: theme.ink, borderColor: theme.bg }]}>
          <ThemedText variant="bodySmall" color={theme.bg} style={styles.countText}>
            {count}
          </ThemedText>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    padding: space.xl,
    gap: space.xxl,
  },
  redoLink: {
    marginTop: -space.lg,
    minHeight: 44,
    justifyContent: "center",
    alignSelf: "flex-start",
  },
  block: {
    gap: space.sm,
  },
  blockUpcoming: {
    opacity: 0.5,
  },
  blockHeader: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
  },
  blockTitle: {
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: space.sm,
    marginTop: space.xs,
  },
  markerWrap: {
    position: "relative",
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
  countBadge: {
    position: "absolute",
    top: -4,
    right: -4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
  },
  countText: {
    fontSize: 10,
    lineHeight: 12,
    fontWeight: "600",
  },
});
