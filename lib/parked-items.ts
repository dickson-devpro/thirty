/**
 * "Distracted?" — a place to drop whatever pulled your attention
 * mid-session without losing your place. Items are scoped to the exact
 * session they were parked in (run + unit + slot) and surfaced back on
 * that session's Done step, same as any other on-device data.
 */

import AsyncStorage from "@react-native-async-storage/async-storage";

import { SessionSlot } from "../content";

const PARKED_KEY = "thirty:parkedItems";

export interface ParkedItem {
  id: string;
  text: string;
  createdAt: string;
}

type ParkedMap = Record<string, ParkedItem[]>;

function parkedKey(runId: string, unit: number | string, slot: SessionSlot): string {
  return `${runId}:${unit}:${slot}`;
}

async function readParked(): Promise<ParkedMap> {
  const raw = await AsyncStorage.getItem(PARKED_KEY);
  return raw ? JSON.parse(raw) : {};
}

async function writeParked(map: ParkedMap): Promise<void> {
  await AsyncStorage.setItem(PARKED_KEY, JSON.stringify(map));
}

export async function getParkedItems(
  runId: string,
  unit: number | string,
  slot: SessionSlot
): Promise<ParkedItem[]> {
  const map = await readParked();
  return map[parkedKey(runId, unit, slot)] ?? [];
}

export async function addParkedItem(
  runId: string,
  unit: number | string,
  slot: SessionSlot,
  text: string
): Promise<void> {
  const map = await readParked();
  const key = parkedKey(runId, unit, slot);
  const item: ParkedItem = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    text: text.trim(),
    createdAt: new Date().toISOString(),
  };
  map[key] = [...(map[key] ?? []), item];
  await writeParked(map);
}
