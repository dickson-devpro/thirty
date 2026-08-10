/**
 * Presented modally: on opening Day 2, and on Roadmap or Prayers access
 * once Day 1 is complete (see lib/gating.ts's needsPaywall, called from
 * the three tab screens). Day 1 itself never shows a price anywhere.
 *
 * Copy is docs/onboarding-and-paywall.md's Paywall section, verbatim,
 * except every price and the trial length come from the real RevenueCat
 * product — never typed in here.
 */

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "expo-router";
import * as Linking from "expo-linking";
import Feather from "@expo/vector-icons/Feather";
import { PACKAGE_TYPE } from "react-native-purchases";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ThemedScreen } from "@/components/themed-screen";
import { ThemedText } from "@/components/themed-text";
import { PRIVACY_URL, TERMS_URL } from "@/lib/links";
import {
  getPlans,
  isSubscribed,
  monthlyEquivalentPriceString,
  Plan,
  purchase,
  restore,
} from "@/lib/purchases";
import { control, HIT_SLOP, radius, space, useTheme } from "@/theme/tokens";

function planLabel(plan: Plan): string {
  if (plan.rcPackage.packageType === PACKAGE_TYPE.ANNUAL) return "Yearly";
  if (plan.rcPackage.packageType === PACKAGE_TYPE.MONTHLY) return "Monthly";
  return plan.rcPackage.product.title;
}

function orderPlans(plans: Plan[]): Plan[] {
  return [...plans].sort((a, b) => {
    if (a.rcPackage.packageType === PACKAGE_TYPE.ANNUAL) return -1;
    if (b.rcPackage.packageType === PACKAGE_TYPE.ANNUAL) return 1;
    return 0;
  });
}

const VALUE_LINES = [
  "All 30 days, morning and evening",
  "Write or speak your prayers",
  "Prayer list, answered log and journal",
  "Everything stays on your phone",
];

export default function PaywallScreen() {
  const theme = useTheme();
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);
  const [purchasing, setPurchasing] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadPlans = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    const fetched = await getPlans();
    if (fetched.length === 0) {
      setLoadError(true);
      setLoading(false);
      return;
    }
    setPlans(fetched);
    const defaultPlan = fetched.find((p) => p.rcPackage.packageType === PACKAGE_TYPE.ANNUAL) ?? fetched[0];
    setSelectedPlanId(defaultPlan.id);
    setLoading(false);
  }, []);

  useEffect(() => {
    isSubscribed().then((subscribed) => {
      if (subscribed) {
        router.replace("/");
        return;
      }
      loadPlans();
    });
  }, [loadPlans, router]);

  const selectedPlan = plans.find((p) => p.id === selectedPlanId) ?? null;

  const handleNotNow = () => router.push("/why-is-it-paid");

  const handlePurchase = async () => {
    if (!selectedPlan || purchasing || restoring) return;
    setErrorMessage(null);
    setPurchasing(true);
    const result = await purchase(selectedPlan);
    setPurchasing(false);

    if (result.status === "success" || result.status === "already_subscribed") {
      router.replace("/");
    } else if (result.status === "error") {
      setErrorMessage(result.message);
    }
  };

  const handleRestore = async () => {
    if (purchasing || restoring) return;
    setErrorMessage(null);
    setRestoring(true);
    const result = await restore();
    setRestoring(false);

    if (result.status === "success") {
      router.replace("/");
    } else if (result.status === "error") {
      setErrorMessage(result.message);
    }
  };

  return (
    <ThemedScreen>
      <SafeAreaView style={styles.flex} edges={["top", "bottom"]}>
        <View style={styles.topBar}>
          <Pressable onPress={handleNotNow} hitSlop={HIT_SLOP} style={styles.notNow}>
            <ThemedText variant="button" color={theme.muted}>
              Not now
            </ThemedText>
          </Pressable>
        </View>

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator color={theme.accent} />
          </View>
        ) : loadError ? (
          <View style={styles.center}>
            <ThemedText variant="body" color={theme.muted} style={styles.retryText}>
              Couldn&rsquo;t load pricing. Check your connection.
            </ThemedText>
            <Pressable style={[styles.button, { backgroundColor: theme.accent }]} onPress={loadPlans}>
              <ThemedText variant="button" color={theme.accentInk}>
                Try again
              </ThemedText>
            </Pressable>
          </View>
        ) : (
          <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            <View style={styles.top}>
              <ThemedText variant="title">Keep going.</ThemedText>
              <ThemedText variant="body" color={theme.muted}>
                You&rsquo;ve done one day. There are 29 more — and then it&rsquo;s yours for good.
              </ThemedText>

              <View style={styles.valueLines}>
                {VALUE_LINES.map((line) => (
                  <ValueLine key={line} text={line} />
                ))}
              </View>

              <View style={styles.plans}>
                {orderPlans(plans).map((plan) => {
                  const isSelected = plan.id === selectedPlanId;
                  const isAnnual = plan.rcPackage.packageType === PACKAGE_TYPE.ANNUAL;
                  return (
                    <Pressable
                      key={plan.id}
                      style={[
                        styles.plan,
                        { borderColor: theme.line },
                        isSelected ? { backgroundColor: theme.accent, borderColor: theme.accent } : null,
                      ]}
                      onPress={() => setSelectedPlanId(plan.id)}
                      hitSlop={HIT_SLOP}
                    >
                      {isAnnual ? (
                        <View style={[styles.bestValueTag, { backgroundColor: isSelected ? theme.accentInk : theme.accent }]}>
                          <ThemedText
                            variant="meta"
                            color={isSelected ? theme.accent : theme.accentInk}
                          >
                            Best value
                          </ThemedText>
                        </View>
                      ) : null}
                      <View style={styles.planRow}>
                        <ThemedText variant="button" color={isSelected ? theme.accentInk : theme.ink}>
                          {planLabel(plan)}
                        </ThemedText>
                        <ThemedText variant="button" color={isSelected ? theme.accentInk : theme.ink}>
                          {plan.priceString}
                        </ThemedText>
                      </View>
                      {isAnnual ? (
                        <ThemedText
                          variant="bodySmall"
                          color={isSelected ? theme.accentInk : theme.muted}
                        >
                          Works out at {monthlyEquivalentPriceString(plan)} a month
                        </ThemedText>
                      ) : null}
                    </Pressable>
                  );
                })}
              </View>

              {errorMessage ? (
                <ThemedText variant="bodySmall" color={theme.danger}>
                  {errorMessage}
                </ThemedText>
              ) : null}
            </View>

            <View style={styles.bottom}>
              <Pressable
                style={[styles.button, { backgroundColor: theme.accent }, (!selectedPlan || purchasing) && styles.buttonDisabled]}
                onPress={handlePurchase}
                disabled={!selectedPlan || purchasing || restoring}
              >
                <ThemedText variant="button" color={theme.accentInk}>
                  {purchasing
                    ? "Starting…"
                    : selectedPlan && selectedPlan.trialDays > 0
                      ? `Start ${selectedPlan.trialDays} day${selectedPlan.trialDays === 1 ? "" : "s"} free`
                      : "Subscribe"}
                </ThemedText>
              </Pressable>

              {selectedPlan ? (
                <ThemedText variant="bodySmall" color={theme.muted} style={styles.finePrint}>
                  {selectedPlan.trialDays > 0 ? `${selectedPlan.trialDays} days free. ` : ""}
                  Cancel any time — we&rsquo;ll remind you the day before it ends.
                </ThemedText>
              ) : null}

              <View style={styles.links}>
                <Pressable onPress={() => router.push("/why-is-it-paid")} hitSlop={HIT_SLOP}>
                  <ThemedText variant="bodySmall" color={theme.muted}>
                    Why is this paid?
                  </ThemedText>
                </Pressable>
                <Pressable onPress={handleRestore} hitSlop={HIT_SLOP} disabled={restoring}>
                  <ThemedText variant="bodySmall" color={theme.muted}>
                    {restoring ? "Restoring…" : "Restore purchases"}
                  </ThemedText>
                </Pressable>
                <Pressable onPress={() => Linking.openURL(TERMS_URL)} hitSlop={HIT_SLOP}>
                  <ThemedText variant="bodySmall" color={theme.muted}>
                    Terms
                  </ThemedText>
                </Pressable>
                <Pressable onPress={() => Linking.openURL(PRIVACY_URL)} hitSlop={HIT_SLOP}>
                  <ThemedText variant="bodySmall" color={theme.muted}>
                    Privacy
                  </ThemedText>
                </Pressable>
              </View>
            </View>
          </ScrollView>
        )}
      </SafeAreaView>
    </ThemedScreen>
  );
}

function ValueLine({ text }: { text: string }) {
  const theme = useTheme();
  return (
    <View style={styles.valueLine}>
      <Feather name="check" size={16} color={theme.accent} />
      <ThemedText variant="bodySmall">{text}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  topBar: {
    flexDirection: "row",
    justifyContent: "flex-end",
    paddingHorizontal: space.lg,
  },
  notNow: {
    minHeight: 44,
    justifyContent: "center",
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: space.lg,
    paddingHorizontal: space.xl,
  },
  retryText: {
    textAlign: "center",
  },
  content: {
    flexGrow: 1,
    padding: space.xl,
  },
  top: {
    gap: space.lg,
  },
  valueLines: {
    gap: space.sm,
  },
  valueLine: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
  },
  plans: {
    gap: space.md,
    marginTop: space.md,
  },
  bestValueTag: {
    alignSelf: "flex-start",
    borderRadius: radius.pill,
    paddingHorizontal: space.sm,
    paddingVertical: space.xs / 2,
    marginBottom: space.xs,
  },
  plan: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.md,
    paddingVertical: space.md,
    paddingHorizontal: space.lg,
    gap: space.xs,
  },
  planRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  bottom: {
    marginTop: "auto",
    paddingTop: space.xl,
    gap: space.md,
  },
  button: {
    minHeight: control.buttonHeight,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  finePrint: {
    textAlign: "center",
  },
  links: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: space.lg,
    marginTop: space.sm,
  },
});
