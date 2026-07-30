/**
 * Run registry — makes the 30-day challenge repeatable.
 *
 * `run-1` is special: to avoid migrating any existing on-device answers
 * or recordings, it keeps using the original, unprefixed storage key
 * shapes (see lib/progress.ts and lib/recordings.ts). Only run-2 onward
 * get run-prefixed keys. This file only tracks the registry itself —
 * which run is active and what day it's on — never the answers.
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

export async function startNewRun(): Promise<Run> {
  const runs = await readRuns();
  const next: Run = {
    id: `run-${runs.length + 1}`,
    startedAt: new Date().toISOString(),
    currentDay: 1,
  };
  await writeRuns([...runs, next]);
  return next;
}

/** Bumps a run's currentDay to day+1 if it's still on `day`. Stamps completedAt on crossing TOTAL_DAYS. */
export async function advanceIfCurrent(runId: string, day: number): Promise<void> {
  const runs = await readRuns();
  const next = runs.map((run) => {
    if (run.id !== runId || run.currentDay !== day) return run;
    const newDay = day + 1;
    return {
      ...run,
      currentDay: newDay,
      completedAt: newDay > TOTAL_DAYS ? run.completedAt ?? new Date().toISOString() : run.completedAt,
    };
  });
  await writeRuns(next);
}

export async function acknowledgeHandover(runId: string): Promise<void> {
  const runs = await readRuns();
  const next = runs.map((run) =>
    run.id === runId ? { ...run, acknowledgedAt: new Date().toISOString() } : run
  );
  await writeRuns(next);
}
