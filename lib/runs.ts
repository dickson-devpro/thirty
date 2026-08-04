/**
 * Run registry — makes the 30-day challenge repeatable.
 *
 * `run-1` is special: to avoid migrating any existing on-device answers
 * or recordings, it keeps using the original, unprefixed storage key
 * shapes (see lib/progress.ts and lib/recordings.ts). Only run-2 onward
 * get run-prefixed keys. This file only tracks the registry itself —
 * which run is active and what day it's on — never the answers.
 *
 * currentDay only ever moves via holdOrAdvanceDay (see lib/day-advance.ts
 * for the daily check that calls it) — never as a side effect of saving
 * an answer. A day with nothing completed repeats; content is never
 * skipped and never lost.
 */

import AsyncStorage from "@react-native-async-storage/async-storage";

import { TOTAL_DAYS } from "../content";

const RUNS_KEY = "thirty:runs";

// Kept in sync with lib/progress.ts's PROGRESS_KEY. Read by literal key
// name (not imported) purely to seed run-1's currentDay once, without
// creating a circular module dependency between runs.ts and progress.ts.
const LEGACY_PROGRESS_KEY = "thirty:progress";

export const DEFAULT_RUN_ID = "run-1";

export interface Run {
  id: string;
  startedAt: string;
  currentDay: number;
  completedAt?: string;
  acknowledgedAt?: string;
  /** YYYY-MM-DD this run's currentDay was last (re)confirmed current. */
  currentDayStartedAt?: string;
  /** Whether the "it's late — start now or tomorrow?" gate has been shown for this run's Day 1. */
  firstDayPrompted?: boolean;
  /** True if the user chose to wait for tomorrow morning. */
  firstDayDeferred?: boolean;
  /** Whether the "something you want God to do?" prompt has been shown after this run's Day 1 evening. */
  firstRequestPrompted?: boolean;
}

async function readRuns(): Promise<Run[]> {
  const raw = await AsyncStorage.getItem(RUNS_KEY);
  if (raw) return JSON.parse(raw);

  const legacyRaw = await AsyncStorage.getItem(LEGACY_PROGRESS_KEY);
  const legacyCurrentDay: number = legacyRaw ? JSON.parse(legacyRaw).currentDay ?? 1 : 1;

  const seeded: Run[] = [
    {
      id: DEFAULT_RUN_ID,
      startedAt: new Date().toISOString(),
      currentDay: legacyCurrentDay,
      completedAt: legacyCurrentDay > TOTAL_DAYS ? new Date().toISOString() : undefined,
    },
  ];
  await writeRuns(seeded);
  return seeded;
}

async function writeRuns(runs: Run[]): Promise<void> {
  await AsyncStorage.setItem(RUNS_KEY, JSON.stringify(runs));
}

export async function getRuns(): Promise<Run[]> {
  return readRuns();
}

export async function getActiveRun(): Promise<Run> {
  const runs = await readRuns();
  return runs[runs.length - 1];
}

const ABANDON_BEFORE_DAY = 5;

/**
 * Starts a fresh run. The outgoing run is archived (kept in runs[],
 * answers and all) unless it was abandoned before day 5 — a run that
 * short is dropped instead of archived, so restarting a couple of times
 * early on doesn't leave a pile of one-day runs behind. Its answers stay
 * in storage either way; only the run entry itself is dropped.
 */
export async function startNewRun(): Promise<Run> {
  const runs = await readRuns();
  const current = runs[runs.length - 1];
  const next: Run = {
    id: `run-${runs.length + 1}`,
    startedAt: new Date().toISOString(),
    currentDay: 1,
  };

  const kept = current.currentDay < ABANDON_BEFORE_DAY ? runs.slice(0, -1) : runs;
  await writeRuns([...kept, next]);
  return next;
}

async function updateRun(runId: string, patch: Partial<Run>): Promise<Run> {
  const runs = await readRuns();
  const next = runs.map((run) => (run.id === runId ? { ...run, ...patch } : run));
  await writeRuns(next);
  return next.find((run) => run.id === runId)!;
}

/** Seeds currentDayStartedAt without evaluating hold/advance — used the first time a run is seen. */
export async function setCurrentDayStartedAt(runId: string, dateStr: string): Promise<Run> {
  return updateRun(runId, { currentDayStartedAt: dateStr });
}

/**
 * The daily hold/advance decision (see lib/day-advance.ts), evaluated
 * lazily on app open at or after the user's morning time. currentDay
 * only moves forward if the day being left had at least one completed
 * session — otherwise it repeats.
 */
export async function holdOrAdvanceDay(runId: string, hadSession: boolean, dateStr: string): Promise<Run> {
  const runs = await readRuns();
  const run = runs.find((r) => r.id === runId);
  if (!run) throw new Error(`No run ${runId}`);

  if (!hadSession) {
    return updateRun(runId, { currentDayStartedAt: dateStr });
  }

  const newDay = run.currentDay + 1;
  return updateRun(runId, {
    currentDay: newDay,
    currentDayStartedAt: dateStr,
    completedAt: newDay > TOTAL_DAYS ? run.completedAt ?? new Date().toISOString() : run.completedAt,
  });
}

/** Records that the Day 1 timing gate has been resolved, and which way. */
export async function setFirstDayResolved(runId: string, deferred: boolean): Promise<Run> {
  return updateRun(runId, { firstDayPrompted: true, firstDayDeferred: deferred });
}

/** Records that the post-Day-1-evening "something you want God to do?" prompt has been shown. */
export async function setFirstRequestPrompted(runId: string): Promise<Run> {
  return updateRun(runId, { firstRequestPrompted: true });
}

export async function acknowledgeHandover(runId: string): Promise<void> {
  await updateRun(runId, { acknowledgedAt: new Date().toISOString() });
}
