/**
 * Full erase, for Settings > Delete everything. Nothing here ever
 * leaves the device on its own — see lib/export.ts for the readable
 * export offered alongside it.
 */

import AsyncStorage from "@react-native-async-storage/async-storage";
import { Directory, Paths } from "expo-file-system";

// Kept in sync with the storage keys owned by lib/progress.ts, lib/runs.ts,
// lib/prayers.ts, lib/redo.ts and lib/settings.ts. Read by literal key
// name (not imported) to avoid a circular dependency between this file
// and theirs.
export const DATA_KEYS = [
  "thirty:answers",
  "thirty:progress",
  "thirty:eveningEntries",
  "thirty:runs",
  "thirty:prayers",
  "thirty:settings",
  "thirty:parkedItems",
  "thirty:redoAttempts",
];

const recordingsDir = new Directory(Paths.document, "recordings");

export async function deleteAllData(): Promise<void> {
  await AsyncStorage.multiRemove(DATA_KEYS);
  if (recordingsDir.exists) recordingsDir.delete();
}
