/**
 * Redo attempts — "answer this again" on a past day. Kept entirely
 * separate from the canonical Answer in lib/progress.ts: a redo never
 * touches streak, day-advance, or the original answer. Every attempt is
 * kept; nothing is ever overwritten.
 */

import AsyncStorage from "@react-native-async-storage/async-storage";

import { SessionSlot } from "../content";

const REDO_KEY = "thirty:redoAttempts";

export interface RedoAttempt {
  id: string;
  text?: string;
  audioUri?: string;
  createdAt: string;
}

type RedoMap = Record<string, RedoAttempt[]>;

function redoKey(runId: string, day: number, slot: SessionSlot): string {
  return `${runId}:${day}:${slot}`;
}

async function readRedo(): Promise<RedoMap> {
  const raw = await AsyncStorage.getItem(REDO_KEY);
  return raw ? JSON.parse(raw) : {};
}

async function writeRedo(map: RedoMap): Promise<void> {
  await AsyncStorage.setItem(REDO_KEY, JSON.stringify(map));
}

function makeId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export async function getRedoAttempts(
  runId: string,
  day: number,
  slot: SessionSlot
): Promise<RedoAttempt[]> {
  const map = await readRedo();
  return map[redoKey(runId, day, slot)] ?? [];
}

/** Redo-attempt counts per day (both slots summed), for the Roadmap's attempt badge. One storage read. */
export async function getRedoCountsByDay(runId: string): Promise<Record<number, number>> {
  const map = await readRedo();
  const prefix = `${runId}:`;
  const counts: Record<number, number> = {};

  for (const [key, attempts] of Object.entries(map)) {
    if (!key.startsWith(prefix)) continue;
    const day = Number(key.slice(prefix.length).split(":")[0]);
    if (!Number.isFinite(day)) continue;
    counts[day] = (counts[day] ?? 0) + attempts.length;
  }

  return counts;
}

export async function addRedoAttempt(
  runId: string,
  day: number,
  slot: SessionSlot,
  patch: Partial<Pick<RedoAttempt, "text" | "audioUri">>
): Promise<RedoAttempt> {
  const map = await readRedo();
  const key = redoKey(runId, day, slot);
  const attempt: RedoAttempt = { id: makeId(), createdAt: new Date().toISOString(), ...patch };
  map[key] = [...(map[key] ?? []), attempt];
  await writeRedo(map);
  return attempt;
}

/** Clears a single attempt's text. The file behind audioUri, if any, is deleted by the caller. */
export async function clearRedoAttemptText(
  runId: string,
  day: number,
  slot: SessionSlot,
  attemptId: string
): Promise<void> {
  const map = await readRedo();
  const key = redoKey(runId, day, slot);
  map[key] = (map[key] ?? []).map((a) => {
    if (a.id !== attemptId) return a;
    const { text: _text, ...rest } = a;
    return rest;
  });
  await writeRedo(map);
}

/** Clears a single attempt's audioUri. The file itself is deleted by the caller. */
export async function clearRedoAttemptAudio(
  runId: string,
  day: number,
  slot: SessionSlot,
  attemptId: string
): Promise<void> {
  const map = await readRedo();
  const key = redoKey(runId, day, slot);
  map[key] = (map[key] ?? []).map((a) => {
    if (a.id !== attemptId) return a;
    const { audioUri: _audioUri, ...rest } = a;
    return rest;
  });
  await writeRedo(map);
}
