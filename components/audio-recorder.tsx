import { useEffect, useRef, useState } from "react";
import { Audio } from "expo-av";
import { Pressable, StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { Colors } from "@/constants/theme";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { SessionSlot } from "@/content";
import { requestMicPermission, startRecording, stopRecording } from "@/lib/recordings";

type Status = "idle" | "requesting" | "counting-down" | "recording" | "saving";

function formatElapsed(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function AudioRecorder({
  day,
  slot,
  silenceSeconds,
  durationSeconds,
  onSaved,
}: {
  day: number;
  slot: SessionSlot;
  silenceSeconds?: number;
  durationSeconds?: number;
  onSaved: (uri: string) => void;
}) {
  const colorScheme = useColorScheme() ?? "light";
  const palette = Colors[colorScheme];

  const [status, setStatus] = useState<Status>("idle");
  const [countdown, setCountdown] = useState(silenceSeconds ?? 0);
  const [elapsed, setElapsed] = useState(0);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const recordingRef = useRef<Audio.Recording | null>(null);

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

  const handleStop = async () => {
    const recording = recordingRef.current;
    if (!recording) return;
    setStatus("saving");
    const uri = await stopRecording(recording, day, slot);
    recordingRef.current = null;
    setElapsed(0);
    setStatus("idle");
    onSaved(uri);
  };

  if (status === "counting-down") {
    return (
      <View style={styles.center}>
        <ThemedText style={styles.countdown}>{countdown}</ThemedText>
        <ThemedText style={[styles.helper, { color: palette.icon }]}>
          Quiet, before you speak.
        </ThemedText>
      </View>
    );
  }

  if (status === "recording") {
    return (
      <View style={styles.center}>
        <ThemedText style={styles.timer}>
          {formatElapsed(elapsed)}
          {durationSeconds ? ` / ${formatElapsed(durationSeconds)}` : ""}
        </ThemedText>
        <Pressable style={[styles.stopButton, { backgroundColor: "#c0392b" }]} onPress={handleStop}>
          <ThemedText style={styles.buttonText}>Stop</ThemedText>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.center}>
      <Pressable
        style={[styles.recordButton, { backgroundColor: palette.tint }]}
        onPress={handleStart}
        disabled={status === "requesting" || status === "saving"}
      >
        <ThemedText style={styles.buttonText}>
          {status === "saving" ? "Saving…" : "Record"}
        </ThemedText>
      </Pressable>
      <ThemedText style={[styles.helper, { color: palette.icon }]}>
        {permissionDenied
          ? "Thirty needs microphone access. Enable it in your phone's settings."
          : "We'll ask to use your mic. Recordings stay on this device."}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    alignItems: "center",
    gap: 10,
    paddingVertical: 12,
  },
  recordButton: {
    width: 88,
    height: 88,
    borderRadius: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  stopButton: {
    paddingHorizontal: 28,
    paddingVertical: 12,
    borderRadius: 8,
  },
  buttonText: {
    color: "#fff",
    fontWeight: "600",
    fontSize: 16,
  },
  countdown: {
    fontSize: 48,
    fontWeight: "600",
  },
  timer: {
    fontSize: 22,
    fontWeight: "600",
  },
  helper: {
    fontSize: 13,
    textAlign: "center",
    paddingHorizontal: 20,
  },
});
