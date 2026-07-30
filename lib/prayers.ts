/**
 * Prayer list + answered log ("Testimony"), stored locally like progress.
 *
 * Resurfacing has no notification and no separate storage field for its
 * clock — it's computed from lastAskedAt (falling back to createdAt).
 * "Still waiting" bumps lastAskedAt to now, which both resets the
 * resurfacing clock and is indistinguishable from having just prayed
 * through the list. That's fine: either way, the request was just looked
 * at again.
 */

import AsyncStorage from "@react-native-async-storage/async-storage";

const PRAYERS_KEY = "thirty:prayers";

const REVIEW_INTERVAL_DAYS = 30;

export type PrayerTag =
  | "family"
  | "work"
  | "health"
  | "others"
  | "self"
  | "long-haul";

export type PrayerStatus = "open" | "answered" | "changed";

export interface PrayerRequest {
  id: string;
  text: string;
  /** Optional voice note — text and voice are both optional, either is enough. */
  audioUri?: string;
  /** ISO datetime. */
  createdAt: string;
  tag: PrayerTag;
  status: PrayerStatus;
  /** ISO datetime. Set when moved to Testimony. */
  resolvedAt?: string;
  /** Optional one-line note, set when moved to Testimony. */
  resolutionNote?: string;
  /** ISO datetime. Set by "Pray through your list" and by resurfacing actions. */
  lastAskedAt?: string;
}

export const PRAYER_TAGS: { id: PrayerTag; label: string }[] = [
  { id: "family", label: "Family" },
  { id: "work", label: "Work" },
  { id: "health", label: "Health" },
  { id: "others", label: "Others" },
  { id: "self", label: "Self" },
  { id: "long-haul", label: "Long haul" },
];

export function tagLabel(tag: PrayerTag): string {
  return PRAYER_TAGS.find((t) => t.id === tag)?.label ?? tag;
}

async function readPrayers(): Promise<PrayerRequest[]> {
  const raw = await AsyncStorage.getItem(PRAYERS_KEY);
  return raw ? JSON.parse(raw) : [];
}

async function writePrayers(prayers: PrayerRequest[]): Promise<void> {
  await AsyncStorage.setItem(PRAYERS_KEY, JSON.stringify(prayers));
}

function makeId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Generated up front so a voice note can be recorded against it before the first save. */
export function createPrayerId(): string {
  return makeId();
}

function daysSince(iso: string): number {
  return Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
}

export async function getPrayers(): Promise<PrayerRequest[]> {
  return readPrayers();
}

export async function getOpenPrayers(): Promise<PrayerRequest[]> {
  const prayers = await readPrayers();
  return prayers.filter((p) => p.status === "open");
}

export async function getTestimony(): Promise<PrayerRequest[]> {
  const prayers = await readPrayers();
  return prayers
    .filter((p) => p.status !== "open")
    .sort(
      (a, b) =>
        new Date(b.resolvedAt ?? b.createdAt).getTime() -
        new Date(a.resolvedAt ?? a.createdAt).getTime()
    );
}

/** Open requests grouped by tag (only tags with at least one request), newest first within a group. */
export function groupOpenByTag(
  prayers: PrayerRequest[]
): { tag: PrayerTag; label: string; items: PrayerRequest[] }[] {
  return PRAYER_TAGS.map(({ id, label }) => ({
    tag: id,
    label,
    items: prayers
      .filter((p) => p.tag === id)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
  })).filter((group) => group.items.length > 0);
}

/** How many whole days a resolved request was open for, from createdAt to resolvedAt. */
export function daysOpenFor(prayer: PrayerRequest): number {
  if (!prayer.resolvedAt) return 0;
  return Math.floor(
    (new Date(prayer.resolvedAt).getTime() - new Date(prayer.createdAt).getTime()) / 86_400_000
  );
}

export function formatShortDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

/** A plain-language span, e.g. "3 days", "2 weeks", "4 months". */
export function formatSpan(days: number): string {
  if (days <= 0) return "same day";
  if (days === 1) return "1 day";
  if (days < 14) return `${days} days`;
  if (days < 60) return `${Math.round(days / 7)} weeks`;
  return `${Math.round(days / 30)} months`;
}

export async function addPrayer(
  text: string,
  tag: PrayerTag,
  options?: { id?: string; audioUri?: string }
): Promise<PrayerRequest> {
  const prayers = await readPrayers();
  const prayer: PrayerRequest = {
    id: options?.id ?? makeId(),
    text: text.trim(),
    audioUri: options?.audioUri,
    createdAt: new Date().toISOString(),
    tag,
    status: "open",
  };
  await writePrayers([...prayers, prayer]);
  return prayer;
}

export async function editPrayer(
  id: string,
  patch: Partial<Pick<PrayerRequest, "text" | "tag" | "audioUri">>
): Promise<void> {
  const prayers = await readPrayers();
  const next = prayers.map((p) => (p.id === id ? { ...p, ...patch } : p));
  await writePrayers(next);
}

export async function deletePrayer(id: string): Promise<void> {
  const prayers = await readPrayers();
  await writePrayers(prayers.filter((p) => p.id !== id));
}

/** Used by "Pray through your list" as each card is shown. */
export async function markAsked(id: string): Promise<void> {
  const prayers = await readPrayers();
  const next = prayers.map((p) =>
    p.id === id ? { ...p, lastAskedAt: new Date().toISOString() } : p
  );
  await writePrayers(next);
}

/** "Still waiting" on a resurfaced request: resets the 30-day clock, stays open. */
export async function markStillWaiting(id: string): Promise<void> {
  return markAsked(id);
}

/** "Answered" or "Changed" on a resurfaced (or any open) request: moves it to Testimony. */
export async function resolvePrayer(
  id: string,
  status: Extract<PrayerStatus, "answered" | "changed">,
  resolutionNote?: string
): Promise<void> {
  const prayers = await readPrayers();
  const next = prayers.map((p) =>
    p.id === id
      ? {
          ...p,
          status,
          resolvedAt: new Date().toISOString(),
          resolutionNote: resolutionNote?.trim() || undefined,
        }
      : p
  );
  await writePrayers(next);
}

function isFlagged(p: PrayerRequest): boolean {
  const anchor = p.lastAskedAt ?? p.createdAt;
  return daysSince(anchor) >= REVIEW_INTERVAL_DAYS;
}

/**
 * Open requests due for in-app resurfacing (30 days since created, or
 * since last asked/reviewed), oldest anchor first. The Today screen shows
 * these one at a time.
 */
export async function getFlaggedForReview(): Promise<PrayerRequest[]> {
  const prayers = await readPrayers();
  return prayers
    .filter((p) => p.status === "open" && isFlagged(p))
    .sort(
      (a, b) =>
        new Date(a.lastAskedAt ?? a.createdAt).getTime() -
        new Date(b.lastAskedAt ?? b.createdAt).getTime()
    );
}
