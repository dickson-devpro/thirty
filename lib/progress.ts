/**
 * Local progress storage.
 *
 * Everything here lives on-device (AsyncStorage) — no backend, no sync.
 * Answers are keyed by day and session slot so morning and evening are
 * tracked separately. A day only advances once both are saved.
 *
 * The streak is never stored as an incremental counter that drifts from
 * the answers themselves — recalculateStreak() rebuilds it from the
 * saved answers every time, so it can't get out of sync with reality.
 */

import AsyncStorage from "@react-native-async-storage/async-storage";

import { SessionSlot } from "../content";

const ANSWERS_KEY = "thirty:answers";
const PROGRESS_KEY = "thirty:progress";

const GRACE_DAYS_PER_MONTH = 2;

/** A session can have text, voice, or both — but at least one, once saved. */
export interface Answer {
  text?: string;
  audioUri?: string;
  savedAt: string;
}

export interface Progress {
  currentDay: number;
  streakDays: number;
  /** YYYY-MM-DD of the last calendar day with a completed session. "" if none yet. */
  lastActiveDate: string;
  /** "YYYY-MM" -> number of grace days spent that month. */
  graceUsed: Record<string, number>;
}

export type DayStatus = "done" | "current" | "upcoming";

type AnswerMap = Record<string, Answer>;

const DEFAULT_PROGRESS: Progress = {
  currentDay: 1,
  streakDays: 0,
  lastActiveDate: "",
  graceUsed: {},
};

function answerKey(day: number, slot: SessionSlot): string {
  return `${day}:${slot}`;
}

async function readAnswers(): Promise<AnswerMap> {
  const raw = await AsyncStorage.getItem(ANSWERS_KEY);
  return raw ? JSON.parse(raw) : {};
}

async function writeAnswers(answers: AnswerMap): Promise<void> {
  await AsyncStorage.setItem(ANSWERS_KEY, JSON.stringify(answers));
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
  day: number,
  slot: SessionSlot
): Promise<Answer | undefined> {
  const answers = await readAnswers();
  return answers[answerKey(day, slot)];
}

export async function getDayAnswers(
  day: number
): Promise<Record<SessionSlot, Answer | undefined>> {
  const answers = await readAnswers();
  return {
    morning: answers[answerKey(day, "morning")],
    evening: answers[answerKey(day, "evening")],
  };
}

export async function getProgress(): Promise<Progress> {
  return readProgress();
}

/** Sorted, deduped YYYY-MM-DD dates on which any session was completed. */
export async function getActiveDates(): Promise<string[]> {
  const answers = await readAnswers();
  return Array.from(
    new Set(Object.values(answers).map((a) => toDateStr(new Date(a.savedAt))))
  ).sort();
}

export function getDayStatus(day: number, progress: Progress): DayStatus {
  if (day < progress.currentDay) return "done";
  if (day === progress.currentDay) return "current";
  return "upcoming";
}

/** null if never active yet (no gap to speak of). */
export function daysSinceLastActive(progress: Progress): number | null {
  if (!progress.lastActiveDate) return null;
  return daysBetween(progress.lastActiveDate, todayDateStr());
}

/**
 * Rebuild streakDays, lastActiveDate and graceUsed from the saved answers.
 * A calendar day counts if either session that day was completed.
 * Consecutive active days extend the streak; a single skipped day is
 * bridged by a grace day (max 2 per calendar month); anything wider
 * breaks the chain and this active day starts a new one. This is a
 * silent recalculation — it never surfaces as an alert.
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
 * Save part of an answer for a day/slot (text and/or audio) and mark
 * that session complete — there is no separate "complete" step. If this
 * was the last of the two sessions for the current day, currentDay
 * advances. Returns the freshly recalculated progress so callers don't
 * need a second read.
 */
async function saveSessionAnswer(
  day: number,
  slot: SessionSlot,
  patch: Partial<Pick<Answer, "text" | "audioUri">>
): Promise<Progress> {
  const answers = await readAnswers();
  const key = answerKey(day, slot);
  answers[key] = { ...answers[key], ...patch, savedAt: new Date().toISOString() };
  await writeAnswers(answers);

  const otherSlot: SessionSlot = slot === "morning" ? "evening" : "morning";
  const bothDone = Boolean(answers[answerKey(day, otherSlot)]);

  const progress = await readProgress();
  if (bothDone && day === progress.currentDay) {
    await writeProgress({ ...progress, currentDay: day + 1 });
  }

  return recalculateStreak();
}

export async function saveTextAnswer(
  day: number,
  slot: SessionSlot,
  text: string
): Promise<Progress> {
  return saveSessionAnswer(day, slot, { text });
}

export async function saveVoiceAnswer(
  day: number,
  slot: SessionSlot,
  audioUri: string
): Promise<Progress> {
  return saveSessionAnswer(day, slot, { audioUri });
}

/**
 * Remove the recording from a saved answer (the file itself is deleted
 * separately, by the caller, via lib/recordings.ts). The record itself
 * is kept — even if that leaves it with neither text nor audio — so a
 * completed session stays completed; deleting old audio should never
 * un-advance currentDay or shrink a past streak.
 */
export async function clearAudioAnswer(day: number, slot: SessionSlot): Promise<void> {
  const answers = await readAnswers();
  const key = answerKey(day, slot);
  const existing = answers[key];
  if (!existing?.audioUri) return;

  const { audioUri: _audioUri, ...rest } = existing;
  answers[key] = rest;
  await writeAnswers(answers);
}
