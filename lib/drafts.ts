/**
 * In-progress text drafts for the Pray step, saved continuously as the
 * user types — separate from lib/progress.ts's Answer store so a draft
 * never counts as a completed session or feeds the streak. A draft is
 * cleared the moment the real answer is saved (see finishSession in
 * app/session.tsx). Recordings don't need this: AudioRecorder already
 * writes the real answer the moment it stops, well before "I prayed."
 */

import AsyncStorage from "@react-native-async-storage/async-storage";

import { TOTAL_DAYS } from "../content";
import type { SessionSlot } from "../content";
import { maybeAdvanceDay } from "./day-advance";
import { isEveningUnlocked, needsPaywall } from "./gating";
import { getAnswer, todayDateStr } from "./progress";
import { DEFAULT_RUN_ID } from "./runs";
import { getSettings } from "./settings";

const DRAFTS_KEY = "thirty:drafts";

type DraftMap = Record<string, string>;

function draftKey(runId: string, unit: number | string, slot: SessionSlot): string {
  return runId === DEFAULT_RUN_ID ? `${unit}:${slot}` : `${runId}:${unit}:${slot}`;
}

async function readDrafts(): Promise<DraftMap> {
  const raw = await AsyncStorage.getItem(DRAFTS_KEY);
  return raw ? JSON.parse(raw) : {};
}

async function writeDrafts(drafts: DraftMap): Promise<void> {
  await AsyncStorage.setItem(DRAFTS_KEY, JSON.stringify(drafts));
}

export async function getDraft(
  runId: string,
  unit: number | string,
  slot: SessionSlot
): Promise<string | undefined> {
  const drafts = await readDrafts();
  return drafts[draftKey(runId, unit, slot)];
}

/** Empty text clears the draft rather than storing a blank entry. */
export async function saveDraft(
  runId: string,
  unit: number | string,
  slot: SessionSlot,
  text: string
): Promise<void> {
  const drafts = await readDrafts();
  const key = draftKey(runId, unit, slot);
  if (text) {
    drafts[key] = text;
  } else if (key in drafts) {
    delete drafts[key];
  } else {
    return;
  }
  await writeDrafts(drafts);
}

export async function clearDraft(runId: string, unit: number | string, slot: SessionSlot): Promise<void> {
  const drafts = await readDrafts();
  const key = draftKey(runId, unit, slot);
  if (key in drafts) {
    delete drafts[key];
    await writeDrafts(drafts);
  }
}

export interface ResumableSession {
  slot: SessionSlot;
}

/**
 * Called once at app launch (see app/_layout.tsx). If the user was
 * mid-session — a draft exists for a slot that's open and not yet
 * answered — resume straight into it instead of showing Today. Never
 * resumes past the paywall gate: a day-2+ draft on an unsubscribed
 * device still shows the paywall first, same as any other access.
 */
export async function getResumableSession(): Promise<ResumableSession | null> {
  const run = await maybeAdvanceDay();
  if (await needsPaywall(run.currentDay)) return null;

  const settings = await getSettings();

  if (run.currentDay <= TOTAL_DAYS) {
    const morningAnswer = await getAnswer(run.id, run.currentDay, "morning");
    if (!morningAnswer) {
      const draft = await getDraft(run.id, run.currentDay, "morning");
      if (draft) return { slot: "morning" };
      return null;
    }

    if (isEveningUnlocked(morningAnswer.savedAt, settings.eveningTime)) {
      const eveningAnswer = await getAnswer(run.id, run.currentDay, "evening");
      if (!eveningAnswer) {
        const draft = await getDraft(run.id, run.currentDay, "evening");
        if (draft) return { slot: "evening" };
      }
    }
    return null;
  }

  if (run.currentDay > TOTAL_DAYS && run.acknowledgedAt) {
    const today = todayDateStr();
    const morningAnswer = await getAnswer(run.id, `evergreen:${today}`, "morning");
    if (!morningAnswer) {
      const draft = await getDraft(run.id, `evergreen:${today}`, "morning");
      if (draft) return { slot: "morning" };
    }
  }

  return null;
}
