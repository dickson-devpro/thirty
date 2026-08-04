import { useCallback, useRef, useState } from "react";
import { useFocusEffect, useRouter } from "expo-router";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Swipeable } from "react-native-gesture-handler";
import { SafeAreaView } from "react-native-safe-area-context";

import { ThemedScreen } from "@/components/themed-screen";
import { ThemedText } from "@/components/themed-text";
import { maybeAdvanceDay } from "@/lib/day-advance";
import { needsPaywall } from "@/lib/gating";
import {
  daysOpenFor,
  deletePrayer,
  formatShortDate,
  formatSpan,
  getOpenPrayers,
  getTestimony,
  groupOpenByTag,
  PrayerRequest,
} from "@/lib/prayers";
import { control, HIT_SLOP, radius, space, useTheme } from "@/theme/tokens";

const UNDO_WINDOW_MS = 4000;

export default function PrayersScreen() {
  const theme = useTheme();
  const router = useRouter();
  const tabBarHeight = useBottomTabBarHeight();

  const [open, setOpen] = useState<PrayerRequest[]>([]);
  const [testimony, setTestimony] = useState<PrayerRequest[]>([]);
  const [pendingDelete, setPendingDelete] = useState<PrayerRequest | null>(null);
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const load = useCallback(async () => {
    setOpen(await getOpenPrayers());
    setTestimony(await getTestimony());

    const run = await maybeAdvanceDay();
    if (await needsPaywall(run.currentDay)) {
      router.push("/paywall");
    }
  }, [router]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const handleSwipeDelete = (item: PrayerRequest) => {
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    setPendingDelete(item);
    undoTimerRef.current = setTimeout(async () => {
      await deletePrayer(item.id);
      setPendingDelete(null);
    }, UNDO_WINDOW_MS);
  };

  const handleUndo = () => {
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    setPendingDelete(null);
  };

  // Hidden immediately on swipe, independent of whether storage has actually
  // been written to yet — the delete only lands after the undo window.
  const visibleOpen = open.filter((p) => p.id !== pendingDelete?.id);
  const visibleTestimony = testimony.filter((p) => p.id !== pendingDelete?.id);
  const groups = groupOpenByTag(visibleOpen);

  return (
    <ThemedScreen>
      <SafeAreaView style={styles.flex} edges={["top", "bottom"]}>
        <ScrollView
          contentContainerStyle={[styles.content, { paddingBottom: tabBarHeight + space.xxl }]}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <ThemedText variant="title">Prayers</ThemedText>
            <Pressable onPress={() => router.push("/prayer-add")} hitSlop={HIT_SLOP} style={styles.addLink}>
              <ThemedText variant="button" color={theme.accent}>
                Add
              </ThemedText>
            </Pressable>
          </View>

          {visibleOpen.length > 0 ? (
            <Pressable
              style={[styles.walkButton, { backgroundColor: theme.accent }]}
              onPress={() => router.push("/prayer-walk")}
            >
              <ThemedText variant="button" color={theme.accentInk}>
                Pray through your list
              </ThemedText>
            </Pressable>
          ) : null}

          <View style={styles.section}>
            <ThemedText variant="body" color={theme.muted} style={styles.sectionHeader}>
              Open
            </ThemedText>
            {groups.length === 0 ? (
              <View style={styles.emptyState}>
                <ThemedText variant="body" color={theme.muted}>
                  Nothing on your list yet. Add the first thing you&rsquo;re carrying.
                </ThemedText>
                <Pressable
                  style={[styles.button, { backgroundColor: theme.accent }]}
                  onPress={() => router.push("/prayer-add")}
                >
                  <ThemedText variant="button" color={theme.accentInk}>
                    Add your first request
                  </ThemedText>
                </Pressable>
              </View>
            ) : (
              groups.map((group) => (
                <View key={group.tag} style={styles.group}>
                  <ThemedText variant="meta">{group.label}</ThemedText>
                  {group.items.map((item) => (
                    <SwipeToDelete key={item.id} onDelete={() => handleSwipeDelete(item)}>
                      <Pressable
                        style={[styles.card, { borderColor: theme.line, backgroundColor: theme.bg }]}
                        onPress={() => router.push({ pathname: "/prayer-add", params: { id: item.id } })}
                      >
                        <ThemedText variant="body">{item.text}</ThemedText>
                        <ThemedText variant="bodySmall" color={theme.muted}>
                          Added {formatShortDate(item.createdAt)}
                        </ThemedText>
                      </Pressable>
                    </SwipeToDelete>
                  ))}
                </View>
              ))
            )}
          </View>

          {visibleTestimony.length > 0 ? (
            <View style={styles.section}>
              <ThemedText variant="body" color={theme.muted} style={styles.sectionHeader}>
                Testimony
              </ThemedText>
              {visibleTestimony.map((item) => (
                <SwipeToDelete key={item.id} onDelete={() => handleSwipeDelete(item)}>
                  <View style={[styles.card, { borderColor: theme.line, backgroundColor: theme.bg }]}>
                    <ThemedText variant="body">{item.text}</ThemedText>
                    {item.resolutionNote ? (
                      <ThemedText variant="bodySmall" color={theme.ink} style={styles.note}>
                        {item.resolutionNote}
                      </ThemedText>
                    ) : null}
                    <ThemedText variant="bodySmall" color={theme.muted}>
                      {item.status === "answered" ? "Answered" : "Changed"} · open{" "}
                      {formatSpan(daysOpenFor(item))}
                    </ThemedText>
                  </View>
                </SwipeToDelete>
              ))}
            </View>
          ) : null}
        </ScrollView>

        {pendingDelete ? (
          <View style={[styles.undoBar, { backgroundColor: theme.ink }]}>
            <ThemedText variant="body" color={theme.bg}>
              Deleted.
            </ThemedText>
            <Pressable onPress={handleUndo} hitSlop={HIT_SLOP}>
              <ThemedText variant="button" color={theme.accent}>
                Undo
              </ThemedText>
            </Pressable>
          </View>
        ) : null}
      </SafeAreaView>
    </ThemedScreen>
  );
}

function SwipeToDelete({ children, onDelete }: { children: React.ReactNode; onDelete: () => void }) {
  const theme = useTheme();

  return (
    <Swipeable
      renderRightActions={() => (
        <View style={[styles.deleteAction, { backgroundColor: theme.danger }]}>
          <ThemedText variant="button" color={theme.accentInk}>
            Delete
          </ThemedText>
        </View>
      )}
      onSwipeableOpen={onDelete}
      overshootRight={false}
    >
      {children}
    </Swipeable>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    padding: space.xl,
    gap: space.xl,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  addLink: {
    minHeight: 44,
    justifyContent: "center",
  },
  walkButton: {
    height: control.buttonHeight,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  section: {
    gap: space.sm,
  },
  sectionHeader: {
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  group: {
    gap: space.sm,
  },
  card: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.md,
    padding: space.md,
    gap: space.xs,
  },
  deleteAction: {
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: space.xl,
    borderRadius: radius.md,
    marginLeft: space.sm,
  },
  note: {
    fontStyle: "italic",
  },
  emptyState: {
    gap: space.lg,
  },
  button: {
    height: control.buttonHeight,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  undoBar: {
    position: "absolute",
    bottom: space.xxl,
    left: space.xl,
    right: space.xl,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    borderRadius: radius.md,
  },
});
