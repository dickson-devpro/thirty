/**
 * Voice recordings. Files live in the app's own document directory and
 * never leave the device — no upload, no transcription, nothing analyses
 * the audio.
 */

import { Audio } from "expo-av";
import { Directory, File, Paths } from "expo-file-system";

import { getDayAnswers } from "./progress";
import { getRedoAttempts } from "./redo";
import { DEFAULT_RUN_ID, getRuns } from "./runs";

const NINETY_DAYS_MS = 90 * 24 * 60 * 60 * 1000;

const recordingsDir = new Directory(Paths.document, "recordings");

/** Day 1 and Day 29 recordings feed the Day 30 replay — never deletable. */
export function isRecordingProtected(day: number): boolean {
  return day === 1 || day === 29;
}

function ensureDir(): void {
  if (!recordingsDir.exists) {
    recordingsDir.create({ intermediates: true });
  }
}

/** run-1 keeps the original filename shape so existing recordings need no migration. */
function fileFor(runId: string, unit: number | string, slot: string): File {
  const name = runId === DEFAULT_RUN_ID ? `${unit}-${slot}.m4a` : `${runId}-${unit}-${slot}.m4a`;
  return new File(recordingsDir, name);
}

/** Loads a recording briefly just to read its length, then unloads. Used only for one-time stats. */
export async function getRecordingDurationSeconds(uri: string): Promise<number> {
  const { sound, status } = await Audio.Sound.createAsync({ uri }, { shouldPlay: false });
  const durationMillis = status.isLoaded ? status.durationMillis ?? 0 : 0;
  await sound.unloadAsync();
  return Math.round(durationMillis / 1000);
}

export async function requestMicPermission(): Promise<boolean> {
  const { status } = await Audio.requestPermissionsAsync();
  return status === "granted";
}

export async function getMicPermissionStatus(): Promise<string> {
  const { status } = await Audio.getPermissionsAsync();
  return status;
}

/**
 * `staysActiveInBackground` keeps the audio session alive if the screen
 * locks or the app backgrounds mid-recording — paired with
 * `UIBackgroundModes: ["audio"]` in app.json, which iOS also requires.
 * Without both, iOS can silently tear the session down, which is what
 * used to leave Stop unresponsive: the native recorder had already been
 * unloaded out from under us by the time the user tapped it.
 */
export async function startRecording(
  onStatusUpdate?: (status: Audio.RecordingStatus) => void
): Promise<Audio.Recording> {
  await Audio.setAudioModeAsync({
    allowsRecordingIOS: true,
    playsInSilentModeIOS: true,
    staysActiveInBackground: true,
  });
  const { recording } = await Audio.Recording.createAsync(
    Audio.RecordingOptionsPresets.HIGH_QUALITY,
    onStatusUpdate ?? null
  );
  return recording;
}

export interface StopRecordingResult {
  uri: string;
  /** True if the native session had already ended on its own (an interruption) before Stop was pressed — the file was recovered, not cleanly finalized. */
  recovered: boolean;
}

/**
 * Stops the recording and copies it into permanent storage, keyed by
 * run/day/slot. Never throws just because the native recorder was
 * already unloaded by an interruption — `getURI()` still points at
 * whatever was captured, so that's recovered instead of losing the
 * recording and leaving the caller stuck.
 */
export async function stopRecording(
  recording: Audio.Recording,
  runId: string,
  unit: number | string,
  slot: string
): Promise<StopRecordingResult> {
  let recovered = false;
  try {
    await recording.stopAndUnloadAsync();
  } catch {
    recovered = true;
  }
  try {
    await Audio.setAudioModeAsync({ allowsRecordingIOS: false });
  } catch {
    // Audio session may already be in a bad state from the same interruption — nothing to do.
  }

  const uri = recording.getURI();
  if (!uri) throw new Error("Recording produced no file");

  ensureDir();
  const source = new File(uri);
  if (!source.exists) throw new Error("Recording file is missing");
  const dest = fileFor(runId, unit, slot);
  if (dest.exists) dest.delete();
  source.copy(dest);
  return { uri: dest.uri, recovered };
}

export function deleteRecordingFile(uri: string): void {
  const file = new File(uri);
  if (file.exists) file.delete();
}

export interface StorageStats {
  count: number;
  totalBytes: number;
}

function listRecordingFiles(): File[] {
  if (!recordingsDir.exists) return [];
  return recordingsDir.list().filter((entry): entry is File => entry instanceof File);
}

export function getStorageStats(): StorageStats {
  const files = listRecordingFiles();
  return {
    count: files.length,
    totalBytes: files.reduce((sum, f) => sum + f.size, 0),
  };
}

/**
 * Every recording URI that must never be swept by age — day 1 and day 29
 * across every run, canonical answer and every redo attempt alike. Built
 * from the data (not the filename) so it stays correct regardless of
 * naming scheme.
 */
export async function getProtectedRecordingUris(): Promise<Set<string>> {
  const runs = await getRuns();
  const uris = new Set<string>();

  for (const run of runs) {
    for (const day of [1, 29]) {
      const { morning, evening } = await getDayAnswers(run.id, day);
      if (morning?.audioUri) uris.add(morning.audioUri);
      if (evening?.audioUri) uris.add(evening.audioUri);

      for (const slot of ["morning", "evening"] as const) {
        const attempts = await getRedoAttempts(run.id, day, slot);
        for (const attempt of attempts) {
          if (attempt.audioUri) uris.add(attempt.audioUri);
        }
      }
    }
  }

  return uris;
}

/** Deletes recordings older than 90 days, skipping anything protected. Returns how many were removed. */
export async function deleteRecordingsOlderThan90Days(): Promise<number> {
  const protectedUris = await getProtectedRecordingUris();
  const cutoff = Date.now() - NINETY_DAYS_MS;
  let deleted = 0;

  for (const file of listRecordingFiles()) {
    if (protectedUris.has(file.uri)) continue;
    const modified = file.modificationTime;
    if (modified !== null && modified < cutoff) {
      file.delete();
      deleted += 1;
    }
  }

  return deleted;
}
