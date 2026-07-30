/**
 * Content types + helpers.
 *
 * Everything the app teaches lives in `days.ts` as plain data.
 * Nothing in here talks to the network, the database, or the screen —
 * it just describes the shape of the content and gives you safe ways
 * to look things up.
 */

import { days } from "./days";

/** How much scaffolding a day gives. 1 = most pinned, 4 = bare. */
export type ScaffoldLevel = 1 | 2 | 3 | 4;

/** The two sessions in a day. */
export type SessionSlot = "morning" | "evening";

/**
 * One question the user is asked.
 *
 * `durationSeconds` = a suggested length for praying (the app shows a timer).
 * `silenceSeconds`  = a stretch of enforced quiet BEFORE any writing happens.
 * A day can have both: sit quietly, then answer.
 */
export interface Prompt {
  question: string;
  /** One short line under the question. Never a second question. */
  helper?: string;
  durationSeconds?: number;
  silenceSeconds?: number;
}

/** A named stretch of the challenge, e.g. "The hard things". */
export interface Block {
  id: string;
  title: string;
  /** One line shown on the roadmap screen. */
  subtitle: string;
  firstDay: number;
  lastDay: number;
}

/**
 * A single day of content. Used by the 30-day challenge AND by Paths —
 * they are the same shape, so the same screens render both.
 */
export interface ContentDay {
  day: number;
  title: string;
  blockId: string;
  level: ScaffoldLevel;
  /** The teaching. One or two sentences. Never a sermon. */
  idea: string;
  /** Reference only. Always paired with scriptureText — never shown alone. */
  scriptureRef: string;
  /** Static WEB (public domain) text for scriptureRef. Never fetched at runtime. */
  scriptureText: string;
  morning: Prompt;
  evening: Prompt;
  /** One line to carry through the day. Feeds the widget later. */
  carry?: string;
  /**
   * A sample answer for the collapsed "show me how someone else answered"
   * hatch. Present ONLY on days 1-8. If it's absent, the button can't render.
   */
  exampleAnswer?: string;
}

/** A container for a set of days: the challenge, or a Path. */
export interface Series {
  id: string;
  title: string;
  kind: "challenge" | "path";
  days: ContentDay[];
}

export const blocks: Block[] = [
  {
    id: "starting",
    title: "Starting",
    subtitle: "No password, no formula. Begin.",
    firstDay: 1,
    lastDay: 6,
  },
  {
    id: "talking",
    title: "Talking",
    subtitle: "You don't need a topic. You need a habit.",
    firstDay: 7,
    lastDay: 12,
  },
  {
    id: "hard-things",
    title: "The hard things",
    subtitle: "Bring the parts you've been editing out.",
    firstDay: 13,
    lastDay: 18,
  },
  {
    id: "asking",
    title: "Asking",
    subtitle: "Petition without embarrassment.",
    firstDay: 19,
    lastDay: 24,
  },
  {
    id: "outward",
    title: "Out loud and onward",
    subtitle: "It stops being about you, then the scaffolding comes off.",
    firstDay: 25,
    lastDay: 30,
  },
];

/** The 30-day challenge, assembled from the raw days. */
export const challenge: Series = {
  id: "challenge-30",
  title: "The 30-Day Prayer Challenge",
  kind: "challenge",
  days,
};

export const TOTAL_DAYS = days.length;

/** Get one day by its number (1-30). Returns undefined if out of range. */
export function getDay(dayNumber: number): ContentDay | undefined {
  return days.find((d) => d.day === dayNumber);
}

/** Get the block a given day belongs to. */
export function getBlockForDay(dayNumber: number): Block | undefined {
  return blocks.find(
    (b) => dayNumber >= b.firstDay && dayNumber <= b.lastDay
  );
}

/** Get the right prompt for a day and a time of day. */
export function getPrompt(
  dayNumber: number,
  slot: SessionSlot
): Prompt | undefined {
  return getDay(dayNumber)?.[slot];
}

export { days };
