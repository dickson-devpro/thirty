import { useEffect, useRef, useState } from "react";
import { Audio, AVPlaybackStatus } from "expo-av";
import Slider from "@react-native-community/slider";
import { Alert, Pressable, StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { deleteRecordingFile } from "@/lib/recordings";
import { HIT_SLOP, radius, space, useTheme } from "@/theme/tokens";

function formatMillis(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function AudioPlayer({
  uri,
  isProtected,
  onDelete,
}: {
  uri: string;
  isProtected?: boolean;
  onDelete?: () => void;
}) {
  const theme = useTheme();

  const soundRef = useRef<Audio.Sound | null>(null);
  const scrubbingRef = useRef(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const onStatus = (status: AVPlaybackStatus) => {
      if (!status.isLoaded) return;
      setIsPlaying(status.isPlaying);
      setDuration(status.durationMillis ?? 0);
      if (!scrubbingRef.current) setPosition(status.positionMillis);
      if (status.didJustFinish) setIsPlaying(false);
    };

    Audio.Sound.createAsync({ uri }, { shouldPlay: false }, onStatus).then(({ sound }) => {
      if (cancelled) {
        sound.unloadAsync();
        return;
      }
      soundRef.current = sound;
    });

    return () => {
      cancelled = true;
      soundRef.current?.unloadAsync();
      soundRef.current = null;
    };
  }, [uri]);

  const togglePlay = async () => {
    const sound = soundRef.current;
    if (!sound) return;
    if (isPlaying) {
      await sound.pauseAsync();
    } else {
      await sound.playAsync();
    }
  };

  const handleDelete = () => {
    Alert.alert("Delete this recording?", "This can't be undone.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          await soundRef.current?.unloadAsync();
          soundRef.current = null;
          deleteRecordingFile(uri);
          onDelete?.();
        },
      },
    ]);
  };

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <Pressable
          style={[styles.playButton, { backgroundColor: theme.accent }]}
          onPress={togglePlay}
          hitSlop={HIT_SLOP}
        >
          <ThemedText variant="button" color={theme.accentInk}>
            {isPlaying ? "Pause" : "Play"}
          </ThemedText>
        </Pressable>
        <ThemedText variant="bodySmall" color={theme.muted}>
          {formatMillis(position)} / {formatMillis(duration)}
        </ThemedText>
      </View>

      <Slider
        style={styles.slider}
        minimumValue={0}
        maximumValue={duration || 1}
        value={position}
        onSlidingStart={() => {
          scrubbingRef.current = true;
        }}
        onSlidingComplete={async (value) => {
          scrubbingRef.current = false;
          setPosition(value);
          await soundRef.current?.setPositionAsync(value);
        }}
        minimumTrackTintColor={theme.accent}
      />

      {isProtected ? (
        <ThemedText variant="bodySmall" color={theme.muted}>
          Kept for your Day 30 comparison.
        </ThemedText>
      ) : onDelete ? (
        <Pressable onPress={handleDelete} style={styles.deleteLink} hitSlop={HIT_SLOP}>
          <ThemedText variant="bodySmall" color={theme.muted} style={styles.deleteText}>
            Delete recording
          </ThemedText>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: space.sm,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
  },
  playButton: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: space.xl,
    paddingVertical: space.sm,
    borderRadius: radius.md,
  },
  slider: {
    width: "100%",
    height: 32,
  },
  deleteLink: {
    minHeight: 44,
    justifyContent: "center",
  },
  deleteText: {
    textDecorationLine: "underline",
  },
});
