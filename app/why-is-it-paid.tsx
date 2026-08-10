/**
 * Reachable two ways: the paywall's small "Why is this paid?" link, and
 * as what "Not now" shows before actually leaving (see handleNotNow in
 * app/paywall.tsx). Either way, Back just pops back to the paywall —
 * this screen never dismisses the flow on its own.
 */

import { useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ThemedScreen } from "@/components/themed-screen";
import { ThemedText } from "@/components/themed-text";
import { control, radius, space, useTheme } from "@/theme/tokens";

export default function WhyIsItPaidScreen() {
  const theme = useTheme();
  const router = useRouter();

  return (
    <ThemedScreen>
      <SafeAreaView style={styles.flex} edges={["top", "bottom"]}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.top}>
            <ThemedText variant="title">Why it costs something</ThemedText>

            <ThemedText variant="body">
              Unscripted Prayer is made by one person, not a company.
            </ThemedText>

            <ThemedText variant="body">
              There are no ads, and nothing you write is sold, shared or used to train
              anything — because there&rsquo;s no other way this pays for itself.
            </ThemedText>

            <ThemedText variant="body">
              What you pay covers Apple&rsquo;s fees, the tools it&rsquo;s built with, and the
              time to keep writing, fixing and adding to it. Paths for grief, waiting, and
              praying with your kids are next.
            </ThemedText>

            <ThemedText variant="body">
              If it&rsquo;s not worth it, don&rsquo;t. Day 1 is free and it stays free.
            </ThemedText>
          </View>

          <View style={styles.footer}>
            <Pressable style={[styles.button, { backgroundColor: theme.accent }]} onPress={() => router.back()}>
              <ThemedText variant="button" color={theme.accentInk}>
                Back
              </ThemedText>
            </Pressable>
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
    flexGrow: 1,
    padding: space.xl,
  },
  top: {
    gap: space.lg,
  },
  footer: {
    marginTop: "auto",
    paddingTop: space.xl,
  },
  button: {
    minHeight: control.buttonHeight,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
});
