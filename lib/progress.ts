/**
 * Local progress storage.
 *
 * Everything here lives on-device (AsyncStorage) — no backend, no sync.
 * Answers are keyed by day and session slot so morning and evening are
 * tracked separately. A day only advances once both are saved.
 */

import AsyncStorage from "@react-native-async-storage/async-storage";

import { SessionSlot } from "../content";

const ANSWERS_KEY = "thirty:answers";
const CURRENT_DAY_KEY = "thirty:currentDay";

export interface Answer {
  text: string;
  savedAt: string;
}

type AnswerMap = Record<string, Answer>;

function answerKey(day: number, slot: SessionSlot): string {
  return `${day}:${slot}`;
}

async function readAnswers(): Promise<AnswerMap> {
  const raw = await AsyncStorage.getItem(ANSWERS_KEY);
  return raw ? JSON.parse(raw) : {};
}

async function writeAnswers(answers: AnswerMap): Promise<void> {
  await AsyncStorage.setItem(ANSWERS_KEY, JSON.stringify(answers));
}

export async function getAnswer(
  day: number,
  slot: SessionSlot
): Promise<Answer | undefined> {
  const answers = await readAnswers();
  return answers[answerKey(day, slot)];
}

export async function getCurrentDay(): Promise<number> {
  const raw = await AsyncStorage.getItem(CURRENT_DAY_KEY);
  return raw ? Number(raw) : 1;
}

async function setCurrentDay(day: number): Promise<void> {
  await AsyncStorage.setItem(CURRENT_DAY_KEY, String(day));
}

/**
 * Save an answer for a day/slot. This marks that session complete —
 * there is no separate "complete" step. If this was the last of the
 * two sessions for the current day, currentDay advances.
 */
export async function saveAnswer(
  day: number,
  slot: SessionSlot,
  text: string
): Promise<void> {
  const answers = await readAnswers();
  answers[answerKey(day, slot)] = { text, savedAt: new Date().toISOString() };
  await writeAnswers(answers);

  const otherSlot: SessionSlot = slot === "morning" ? "evening" : "morning";
  const bothDone = Boolean(answers[answerKey(day, otherSlot)]);

  const currentDay = await getCurrentDay();
  if (bothDone && day === currentDay) {
    await setCurrentDay(day + 1);
  }
}
