/**
 * Notification and input settings, stored on-device alongside progress.
 */

import AsyncStorage from "@react-native-async-storage/async-storage";

const SETTINGS_KEY = "thirty:settings";

export type InputMode = "text" | "voice";

/** One movement in a user's own evergreen rule, e.g. { name: "Gratitude", durationSeconds: 300 }. */
export interface RuleMovement {
  name: string;
  durationSeconds: number;
}

export interface Settings {
  /** "HH:mm", 24-hour, local time. */
  morningTime: string;
  eveningTime: string;
  notificationsEnabled: boolean;
  /** Last choice between typing and recording, remembered across sessions. */
  inputMode: InputMode;
  /** The user's own template, built on Day 30. Undefined until then. */
  myRule?: RuleMovement[];
  /** Which milestone-day export nudge cards (8, 16, 31 — i.e. "just finished 7/15/30") have already been shown, so each shows exactly once. */
  exportPromptsShown: number[];
}

const DEFAULT_SETTINGS: Settings = {
  morningTime: "07:00",
  eveningTime: "21:30",
  notificationsEnabled: false,
  inputMode: "text",
  exportPromptsShown: [],
};

export async function getSettings(): Promise<Settings> {
  const raw = await AsyncStorage.getItem(SETTINGS_KEY);
  return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : { ...DEFAULT_SETTINGS };
}

export async function saveSettings(settings: Settings): Promise<void> {
  await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}
