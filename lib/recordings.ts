/**
 * Voice recordings. Files live in the app's own document directory and
 * never leave the device — no upload, no transcription, nothing analyses
 * the audio.
 */

import { Audio } from "expo-av";
import { Directory, File, Paths } from "expo-file-system";

import { DEFAULT_RUN_ID } from "./runs";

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

export async function startRecording(): Promise<Audio.Recording> {
  await Audio.setAudioModeAsync({
    allowsRecordingIOS: true,
    playsInSilentModeIOS: true,
  });
  const { recording } = await Audio.Recording.createAsync(
    Audio.RecordingOptionsPresets.HIGH_QUALITY
  );
  return recording;
}

/** Stops the recording and copies it into permanent storage, keyed by run/day/slot. */
export async function stopRecording(
  recording: Audio.Recording,
  runId: string,
  unit: number | string,
  slot: string
): Promise<string> {
  await recording.stopAndUnloadAsync();
  await Audio.setAudioModeAsync({ allowsRecordingIOS: false });

  const uri = recording.getURI();
  if (!uri) throw new Error("Recording produced no file");

  ensureDir();
  const source = new File(uri);
  const dest = fileFor(runId, unit, slot);
  if (dest.exists) dest.delete();
  source.copy(dest);
  return dest.uri;
}

export function deleteRecordingFile(uri: string): void {
  const file = new File(uri);
  if (file.exists) file.delete();
}
