/**
 * Design tokens.
 *
 * The app has two skins that switch at EVENING_STARTS_AT, matching the
 * session change. Morning is pale and open. Evening is dark and closing.
 * Nothing else in the UI is bold — the question is the only hero.
 *
 * Never hardcode a colour or size in a screen. Import from here.
 */

import { useColorScheme } from "react-native";
import { currentSlot } from "../lib/progress";

export const palette = {
  morning: {
    bg: "#EDF0F1",
    surface: "#FFFFFF",
    ink: "#14181C",
    muted: "#616D77",
    line: "#D6DCDE",
    accent: "#3F6C5F",
    accentInk: "#FFFFFF",
    danger: "#8C4A3F",
  },
  evening: {
    bg: "#12151C",
    surface: "#1A1E26",
    ink: "#E8E6E1",
    muted: "#8A8F99",
    line: "#262B35",
    accent: "#8FA69C",
    accentInk: "#12151C",
    danger: "#C98A7E",
  },
};

export type Theme = typeof palette.morning;

/** Theme follows the time of day, not the OS setting. */
export function useTheme(): Theme {
  return currentSlot() === "morning" ? palette.morning : palette.evening;
}

export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
};

export const radius = {
  sm: 8,
  md: 12,
  lg: 20,
  pill: 999,
};

/**
 * Type roles.
 *
 * Newsreader is used ONLY for the question and screen titles.
 * Everything else is the system face — faster, native, and it keeps
 * the serif meaningful by keeping it rare.
 */
export const type = {
  question: {
    fontFamily: "Newsreader_400Regular",
    fontSize: 28,
    lineHeight: 38,
  },
  questionSmall: {
    fontFamily: "Newsreader_400Regular",
    fontSize: 22,
    lineHeight: 31,
  },
  /** The Read step's verse. Serif, but not the hero — the question is. */
  scripture: {
    fontFamily: "Newsreader_400Regular",
    fontSize: 19,
    lineHeight: 28,
  },
  title: {
    fontFamily: "Newsreader_500Medium",
    fontSize: 22,
    lineHeight: 28,
  },
  body: {
    fontSize: 16,
    lineHeight: 24,
  },
  bodySmall: {
    fontSize: 14,
    lineHeight: 21,
  },
  /** Eyebrow: DAY 14 · HONESTY · MORNING */
  meta: {
    fontSize: 11,
    lineHeight: 16,
    letterSpacing: 1.4,
    textTransform: "uppercase" as const,
  },
  button: {
    fontSize: 16,
    fontWeight: "600" as const,
  },
};

/** Minimum tappable size. Nothing interactive goes below this. */
export const HIT_SLOP = { top: 8, bottom: 8, left: 8, right: 8 };
export const MIN_TAP = 44;

/** Standard control heights. */
export const control = {
  buttonHeight: 52,
  recordButton: 76,
  inputMinHeight: 120,
};
