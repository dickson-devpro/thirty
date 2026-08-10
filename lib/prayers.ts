/**
 * Prayer list + answered log ("Testimony"), stored locally like progress.
 *
 * Resurfacing has no notification and no separate storage field for its
 * clock — it's computed from lastAskedAt (falling back to createdAt).
 * "Still waiting" bumps lastAskedAt to now, which both resets the
 * resurfacing clock and is indistinguishable from having just prayed
 * through the list. That's fine: either way, the request was just looked
 * at again.
 *
 * `title` used to be a single free-text `text` field. Old records are
 * read-shimmed (text -> title, notes defaulted to []) in readPrayers so
 * nothing on-device is lost — the shim is never written back until the
 * record is next saved.
 */

import AsyncStorage from "@react-native-async-storage/async-storage";

const PRAYERS_KEY = "thirty:prayers";

const REVIEW_INTERVAL_DAYS = 30;

export const MAX_PINNED = 3;

export type PrayerTag =
  | "family"
  | "work"
  | "health"
  | "others"
  | "self"
  | "long-haul";

export type PrayerStatus = "open" | "answered" | "changed";

export type SortMode = "recent" | "longest-unprayed" | "added";

export interface PrayerNote {
  id: string;
  text: string;
  /** ISO datetime. */
  date: string;
}

export interface PrayerRequest {
  id: string;
  /** Short — what the card and pray-through mode lead with. */
  title: string;
  /** Optional longer context. */
  detail?: string;
  /** Optional voice note — attaches alongside title/detail, either is enough content. */
  audioUri?: string;
  /** ISO datetime. */
  createdAt: string;
  tag: PrayerTag;
  /** Who it's for. Optional — the list groups by this when at least one request has it set. */
  person?: string;
  /** Up to MAX_PINNED open requests can be pinned to the top at once. */
  pinned?: boolean;
  /** Optional attached verse reference, e.g. "Psalm 23:1". */
  scriptureRef?: string;
  /** Append-only dated history. Never edited or removed, only added to. */
  notes: PrayerNote[];
  status: PrayerStatus;
  /** ISO datetime. Set when moved to Testimony — the date it was answered, editable at resolve time. */
  resolvedAt?: string;
  /** Optional outcome note, set when moved to Testimony. */
  resolutionNote?: string;
  /** ISO datetime. Set by "Pray through your list", "Pray for this now", and resurfacing actions. */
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

const NO_PERSON_LABEL = "No one specified";

export function tagLabel(tag: PrayerTag): string {
  return PRAYER_TAGS.find((t) => t.id === tag)?.label ?? tag;
}

/** Reads an old, pre-title record (or a current one) into today's shape. */
function normalize(raw: Partial<PrayerRequest> & { text?: string }): PrayerRequest {
  return {
    id: raw.id!,
    title: raw.title ?? raw.text ?? "",
    detail: raw.detail,
    audioUri: raw.audioUri,
    createdAt: raw.createdAt!,
    tag: raw.tag!,
    person: raw.person,
    pinned: raw.pinned,
    scriptureRef: raw.scriptureRef,
    notes: raw.notes ?? [],
    status: raw.status!,
    resolvedAt: raw.resolvedAt,
    resolutionNote: raw.resolutionNote,
    lastAskedAt: raw.lastAskedAt,
  };
}

async function readPrayers(): Promise<PrayerRequest[]> {
  const raw = await AsyncStorage.getItem(PRAYERS_KEY);
  const parsed: (Partial<PrayerRequest> & { text?: string })[] = raw ? JSON.parse(raw) : [];
  return parsed.map(normalize);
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

export async function getPrayer(id: string): Promise<PrayerRequest | undefined> {
  const prayers = await readPrayers();
  return prayers.find((p) => p.id === id);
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

/** The anchor sort/resurfacing clocks read from: when it was last prayed, or created if never. */
function anchorTime(p: PrayerRequest): number {
  return new Date(p.lastAskedAt ?? p.createdAt).getTime();
}

export function sortPrayers(prayers: PrayerRequest[], mode: SortMode): PrayerRequest[] {
  const list = [...prayers];
  if (mode === "recent") return list.sort((a, b) => anchorTime(b) - anchorTime(a));
  if (mode === "longest-unprayed") return list.sort((a, b) => anchorTime(a) - anchorTime(b));
  return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function splitPinned(prayers: PrayerRequest[]): {
  pinned: PrayerRequest[];
  rest: PrayerRequest[];
} {
  return {
    pinned: prayers.filter((p) => p.pinned),
    rest: prayers.filter((p) => !p.pinned),
  };
}

/** Requests grouped by tag (only tags with at least one request). Caller decides sort order within a group. */
export function groupByTag(
  prayers: PrayerRequest[]
): { tag: PrayerTag; label: string; items: PrayerRequest[] }[] {
  return PRAYER_TAGS.map(({ id, label }) => ({
    tag: id,
    label,
    items: prayers.filter((p) => p.tag === id),
  })).filter((group) => group.items.length > 0);
}

/** True once at least one request in the list has a person set — the signal to offer person-grouping. */
export function hasAnyPerson(prayers: PrayerRequest[]): boolean {
  return prayers.some((p) => Boolean(p.person?.trim()));
}

/** Named people first (alphabetical), then everything with no person set, if any. */
export function groupByPerson(
  prayers: PrayerRequest[]
): { person: string; items: PrayerRequest[] }[] {
  const named = new Map<string, PrayerRequest[]>();
  const unnamed: PrayerRequest[] = [];

  for (const p of prayers) {
    const person = p.person?.trim();
    if (person) {
      const arr = named.get(person) ?? [];
      arr.push(p);
      named.set(person, arr);
    } else {
      unnamed.push(p);
    }
  }

  const groups = Array.from(named.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([person, items]) => ({ person, items }));

  if (unnamed.length > 0) groups.push({ person: NO_PERSON_LABEL, items: unnamed });
  return groups;
}

export function filterPrayers(
  prayers: PrayerRequest[],
  filter: { tag?: PrayerTag; person?: string }
): PrayerRequest[] {
  return prayers.filter((p) => {
    if (filter.tag && p.tag !== filter.tag) return false;
    if (filter.person && (p.person?.trim() || NO_PERSON_LABEL) !== filter.person) return false;
    return true;
  });
}

/** Pray-through order: pinned first, then everyone else — longest-unprayed leads within each. */
export function getPrayWalkOrder(prayers: PrayerRequest[]): PrayerRequest[] {
  const { pinned, rest } = splitPinned(prayers);
  return [...sortPrayers(pinned, "longest-unprayed"), ...sortPrayers(rest, "longest-unprayed")];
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

/** "prayed today" / "prayed 3 days ago" / "not yet this week". */
export function formatLastPrayed(lastAskedAt: string | undefined): string {
  if (lastAskedAt) {
    const days = daysSince(lastAskedAt);
    if (days < 7) {
      if (days <= 0) return "prayed today";
      if (days === 1) return "prayed yesterday";
      return `prayed ${days} days ago`;
    }
  }
  return "not yet this week";
}

export async function addPrayer(
  title: string,
  tag: PrayerTag,
  options?: {
    id?: string;
    detail?: string;
    person?: string;
    audioUri?: string;
    scriptureRef?: string;
    pinned?: boolean;
  }
): Promise<PrayerRequest> {
  const prayers = await readPrayers();

  let pinned = false;
  if (options?.pinned) {
    const currentlyPinned = prayers.filter((p) => p.status === "open" && p.pinned).length;
    pinned = currentlyPinned < MAX_PINNED;
  }

  const prayer: PrayerRequest = {
    id: options?.id ?? makeId(),
    title: title.trim(),
    detail: options?.detail?.trim() || undefined,
    audioUri: options?.audioUri,
    createdAt: new Date().toISOString(),
    tag,
    person: options?.person?.trim() || undefined,
    pinned,
    scriptureRef: options?.scriptureRef?.trim() || undefined,
    notes: [],
    status: "open",
  };
  await writePrayers([...prayers, prayer]);
  return prayer;
}

export async function editPrayer(
  id: string,
  patch: Partial<Pick<PrayerRequest, "title" | "detail" | "tag" | "audioUri" | "person" | "scriptureRef">>
): Promise<void> {
  const prayers = await readPrayers();
  const next = prayers.map((p) => {
    if (p.id !== id) return p;
    return {
      ...p,
      ...patch,
      title: patch.title !== undefined ? patch.title.trim() : p.title,
      detail: patch.detail !== undefined ? patch.detail.trim() || undefined : p.detail,
      person: patch.person !== undefined ? patch.person.trim() || undefined : p.person,
      scriptureRef:
        patch.scriptureRef !== undefined ? patch.scriptureRef.trim() || undefined : p.scriptureRef,
    };
  });
  await writePrayers(next);
}

/** Returns false (a no-op) if pinning would exceed MAX_PINNED open requests. */
export async function setPinned(id: string, pinned: boolean): Promise<boolean> {
  const prayers = await readPrayers();
  if (pinned) {
    const currentlyPinned = prayers.filter((p) => p.status === "open" && p.pinned).length;
    if (currentlyPinned >= MAX_PINNED) return false;
  }
  const next = prayers.map((p) => (p.id === id ? { ...p, pinned } : p));
  await writePrayers(next);
  return true;
}

export async function deletePrayer(id: string): Promise<void> {
  const prayers = await readPrayers();
  await writePrayers(prayers.filter((p) => p.id !== id));
}

/** Appends a dated note. No-op on empty text — the history is append-only, never edited or removed. */
export async function addNote(id: string, text: string): Promise<void> {
  const trimmed = text.trim();
  if (!trimmed) return;
  const prayers = await readPrayers();
  const next = prayers.map((p) =>
    p.id === id
      ? { ...p, notes: [...p.notes, { id: makeId(), text: trimmed, date: new Date().toISOString() }] }
      : p
  );
  await writePrayers(next);
}

/** Used by "Pray through your list" and "Pray for this now" as each request is prayed for. */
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

/**
 * "Answered" or "Changed": moves a request to Testimony with its notes
 * history intact. resolvedDate is the date the user says it was actually
 * answered (defaults to now) — separate from when this save happens.
 * Un-pins on resolve; priority only means something for open requests.
 */
export async function resolvePrayer(
  id: string,
  status: Extract<PrayerStatus, "answered" | "changed">,
  resolutionNote?: string,
  resolvedDate?: string
): Promise<void> {
  const prayers = await readPrayers();
  const next = prayers.map((p) =>
    p.id === id
      ? {
          ...p,
          status,
          resolvedAt: resolvedDate ?? new Date().toISOString(),
          resolutionNote: resolutionNote?.trim() || undefined,
          pinned: false,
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
