import { useCallback, useEffect, useState } from "react";
import { Stack, useLocalSearchParams } from "expo-router";
import { ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AudioPlayer } from "@/components/audio-player";
import { ThemedScreen } from "@/components/themed-screen";
import { ThemedText } from "@/components/themed-text";
import { getBlockForDay, getDay, TOTAL_DAYS } from "@/content";
import { Answer, clearAudioAnswer, getDayAnswers } from "@/lib/progress";
import { isRecordingProtected } from "@/lib/recordings";
import { getActiveRun, getRuns, Run } from "@/lib/runs";
import { space, useTheme } from "@/theme/tokens";

type DayAnswers = Record<"morning" | "evening", Answer | undefined>;

export default function DayDetailScreen() {
  const { day: dayParam } = useLocalSearchParams<{ day: string }>();
  const dayNumber = Number(dayParam);

  const [runs, setRuns] = useState<Run[]>([]);
  const [activeRun, setActiveRun] = useState<Run | null>(null);
  const [answersByRun, setAnswersByRun] = useState<Record<string, DayAnswers>>({});

  const load = useCallback(async () => {
    const [allRuns, active] = await Promise.all([getRuns(), getActiveRun()]);
    setRuns(allRuns);
    setActiveRun(active);

    const revealAll = active.currentDay > TOTAL_DAYS;
    const runsToShow = revealAll ? allRuns : [active];

    const entries = await Promise.all(
      runsToShow.map(async (run) => [run.id, await getDayAnswers(run.id, dayNumber)] as const)
    );
    setAnswersByRun(Object.fromEntries(entries));
  }, [dayNumber]);

  useEffect(() => {
    load();
  }, [load]);

  const day = getDay(dayNumber);
  const block = getBlockForDay(dayNumber);

  if (!day) {
    return (
      <ThemedScreen style={styles.center}>
        <SafeAreaView>
          <ThemedText variant="body">No content for day {dayNumber}.</ThemedText>
        </SafeAreaView>
      </ThemedScreen>
    );
  }

  const revealAll = Boolean(activeRun && activeRun.currentDay > TOTAL_DAYS);
  const runsToShow = revealAll ? runs : activeRun ? [activeRun] : [];

  return (
    <ThemedScreen>
      <Stack.Screen options={{ title: `Day ${day.day}` }} />
      <SafeAreaView style={styles.flex} edges={["bottom"]}>
        <ScrollView contentContainerStyle={styles.content}>
          <ThemedText variant="meta">
            Day {day.day} · {block?.title}
          </ThemedText>

          <ThemedText variant="title">{day.title}</ThemedText>

          {runsToShow.map((run, index) => (
            <RunAnswers
              key={run.id}
              runId={run.id}
              label={runsToShow.length > 1 ? `Run ${index + 1}` : undefined}
              day={day.day}
              answers={answersByRun[run.id]}
              onChanged={load}
            />
          ))}
        </ScrollView>
      </SafeAreaView>
    </ThemedScreen>
  );
}

function RunAnswers({
  runId,
  label,
  day,
  answers,
  onChanged,
}: {
  runId: string;
  label?: string;
  day: number;
  answers: DayAnswers | undefined;
  onChanged: () => void;
}) {
  const theme = useTheme();
  const protectedRecording = isRecordingProtected(day);
  const dayContent = getDay(day)!;

  return (
    <View style={styles.runBlock}>
      {label ? <ThemedText variant="meta">{label}</ThemedText> : null}

      {(["morning", "evening"] as const).map((slot) => (
        <View key={slot} style={styles.session}>
          <ThemedText variant="meta">{slot.toUpperCase()}</ThemedText>
          <ThemedText variant="questionSmall">{dayContent[slot].question}</ThemedText>
          {answers?.[slot]?.text ? <ThemedText variant="body">{answers[slot]!.text}</ThemedText> : null}
          {answers?.[slot]?.audioUri ? (
            <AudioPlayer
              uri={answers[slot]!.audioUri!}
              isProtected={protectedRecording}
              onDelete={async () => {
                await clearAudioAnswer(runId, day, slot);
                onChanged();
              }}
            />
          ) : null}
          {!answers?.[slot]?.text && !answers?.[slot]?.audioUri ? (
            <ThemedText variant="body" color={theme.muted}>
              Nothing recorded here.
            </ThemedText>
          ) : null}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  center: {
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    padding: space.xl,
    gap: space.xl,
    paddingBottom: space.xxxl,
  },
  runBlock: {
    gap: space.xl,
  },
  session: {
    gap: space.sm,
  },
});
