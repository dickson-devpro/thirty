import { useCallback, useRef, useState } from "react";
import { useFocusEffect, useRouter } from "expo-router";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import Feather from "@expo/vector-icons/Feather";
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
  filterPrayers,
  formatLastPrayed,
  formatShortDate,
  formatSpan,
  getOpenPrayers,
  getTestimony,
  groupByPerson,
  groupByTag,
  hasAnyPerson,
  PrayerRequest,
  PrayerTag,
  sortPrayers,
  SortMode,
  splitPinned,
  tagLabel,
} from "@/lib/prayers";
import { control, HIT_SLOP, radius, space, useTheme } from "@/theme/tokens";

const UNDO_WINDOW_MS = 4000;

const SORT_OPTIONS: { id: SortMode; label: string }[] = [
  { id: "recent", label: "Recently prayed" },
  { id: "longest-unprayed", label: "Longest unprayed" },
  { id: "added", label: "Date added" },
];

type GroupMode = "tag" | "person";

export default function PrayersScreen() {
  const theme = useTheme();
  const router = useRouter();
  const tabBarHeight = useBottomTabBarHeight();

  const [open, setOpen] = useState<PrayerRequest[]>([]);
  const [testimony, setTestimony] = useState<PrayerRequest[]>([]);
  const [pendingDelete, setPendingDelete] = useState<PrayerRequest | null>(null);
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [sortMode, setSortMode] = useState<SortMode>("recent");
  const [groupMode, setGroupMode] = useState<GroupMode>("tag");
  const [tagFilter, setTagFilter] = useState<PrayerTag | null>(null);
  const [personFilter, setPersonFilter] = useState<string | null>(null);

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

  const openDetail = (id: string) => router.push({ pathname: "/prayer-detail", params: { id } });

  // Hidden immediately on swipe, independent of whether storage has actually
  // been written to yet — the delete only lands after the undo window.
  const visibleOpen = open.filter((p) => p.id !== pendingDelete?.id);
  const visibleTestimony = testimony.filter((p) => p.id !== pendingDelete?.id);

  const showPersonControls = hasAnyPerson(visibleOpen);
  const availableTags = Array.from(new Set(visibleOpen.map((p) => p.tag)));
  const availablePersons = Array.from(
    new Set(visibleOpen.map((p) => p.person?.trim()).filter((p): p is string => Boolean(p)))
  ).sort((a, b) => a.localeCompare(b));

  const filtered = filterPrayers(visibleOpen, {
    tag: tagFilter ?? undefined,
    person: personFilter ?? undefined,
  });
  const { pinned, rest } = splitPinned(filtered);
  const sortedPinned = sortPrayers(pinned, sortMode);
  const groups = (groupMode === "tag" ? groupByTag(rest) : groupByPerson(rest)).map((g) => ({
    ...g,
    items: sortPrayers(g.items, sortMode),
  }));

  return (
    <ThemedScreen>
      <SafeAreaView style={styles.flex} edges={["top", "bottom"]}>
        <ScrollView
          contentContainerStyle={[styles.content, { paddingBottom: tabBarHeight + space.xxl }]}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <ThemedText variant="title" color={theme.ink}>
              Prayers
            </ThemedText>
            <Pressable onPress={() => router.push("/prayer-add")} hitSlop={HIT_SLOP} style={styles.addLink}>
              <ThemedText variant="button" color={theme.accent}>
                Add
              </ThemedText>
            </Pressable>
          </View>

          <View style={styles.section}>
            <ChipRow>
              {SORT_OPTIONS.map((option) => (
                <Chip
                  key={option.id}
                  label={option.label}
                  active={sortMode === option.id}
                  onPress={() => setSortMode(option.id)}
                />
              ))}
            </ChipRow>

            {showPersonControls ? (
              <ChipRow>
                <Chip label="By tag" active={groupMode === "tag"} onPress={() => setGroupMode("tag")} />
                <Chip label="By person" active={groupMode === "person"} onPress={() => setGroupMode("person")} />
              </ChipRow>
            ) : null}

            {availableTags.length > 1 ? (
              <ChipRow>
                <Chip label="All tags" active={tagFilter === null} onPress={() => setTagFilter(null)} />
                {availableTags.map((tag) => (
                  <Chip
                    key={tag}
                    label={tagLabel(tag)}
                    active={tagFilter === tag}
                    onPress={() => setTagFilter(tagFilter === tag ? null : tag)}
                  />
                ))}
              </ChipRow>
            ) : null}

            {availablePersons.length > 1 ? (
              <ChipRow>
                <Chip label="Everyone" active={personFilter === null} onPress={() => setPersonFilter(null)} />
                {availablePersons.map((person) => (
                  <Chip
                    key={person}
                    label={person}
                    active={personFilter === person}
                    onPress={() => setPersonFilter(personFilter === person ? null : person)}
                  />
                ))}
              </ChipRow>
            ) : null}
          </View>

          {sortedPinned.length > 0 ? (
            <View style={styles.section}>
              <ThemedText variant="body" color={theme.muted} style={styles.sectionHeader}>
                Pinned
              </ThemedText>
              <View style={styles.group}>
                {sortedPinned.map((item) => (
                  <SwipeToDelete key={item.id} onDelete={() => handleSwipeDelete(item)}>
                    <PrayerCard item={item} onPress={() => openDetail(item.id)} />
                  </SwipeToDelete>
                ))}
              </View>
            </View>
          ) : null}

          <View style={styles.section}>
            {groups.length === 0 ? (
              <View style={styles.emptyState}>
                <ThemedText variant="body" color={theme.muted}>
                  {visibleOpen.length === 0
                    ? "Nothing on your list yet. Add the first thing you’re carrying."
                    : "Nothing matches these filters."}
                </ThemedText>
                {visibleOpen.length === 0 ? (
                  <Pressable
                    style={[styles.button, { backgroundColor: theme.accent }]}
                    onPress={() => router.push("/prayer-add")}
                  >
                    <ThemedText variant="button" color={theme.accentInk}>
                      Add your first request
                    </ThemedText>
                  </Pressable>
                ) : null}
              </View>
            ) : (
              groups.map((group) => {
                const key = "tag" in group ? group.tag : group.person;
                const label = "tag" in group ? group.label : group.person;
                return (
                  <View key={key} style={styles.group}>
                    <ThemedText variant="meta">
                      {label} ({group.items.length})
                    </ThemedText>
                    {group.items.map((item) => (
                      <SwipeToDelete key={item.id} onDelete={() => handleSwipeDelete(item)}>
                        <PrayerCard item={item} onPress={() => openDetail(item.id)} />
                      </SwipeToDelete>
                    ))}
                  </View>
                );
              })
            )}
          </View>

          {visibleOpen.length > 0 ? (
            <Pressable onPress={() => router.push("/prayer-walk")} hitSlop={HIT_SLOP} style={styles.walkLink}>
              <ThemedText variant="button" color={theme.accent}>
                Pray through your list
              </ThemedText>
            </Pressable>
          ) : null}

          {visibleTestimony.length > 0 ? (
            <View style={styles.section}>
              <ThemedText variant="body" color={theme.muted} style={styles.sectionHeader}>
                Testimony
              </ThemedText>
              {visibleTestimony.map((item) => (
                <SwipeToDelete key={item.id} onDelete={() => handleSwipeDelete(item)}>
                  <Pressable
                    style={[styles.card, { borderColor: theme.line, backgroundColor: theme.bg }]}
                    onPress={() => openDetail(item.id)}
                  >
                    <ThemedText variant="body">{item.title}</ThemedText>
                    {item.resolutionNote ? (
                      <ThemedText variant="bodySmall" color={theme.ink} style={styles.note}>
                        {item.resolutionNote}
                      </ThemedText>
                    ) : null}
                    <ThemedText variant="bodySmall" color={theme.muted}>
                      {item.status === "answered" ? "Answered" : "Changed"} · open{" "}
                      {formatSpan(daysOpenFor(item))}
                    </ThemedText>
                  </Pressable>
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

function ChipRow({ children }: { children: React.ReactNode }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
      {children}
    </ScrollView>
  );
}

function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      hitSlop={HIT_SLOP}
      style={[
        styles.chip,
        { borderColor: theme.line },
        active ? { backgroundColor: theme.accent, borderColor: theme.accent } : null,
      ]}
    >
      <ThemedText variant="bodySmall" color={active ? theme.accentInk : theme.ink}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

function PrayerCard({ item, onPress }: { item: PrayerRequest; onPress: () => void }) {
  const theme = useTheme();
  const metaParts = [tagLabel(item.tag)];
  if (item.person) metaParts.push(item.person);
  metaParts.push(formatLastPrayed(item.lastAskedAt));

  return (
    <Pressable style={[styles.card, { borderColor: theme.line, backgroundColor: theme.bg }]} onPress={onPress}>
      <View style={styles.cardTitleRow}>
        {item.pinned ? <Feather name="star" size={14} color={theme.accent} /> : null}
        <ThemedText variant="body" style={styles.cardTitle}>
          {item.title}
        </ThemedText>
      </View>
      <ThemedText variant="bodySmall" color={theme.muted}>
        {metaParts.join(" · ")}
      </ThemedText>
    </Pressable>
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
  chipRow: {
    gap: space.sm,
  },
  chip: {
    minHeight: 36,
    justifyContent: "center",
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.pill,
    paddingHorizontal: space.md,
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
  cardTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.xs,
  },
  cardTitle: {
    flex: 1,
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
    minHeight: control.buttonHeight,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  walkLink: {
    minHeight: 44,
    justifyContent: "center",
    alignSelf: "flex-start",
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
