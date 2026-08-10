import { useCallback, useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from "react-native";

import { AudioPlayer } from "@/components/audio-player";
import { RuleBuilder } from "@/components/rule-builder";
import { ThemedText } from "@/components/themed-text";
import { Answer, getDayAnswers } from "@/lib/progress";
import { formatSpan } from "@/lib/prayers";
import { isRecordingProtected } from "@/lib/recordings";
import { acknowledgeHandover, Run } from "@/lib/runs";
import { getSettings, RuleMovement, saveSettings } from "@/lib/settings";
import { FirstRunStats, getFirstRunStats, getRepeatRunStats, RepeatRunStats } from "@/lib/stats";
import { control, radius, space, useTheme } from "@/theme/tokens";

type DayAnswers = Record<"morning" | "evening", Answer | undefined>;

function ReplayPoint({ label, answers }: { label: string; answers: DayAnswers | null }) {
  const theme = useTheme();

  return (
    <View style={styles.replayPoint}>
      <ThemedText variant="meta">{label}</ThemedText>
      {(["morning", "evening"] as const).map((slot) => {
        const answer = answers?.[slot];
        return (
          <View key={slot} style={styles.replaySlot}>
            <ThemedText variant="meta">{slot.toUpperCase()}</ThemedText>
            {answer?.audioUri ? (
              <AudioPlayer uri={answer.audioUri} isProtected={isRecordingProtected(1)} />
            ) : answer?.text ? (
              <ThemedText variant="body">{answer.text}</ThemedText>
            ) : (
              <ThemedText variant="body" color={theme.muted}>
                Nothing recorded here.
              </ThemedText>
            )}
          </View>
        );
      })}
    </View>
  );
}

export function DayThirtyHandover({
  runs,
  activeRun,
  onFinish,
}: {
  runs: Run[];
  activeRun: Run;
  onFinish: () => void;
}) {
  const theme = useTheme();
  const isRepeat = runs.length > 1;

  const [loading, setLoading] = useState(true);
  const [replayPoints, setReplayPoints] = useState<{ label: string; answers: DayAnswers }[]>([]);
  const [firstStats, setFirstStats] = useState<FirstRunStats | null>(null);
  const [repeatStats, setRepeatStats] = useState<RepeatRunStats | null>(null);
  const [day30Morning, setDay30Morning] = useState<Answer | undefined>();
  const [currentRule, setCurrentRule] = useState<RuleMovement[] | undefined>();
  const [ruleChoice, setRuleChoice] = useState<"keep" | "change" | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const settings = await getSettings();
    setCurrentRule(settings.myRule);

    const day30 = await getDayAnswers(activeRun.id, 30);
    setDay30Morning(day30.morning);

    if (isRepeat) {
      const run1 = runs[0];
      const [run1Day1, thisDay1, thisDay29] = await Promise.all([
        getDayAnswers(run1.id, 1),
        getDayAnswers(activeRun.id, 1),
        getDayAnswers(activeRun.id, 29),
      ]);
      setReplayPoints([
        { label: "Run 1 · Day 1", answers: run1Day1 },
        { label: "This run · Day 1", answers: thisDay1 },
        { label: "This run · Day 29", answers: thisDay29 },
      ]);
      setRepeatStats(await getRepeatRunStats(runs));
    } else {
      const [day1, day29] = await Promise.all([
        getDayAnswers(activeRun.id, 1),
        getDayAnswers(activeRun.id, 29),
      ]);
      setReplayPoints([
        { label: "Day 1", answers: day1 },
        { label: "Day 29", answers: day29 },
      ]);
      setFirstStats(await getFirstRunStats(activeRun));
    }

    setLoading(false);
  }, [activeRun, isRepeat, runs]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSaveRule = async (rule: RuleMovement[]) => {
    const settings = await getSettings();
    await saveSettings({ ...settings, myRule: rule });
    await acknowledgeHandover(activeRun.id);
    onFinish();
  };

  const handleKeep = async () => {
    await acknowledgeHandover(activeRun.id);
    onFinish();
  };

  if (loading) return null;

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
      >
        <ThemedText variant="title">{isRepeat ? "Another 30 days, done." : "Thirty days, done."}</ThemedText>

        <View style={styles.section}>
          <ThemedText variant="title">Listen back</ThemedText>
          {replayPoints.map((point, i) => (
            <View key={point.label}>
              {i > 0 ? <View style={[styles.divider, { backgroundColor: theme.line }]} /> : null}
              <ReplayPoint label={point.label} answers={point.answers} />
            </View>
          ))}
        </View>

        <View style={styles.section}>
          <ThemedText variant="title">The numbers</ThemedText>
          {isRepeat && repeatStats ? (
            <View style={styles.stats}>
              <ThemedText variant="body">Days shown up, all up: {repeatStats.totalDaysShownUp}</ThemedText>
              <ThemedText variant="body">Runs completed: {repeatStats.totalRuns}</ThemedText>
              <ThemedText variant="body">
                Requests answered since last time: {repeatStats.requestsAnsweredSincePreviousRun}
              </ThemedText>
              {repeatStats.gapDays > 0 ? (
                <ThemedText variant="body">Your last run ended {formatSpan(repeatStats.gapDays)} ago.</ThemedText>
              ) : null}
            </View>
          ) : firstStats ? (
            <View style={styles.stats}>
              <ThemedText variant="body">Days shown up: {firstStats.daysShownUp}/30</ThemedText>
              <ThemedText variant="body">Sessions completed: {firstStats.sessionsCompleted}/60</ThemedText>
              <ThemedText variant="body">Minutes recorded: {firstStats.minutesRecorded}</ThemedText>
              <ThemedText variant="body">Requests logged: {firstStats.requestsLogged}</ThemedText>
              <ThemedText variant="body">Requests answered: {firstStats.requestsAnswered}</ThemedText>
            </View>
          ) : null}
        </View>

        <View style={styles.section}>
          <ThemedText variant="title">Your rule</ThemedText>

          {isRepeat && currentRule && ruleChoice !== "change" ? (
            <>
              <View style={styles.ruleList}>
                {currentRule.map((m) => (
                  <ThemedText key={m.name} variant="body">
                    {m.name} — {Math.round(m.durationSeconds / 60)} min
                  </ThemedText>
                ))}
              </View>
              <View style={styles.ruleChoiceRow}>
                <Pressable
                  style={[styles.choiceButton, { backgroundColor: theme.accent }]}
                  onPress={handleKeep}
                >
                  <ThemedText variant="button" color={theme.accentInk}>
                    Keep this
                  </ThemedText>
                </Pressable>
                <Pressable
                  style={[styles.choiceButton, { borderColor: theme.line, borderWidth: StyleSheet.hairlineWidth }]}
                  onPress={() => setRuleChoice("change")}
                >
                  <ThemedText variant="button">Change it</ThemedText>
                </Pressable>
              </View>
            </>
          ) : (
            <>
              {day30Morning?.text ? (
                <ThemedText variant="body" color={theme.muted} style={styles.quote}>
                  &ldquo;{day30Morning.text}&rdquo;
                </ThemedText>
              ) : null}
              <RuleBuilder
                initialRule={isRepeat ? currentRule : undefined}
                saveLabel={isRepeat ? "Save changes" : "Save & unlock evergreen mode"}
                onSave={handleSaveRule}
              />
            </>
          )}
        </View>

        {!isRepeat ? null : ruleChoice !== "change" ? (
          <ThemedText variant="bodySmall" color={theme.muted}>
            Choosing above will take you back into evergreen mode.
          </ThemedText>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    padding: space.xl,
    gap: space.xxl,
    paddingBottom: control.buttonHeight + space.xl,
  },
  section: {
    gap: space.md,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: space.md,
  },
  replayPoint: {
    gap: space.sm,
  },
  replaySlot: {
    gap: space.xs,
  },
  stats: {
    gap: space.sm,
  },
  ruleList: {
    gap: space.xs,
  },
  ruleChoiceRow: {
    flexDirection: "row",
    gap: space.md,
    marginTop: space.sm,
  },
  choiceButton: {
    flex: 1,
    minHeight: control.buttonHeight,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  quote: {
    fontStyle: "italic",
  },
});
