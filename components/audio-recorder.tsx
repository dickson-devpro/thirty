import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { Audio } from "expo-av";
import * as Haptics from "expo-haptics";
import { Pressable, StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { requestMicPermission, startRecording, stopRecording } from "@/lib/recordings";
import { control, radius, space, useTheme } from "@/theme/tokens";

export type AudioRecorderStatus = "idle" | "requesting" | "counting-down" | "recording" | "saving";

export interface AudioRecorderHandle {
  /** Resolves with the new recording's URI, or undefined if nothing was recording. */
  stop: () => Promise<string | undefined>;
}

function formatElapsed(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export const AudioRecorder = forwardRef<
  AudioRecorderHandle,
  {
    runId: string;
    unit: number | string;
    slot: string;
    silenceSeconds?: number;
    durationSeconds?: number;
    onSaved: (uri: string) => void | Promise<void>;
    onStatusChange?: (status: AudioRecorderStatus) => void;
  }
>(function AudioRecorder(
  { runId, unit, slot, silenceSeconds, durationSeconds, onSaved, onStatusChange },
  ref
) {
  const theme = useTheme();

  const [status, setStatus] = useState<AudioRecorderStatus>("idle");
  const [countdown, setCountdown] = useState(silenceSeconds ?? 0);
  const [elapsed, setElapsed] = useState(0);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const recordingRef = useRef<Audio.Recording | null>(null);
  // Guards the manual Stop button and an auto-detected interruption from
  // both trying to finish the same recording at once.
  const finishingRef = useRef(false);
  const statusRef = useRef(status);
  statusRef.current = status;

  useEffect(() => {
    onStatusChange?.(status);
  }, [status, onStatusChange]);

  useEffect(() => {
    return () => {
      recordingRef.current?.stopAndUnloadAsync().catch(() => {});
    };
  }, []);

  useEffect(() => {
    if (status !== "counting-down") return;
    if (countdown <= 0) {
      beginRecording();
      return;
    }
    const timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, countdown]);

  /**
   * Shared by the Stop button and by an interruption detected mid-recording
   * (see handleStatusUpdate below) — either way, whatever was captured
   * gets saved rather than leaving the recorder stuck. lib/recordings.ts's
   * stopRecording() already recovers the file even if the native session
   * was already torn down; this just surfaces that to the user.
   */
  const finishRecording = async (opts?: { interrupted?: boolean }): Promise<string | undefined> => {
    const recording = recordingRef.current;
    if (!recording || finishingRef.current) return undefined;
    finishingRef.current = true;
    recordingRef.current = null;

    setStatus("saving");
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    try {
      const { uri, recovered } = await stopRecording(recording, runId, unit, slot);
      setElapsed(0);
      setErrorMessage(
        opts?.interrupted || recovered ? "Recording stopped early — we kept what you had so far." : null
      );
      setStatus("idle");
      await onSaved(uri);
      return uri;
    } catch {
      setElapsed(0);
      setErrorMessage("Something interrupted the recording. Nothing was saved that time.");
      setStatus("idle");
      return undefined;
    } finally {
      finishingRef.current = false;
    }
  };

  /** Keeps the on-screen timer synced to the real native duration, and catches an interruption the moment it happens. */
  const handleStatusUpdate = (recStatus: Audio.RecordingStatus) => {
    if (recStatus.durationMillis != null) {
      setElapsed(Math.floor(recStatus.durationMillis / 1000));
    }
    const endedOnItsOwn =
      recStatus.mediaServicesDidReset || (!recStatus.isRecording && recStatus.isDoneRecording);
    if (endedOnItsOwn && statusRef.current === "recording") {
      finishRecording({ interrupted: true });
    }
  };

  const beginRecording = async () => {
    setStatus("recording");
    setElapsed(0);
    setErrorMessage(null);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    recordingRef.current = await startRecording(handleStatusUpdate);
  };

  const handleStart = async () => {
    setStatus("requesting");
    const granted = await requestMicPermission();
    if (!granted) {
      setPermissionDenied(true);
      setStatus("idle");
      return;
    }
    setPermissionDenied(false);

    if (silenceSeconds && silenceSeconds > 0) {
      setCountdown(silenceSeconds);
      setStatus("counting-down");
    } else {
      await beginRecording();
    }
  };

  useImperativeHandle(ref, () => ({ stop: () => finishRecording() }));

  if (status === "counting-down") {
    return (
      <View style={styles.center}>
        <ThemedText variant="body" style={styles.countdown}>
          {countdown}
        </ThemedText>
        <ThemedText variant="bodySmall" color={theme.muted} style={styles.helperText}>
          Quiet, before you speak.
        </ThemedText>
      </View>
    );
  }

  if (status === "recording") {
    return (
      <View style={styles.center}>
        <ThemedText variant="body" style={styles.timer}>
          {formatElapsed(elapsed)}
          {durationSeconds ? ` / ${formatElapsed(durationSeconds)}` : ""}
        </ThemedText>
        <Pressable style={[styles.stopButton, { backgroundColor: theme.danger }]} onPress={() => finishRecording()}>
          <ThemedText variant="button" color={theme.accentInk}>
            Stop
          </ThemedText>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.center}>
      <Pressable
        style={[styles.recordButton, { backgroundColor: theme.accent }]}
        onPress={handleStart}
        disabled={status === "requesting" || status === "saving"}
      >
        <ThemedText variant="button" color={theme.accentInk} maxFontSizeMultiplier={1.3}>
          {status === "saving" ? "Saving…" : "Record"}
        </ThemedText>
      </Pressable>
      <ThemedText variant="bodySmall" color={theme.muted} style={styles.helperText}>
        {permissionDenied
          ? "Unscripted Prayer needs microphone access. Enable it in your phone's settings."
          : errorMessage ?? "We'll ask to use your mic. Recordings stay on this device."}
      </ThemedText>
    </View>
  );
});

const styles = StyleSheet.create({
  center: {
    alignItems: "center",
    gap: space.sm,
    paddingVertical: space.md,
  },
  recordButton: {
    width: control.recordButton,
    height: control.recordButton,
    borderRadius: control.recordButton / 2,
    alignItems: "center",
    justifyContent: "center",
  },
  stopButton: {
    paddingHorizontal: space.xxl,
    paddingVertical: space.md,
    borderRadius: radius.md,
    minHeight: 44,
    justifyContent: "center",
  },
  countdown: {
    fontSize: 48,
    fontWeight: "600",
  },
  timer: {
    fontSize: 22,
    fontWeight: "600",
  },
  helperText: {
    textAlign: "center",
    paddingHorizontal: space.xl,
  },
});
