/**
 * Evergreen question rotation. Not run-scoped — variety is about the
 * person, not which run they're on.
 *
 * Picks one question per slot per calendar day, never repeating a
 * question within 90 days, and biasing toward whichever tag has gone
 * longest unseen (or has never been seen). Because a pick made this
 * morning counts as "shown" immediately, it's automatically excluded
 * from this evening's candidates too — no separate same-day check
 * needed.
 */

import AsyncStorage from "@react-native-async-storage/async-storage";

import { SessionSlot } from "../content";
import { BankQuestion, questionBank } from "../content/evergreen";
import { addDays, todayDateStr } from "./progress";

const HISTORY_KEY = "thirty:evergreen:history";
const NO_REPEAT_DAYS = 90;

interface ShownEntry {
  id: string;
  date: string;
  slot: SessionSlot;
}

async function readHistory(): Promise<ShownEntry[]> {
  const raw = await AsyncStorage.getItem(HISTORY_KEY);
  return raw ? JSON.parse(raw) : [];
}

async function writeHistory(history: ShownEntry[]): Promise<void> {
  await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(history));
}

function lastSeenByTag(history: ShownEntry[]): Map<string, string> {
  const map = new Map<string, string>();
  for (const entry of history) {
    const tag = questionBank.find((q) => q.id === entry.id)?.tag;
    if (!tag) continue;
    const current = map.get(tag);
    if (!current || entry.date > current) map.set(tag, entry.date);
  }
  return map;
}

function pickQuestion(history: ShownEntry[]): BankQuestion {
  const today = todayDateStr();
  const cutoff = addDays(today, -NO_REPEAT_DAYS);
  const recentIds = new Set(history.filter((e) => e.date >= cutoff).map((e) => e.id));

  let eligible = questionBank.filter((q) => !recentIds.has(q.id));
  if (eligible.length === 0) eligible = questionBank;

  const seenByTag = lastSeenByTag(history);
  let bestTags: string[] = [];
  let oldestSeen = "9999-99-99";
  for (const q of eligible) {
    const seen = seenByTag.get(q.tag) ?? "";
    if (seen < oldestSeen) {
      oldestSeen = seen;
      bestTags = [q.tag];
    } else if (seen === oldestSeen && !bestTags.includes(q.tag)) {
      bestTags.push(q.tag);
    }
  }

  const candidates = eligible.filter((q) => bestTags.includes(q.tag));
  return candidates[Math.floor(Math.random() * candidates.length)];
}

/** Today's question for a slot — stable across re-opens the same day. */
export async function getTodaysQuestion(slot: SessionSlot): Promise<BankQuestion> {
  const history = await readHistory();
  const today = todayDateStr();

  const existing = history.find((e) => e.date === today && e.slot === slot);
  if (existing) {
    const question = questionBank.find((q) => q.id === existing.id);
    if (question) return question;
  }

  const picked = pickQuestion(history);
  await writeHistory([...history, { id: picked.id, date: today, slot }]);
  return picked;
}
