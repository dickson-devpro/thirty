/**
 * Onboarding copy — screens 2, 3 and 4 of docs/onboarding-and-paywall.md.
 * Data, not code, same as content/days.ts: edits here are editorial.
 */

export interface StartingPointOption {
  id: string;
  label: string;
}

/** Screen 2 — "Where are you starting?", single select. */
export const STARTING_POINTS: StartingPointOption[] = [
  { id: "never-prayed", label: "I've never really prayed" },
  { id: "same-lines", label: "I say the same few lines" },
  { id: "run-out-of-words", label: "I pray, but I run out of words" },
  { id: "stopped", label: "I used to, and stopped" },
];

export interface HardPart {
  id: string;
  label: string;
  /** Screen 4's body when this is hardParts[0]. */
  recognitionBody: string;
  /** Day flagged on the Roadmap with "this one's for you". null if none. */
  flagDay: number | null;
}

/** Screen 3 — "What's the hard part?", multi-select, in doc order. */
export const HARD_PARTS: HardPart[] = [
  {
    id: "dont-know-what-to-say",
    label: "I don't know what to say",
    recognitionBody:
      "It's the most common answer there is. Day 1 asks for one sentence — that's the whole task. By Day 29 you'll pray for ten minutes with no prompt at all.",
    flagDay: 1,
  },
  {
    id: "nobody-listening",
    label: "It feels like nobody's listening",
    recognitionBody:
      "Day 12 is about exactly that. We won't promise you'll feel something. We'll show you what to do when you don't.",
    flagDay: 12,
  },
  {
    id: "mind-wanders",
    label: "My mind wanders",
    recognitionBody:
      "Day 4. The answer isn't concentrating harder — it's noticing where your mind went and praying about that.",
    flagDay: 4,
  },
  {
    id: "shouldnt-be-asking",
    label: "I feel like I shouldn't be asking",
    recognitionBody:
      "Day 3, and it's that early on purpose. Most people who stop praying stop because they feel unworthy to speak, not because they stopped believing.",
    flagDay: 3,
  },
  {
    id: "freeze-in-front-of-people",
    label: "I'm fine on my own, but I freeze in front of people",
    recognitionBody: "Day 27. You'll have three weeks of practice on your own first.",
    flagDay: 27,
  },
  {
    id: "start-then-stop",
    label: "I start, then stop after a few days",
    recognitionBody:
      "Missed days don't reset anything here. There's no streak to lose and no catching up to do.",
    flagDay: null,
  },
];

/** Screen 4's body for a given hardParts[0]. Falls back to "don't know what to say". */
export function getHardPart(id: string | undefined): HardPart {
  return HARD_PARTS.find((h) => h.id === id) ?? HARD_PARTS[0];
}
