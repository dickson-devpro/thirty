import { Stack } from "expo-router";

export default function OnboardingLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="starting-point" />
      <Stack.Screen name="hard-parts" />
      <Stack.Screen name="recognition" />
      <Stack.Screen name="input-mode" />
      <Stack.Screen name="times" />
      <Stack.Screen name="reminders" />
    </Stack>
  );
}
