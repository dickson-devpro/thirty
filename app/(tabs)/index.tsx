/**
 * TEMPORARY SCREEN — this gets replaced in Step 3.
 *
 * Its only job is to prove the content file loads and the helpers work.
 * Deliberately unstyled. Change the number below to check any day.
 */

import { ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getBlockForDay, getDay, TOTAL_DAYS } from "../content";

const DAY_TO_CHECK = 1; // ← change this to 14, 27, 30… and watch it update

export default function DebugScreen() {
  const day = getDay(DAY_TO_CHECK);
  const block = getBlockForDay(DAY_TO_CHECK);

  if (!day) {
    return (
      <SafeAreaView>
        <Text>No day {DAY_TO_CHECK}. There are {TOTAL_DAYS} days.</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 14 }}>
        <Text>
          Day {day.day} of {TOTAL_DAYS} · {block?.title} · Level {day.level}
        </Text>

        <Text style={{ fontSize: 26, fontWeight: "600" }}>{day.title}</Text>

        <Text>{day.idea}</Text>
        <Text>{day.scriptureRef}</Text>

        <View style={{ gap: 4 }}>
          <Text style={{ fontWeight: "600" }}>MORNING</Text>
          <Text>{day.morning.question}</Text>
          {day.morning.helper ? <Text>{day.morning.helper}</Text> : null}
          {day.morning.silenceSeconds ? (
            <Text>Silence: {day.morning.silenceSeconds / 60} min</Text>
          ) : null}
          {day.morning.durationSeconds ? (
            <Text>Timer: {day.morning.durationSeconds / 60} min</Text>
          ) : null}
        </View>

        <View style={{ gap: 4 }}>
          <Text style={{ fontWeight: "600" }}>EVENING</Text>
          <Text>{day.evening.question}</Text>
          {day.evening.helper ? <Text>{day.evening.helper}</Text> : null}
        </View>

        {day.carry ? <Text>Carry: {day.carry}</Text> : null}

        {day.exampleAnswer ? (
          <Text>Example available (days 1-8 only): {day.exampleAnswer}</Text>
        ) : (
          <Text>No example on this day — correct for day {day.day}.</Text>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
