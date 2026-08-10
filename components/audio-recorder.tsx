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
    onSaved: (uri: string) => void;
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
  const recordingRef = useRef<Audio.Recording | null>(null);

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
  }, [status, countdown]);

  useEffect(() => {
    if (status !== "recording") return;
    const timer = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(timer);
  }, [status]);

  const beginRecording = async () => {
    setStatus("recording");
    setElapsed(0);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    recordingRef.current = await startRecording();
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

  const handleStop = async (): Promise<string | undefined> => {
    const recording = recordingRef.current;
    if (!recording) return undefined;
    setStatus("saving");
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const uri = await stopRecording(recording, runId, unit, slot);
    recordingRef.current = null;
    setElapsed(0);
    setStatus("idle");
    onSaved(uri);
    return uri;
  };

  useImperativeHandle(ref, () => ({ stop: handleStop }));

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
        <Pressable style={[styles.stopButton, { backgroundColor: theme.danger }]} onPress={handleStop}>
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
          : "We'll ask to use your mic. Recordings stay on this device."}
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
