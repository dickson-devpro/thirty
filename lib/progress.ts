/**
 * Local answer storage + the global streak, on-device (AsyncStorage).
 *
 * Answers are scoped by run (see lib/runs.ts) so the challenge can be
 * repeated without ever overwriting a previous run. `run-1` keeps the
 * original, unprefixed key shape so existing on-device data needs no
 * migration; run-2 onward get run-prefixed keys.
 *
 * The `unit` a session is keyed on is either a challenge day number
 * (1-30) or, in evergreen mode, a synthetic string like
 * `evergreen:2026-08-30` — both live in the same flat store. The streak
 * is deliberately global and unaware of runs or modes: recalculateStreak
 * just scans every saved answer's `savedAt`, so a day counts as active
 * whether it came from a challenge day, a repeat run, or an evergreen
 * day. Evening entries (see below) are folded into the same date set.
 */

import AsyncStorage from "@react-native-async-storage/async-storage";

import { SessionSlot } from "../content";
import { DEFAULT_RUN_ID } from "./runs";

const ANSWERS_KEY = "thirty:answers";
const PROGRESS_KEY = "thirty:progress";
const EVENING_ENTRIES_KEY = "thirty:eveningEntries";

const GRACE_DAYS_PER_MONTH = 2;

/** Fixed clock cutover for the morning/evening theme (see theme/tokens.ts) — not the user's own reminder times. */
const EVENING_STARTS_AT = 17;

export function currentSlot(): SessionSlot {
  return new Date().getHours() >= EVENING_STARTS_AT ? "evening" : "morning";
}

/** A session can have text, voice, or both — but at least one, once saved. */
export interface Answer {
  text?: string;
  audioUri?: string;
  savedAt: string;
}

export interface Progress {
  streakDays: number;
  /** YYYY-MM-DD of the last calendar day with a completed session. "" if none yet. */
  lastActiveDate: string;
  /** "YYYY-MM" -> number of grace days spent that month. */
  graceUsed: Record<string, number>;
}

export type DayStatus = "done" | "current" | "upcoming";

type AnswerMap = Record<string, Answer>;

/** One optional field within an evening entry. */
export interface EveningField {
  text?: string;
  audioUri?: string;
}

/**
 * One evening in evergreen mode. Pause and Rest capture nothing, so
 * they aren't fields here. Thank/Look back/Release are each optional —
 * all three can be skipped. `completedAt` is set on reaching Rest,
 * written or not: silence is a legitimate evening.
 */
export interface EveningEntry {
  date: string;
  thank?: EveningField;
  review?: EveningField;
  release?: EveningField;
  completedAt?: string;
}

type EveningEntryMap = Record<string, EveningEntry>;

const DEFAULT_PROGRESS: Progress = {
  streakDays: 0,
  lastActiveDate: "",
  graceUsed: {},
};

function answerKey(runId: string, unit: number | string, slot: SessionSlot): string {
  return runId === DEFAULT_RUN_ID ? `${unit}:${slot}` : `${runId}:${unit}:${slot}`;
}

function eveningEntryKey(runId: string, date: string): string {
  return runId === DEFAULT_RUN_ID ? date : `${runId}:${date}`;
}

async function readAnswers(): Promise<AnswerMap> {
  const raw = await AsyncStorage.getItem(ANSWERS_KEY);
  return raw ? JSON.parse(raw) : {};
}

async function writeAnswers(answers: AnswerMap): Promise<void> {
  await AsyncStorage.setItem(ANSWERS_KEY, JSON.stringify(answers));
}

async function readEveningEntries(): Promise<EveningEntryMap> {
  const raw = await AsyncStorage.getItem(EVENING_ENTRIES_KEY);
  return raw ? JSON.parse(raw) : {};
}

async function writeEveningEntries(entries: EveningEntryMap): Promise<void> {
  await AsyncStorage.setItem(EVENING_ENTRIES_KEY, JSON.stringify(entries));
}

async function readProgress(): Promise<Progress> {
  const raw = await AsyncStorage.getItem(PROGRESS_KEY);
  return raw ? { ...DEFAULT_PROGRESS, ...JSON.parse(raw) } : { ...DEFAULT_PROGRESS };
}

async function writeProgress(progress: Progress): Promise<void> {
  await AsyncStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
}

function toDateStr(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function todayDateStr(): string {
  return toDateStr(new Date());
}

function monthOf(dateStr: string): string {
  return dateStr.slice(0, 7);
}

/** Days between two YYYY-MM-DD strings, done in UTC so DST can't shift the count. */
function daysBetween(a: string, b: string): number {
  const [ay, am, ad] = a.split("-").map(Number);
  const [by, bm, bd] = b.split("-").map(Number);
  return Math.round(
    (Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / 86_400_000
  );
}

export function addDays(dateStr: string, n: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}-${String(
    dt.getUTCDate()
  ).padStart(2, "0")}`;
}

export async function getAnswer(
  runId: string,
  unit: number | string,
  slot: SessionSlot
): Promise<Answer | undefined> {
  const answers = await readAnswers();
  return answers[answerKey(runId, unit, slot)];
}

export async function getDayAnswers(
  runId: string,
  day: number
): Promise<Record<SessionSlot, Answer | undefined>> {
  const answers = await readAnswers();
  return {
    morning: answers[answerKey(runId, day, "morning")],
    evening: answers[answerKey(runId, day, "evening")],
  };
}

export async function getProgress(): Promise<Progress> {
  return readProgress();
}

export async function getEveningEntry(
  runId: string,
  date: string
): Promise<EveningEntry | undefined> {
  const entries = await readEveningEntries();
  return entries[eveningEntryKey(runId, date)];
}

/** Merges a single field into that date's evening entry. Creates the entry if needed. No validation. */
export async function saveEveningField(
  runId: string,
  date: string,
  field: "thank" | "review" | "release",
  value: EveningField
): Promise<void> {
  const entries = await readEveningEntries();
  const key = eveningEntryKey(runId, date);
  const existing = entries[key] ?? { date };
  entries[key] = { ...existing, [field]: value };
  await writeEveningEntries(entries);
}

/** Marks the evening done on reaching Rest — with or without anything written. */
export async function completeEvening(runId: string, date: string): Promise<void> {
  const entries = await readEveningEntries();
  const key = eveningEntryKey(runId, date);
  const existing = entries[key] ?? { date };
  entries[key] = { ...existing, completedAt: new Date().toISOString() };
  await writeEveningEntries(entries);
}

/** Sorted, deduped YYYY-MM-DD dates on which any session was completed, across every run and mode. */
export async function getActiveDates(): Promise<string[]> {
  const answers = await readAnswers();
  const eveningEntries = await readEveningEntries();

  const fromAnswers = Object.values(answers).map((a) => toDateStr(new Date(a.savedAt)));
  const fromEvenings = Object.values(eveningEntries)
    .filter((e) => e.completedAt)
    .map((e) => e.date);

  return Array.from(new Set([...fromAnswers, ...fromEvenings])).sort();
}

export function getDayStatus(day: number, currentDay: number): DayStatus {
  if (day < currentDay) return "done";
  if (day === currentDay) return "current";
  return "upcoming";
}

/** null if never active yet (no gap to speak of). */
export function daysSinceLastActive(progress: Progress): number | null {
  if (!progress.lastActiveDate) return null;
  return daysBetween(progress.lastActiveDate, todayDateStr());
}

/**
 * Rebuild streakDays, lastActiveDate and graceUsed from every saved
 * answer and evening entry, across every run and mode. A calendar day
 * counts if any session that day was completed. Consecutive active days
 * extend the streak; a single skipped day is bridged by a grace day (max
 * 2 per calendar month); anything wider breaks the chain and this active
 * day starts a new one. This is a silent recalculation — it never
 * surfaces as an alert.
 */
export async function recalculateStreak(): Promise<Progress> {
  const progress = await readProgress();
  const activeDates = await getActiveDates();

  if (activeDates.length === 0) {
    const next: Progress = { ...progress, streakDays: 0, lastActiveDate: "", graceUsed: {} };
    await writeProgress(next);
    return next;
  }

  let streak = 1;
  const graceUsed: Record<string, number> = {};

  for (let i = 1; i < activeDates.length; i++) {
    const prev = activeDates[i - 1];
    const cur = activeDates[i];
    const gap = daysBetween(prev, cur);

    if (gap === 1) {
      streak += 1;
      continue;
    }

    if (gap === 2) {
      const missedMonth = monthOf(addDays(prev, 1));
      const used = graceUsed[missedMonth] ?? 0;
      if (used < GRACE_DAYS_PER_MONTH) {
        graceUsed[missedMonth] = used + 1;
        streak += 1;
        continue;
      }
    }

    // Gap too wide, or grace already spent this month: chain breaks here.
    streak = 1;
  }

  const next: Progress = {
    ...progress,
    streakDays: streak,
    lastActiveDate: activeDates[activeDates.length - 1],
    graceUsed,
  };
  await writeProgress(next);
  return next;
}

/**
 * Save part of an answer for a run/unit/slot (text and/or audio) and
 * mark that session complete — there is no separate "complete" step.
 * currentDay never advances as a side effect of this; see
 * lib/day-advance.ts for the daily hold/advance check. Returns the
 * freshly recalculated streak so callers don't need a second read.
 */
async function saveSessionAnswer(
  runId: string,
  unit: number | string,
  slot: SessionSlot,
  patch: Partial<Pick<Answer, "text" | "audioUri">>
): Promise<Progress> {
  const answers = await readAnswers();
  const key = answerKey(runId, unit, slot);
  answers[key] = { ...answers[key], ...patch, savedAt: new Date().toISOString() };
  await writeAnswers(answers);

  return recalculateStreak();
}

export async function saveTextAnswer(
  runId: string,
  unit: number | string,
  slot: SessionSlot,
  text: string
): Promise<Progress> {
  return saveSessionAnswer(runId, unit, slot, { text });
}

export async function saveVoiceAnswer(
  runId: string,
  unit: number | string,
  slot: SessionSlot,
  audioUri: string
): Promise<Progress> {
  return saveSessionAnswer(runId, unit, slot, { audioUri });
}

/**
 * Marks a session complete with nothing written or recorded. An empty
 * answer is a legitimate completed session — it still counts toward the
 * streak and toward the day's hold/advance check like any other save.
 */
export async function markSessionDone(
  runId: string,
  unit: number | string,
  slot: SessionSlot
): Promise<Progress> {
  return saveSessionAnswer(runId, unit, slot, {});
}

/**
 * Remove the recording from a saved answer (the file itself is deleted
 * separately, by the caller, via lib/recordings.ts). The record itself
 * is kept — even if that leaves it with neither text nor audio — so a
 * completed session stays completed; deleting old audio should never
 * un-advance a run or shrink a past streak.
 */
export async function clearAudioAnswer(
  runId: string,
  unit: number | string,
  slot: SessionSlot
): Promise<void> {
  const answers = await readAnswers();
  const key = answerKey(runId, unit, slot);
  const existing = answers[key];
  if (!existing?.audioUri) return;

  const { audioUri: _audioUri, ...rest } = existing;
  answers[key] = rest;
  await writeAnswers(answers);
}

/** Remove the written text from a saved answer. Same keep-the-record rule as clearAudioAnswer. */
export async function clearTextAnswer(
  runId: string,
  unit: number | string,
  slot: SessionSlot
): Promise<void> {
  const answers = await readAnswers();
  const key = answerKey(runId, unit, slot);
  const existing = answers[key];
  if (!existing?.text) return;

  const { text: _text, ...rest } = existing;
  answers[key] = rest;
  await writeAnswers(answers);
}

/**
 * Recap editing — changes an already-saved answer's content without
 * touching `savedAt`. Unlike saveTextAnswer/saveVoiceAnswer (which stamp
 * the moment a session was actually completed, for streak purposes),
 * these are for correcting history from the Recap screen: editing a past
 * day's answer must not make that day look freshly active today. A
 * no-op if the session was never completed — editing isn't how a new
 * session gets started.
 */
export async function editAnswerText(
  runId: string,
  unit: number | string,
  slot: SessionSlot,
  text: string
): Promise<void> {
  const answers = await readAnswers();
  const key = answerKey(runId, unit, slot);
  if (!answers[key]) return;
  answers[key] = { ...answers[key], text };
  await writeAnswers(answers);
}

export async function editAnswerAudio(
  runId: string,
  unit: number | string,
  slot: SessionSlot,
  audioUri: string
): Promise<void> {
  const answers = await readAnswers();
  const key = answerKey(runId, unit, slot);
  if (!answers[key]) return;
  answers[key] = { ...answers[key], audioUri };
  await writeAnswers(answers);
}
