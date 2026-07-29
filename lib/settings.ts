/**
 * Notification and input settings, stored on-device alongside progress.
 */

import AsyncStorage from "@react-native-async-storage/async-storage";

const SETTINGS_KEY = "thirty:settings";

export type InputMode = "text" | "voice";

export interface Settings {
  /** "HH:mm", 24-hour, local time. */
  morningTime: string;
  eveningTime: string;
  notificationsEnabled: boolean;
  /** Last choice between typing and recording, remembered across sessions. */
  inputMode: InputMode;
}

const DEFAULT_SETTINGS: Settings = {
  morningTime: "07:00",
  eveningTime: "21:30",
  notificationsEnabled: false,
  inputMode: "text",
};

export async function getSettings(): Promise<Settings> {
  const raw = await AsyncStorage.getItem(SETTINGS_KEY);
  return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : { ...DEFAULT_SETTINGS };
}

export async function saveSettings(settings: Settings): Promise<void> {
  await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}
