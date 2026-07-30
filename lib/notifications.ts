/**
 * Local, on-device notification scheduling. No push tokens, no server —
 * everything here is a locally scheduled reminder for this device only.
 */

import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

import { getDay, TOTAL_DAYS } from "../content";
import { addDays, getActiveDates, getAnswer, getEveningEntry, todayDateStr } from "./progress";
import { getActiveRun } from "./runs";
import { getSettings } from "./settings";

const DAYS_TO_SCHEDULE = 7;
const CHANNEL_ID = "reminders";

const EVENING_MESSAGES = [
  "How was today?",
  "One thing to hand over before sleep.",
  "Three minutes before bed.",
];

const EVERGREEN_MORNING_MESSAGE = "This morning's question is ready.";

interface PlannedNotification {
  date: Date;
  body: string;
}

function timeToParts(time: string): { hour: number; minute: number } {
  const [hour, minute] = time.split(":").map(Number);
  return { hour, minute };
}

function dateTimeFor(dateStr: string, time: string): Date {
  const [y, m, d] = dateStr.split("-").map(Number);
  const { hour, minute } = timeToParts(time);
  return new Date(y, m - 1, d, hour, minute, 0, 0);
}

async function ensureAndroidChannel(): Promise<void> {
  if (Platform.OS !== "android") return;
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: "Reminders",
    importance: Notifications.AndroidImportance.DEFAULT,
  });
}

async function buildEvergreenNotifications(
  runId: string,
  morningTime: string,
  eveningTime: string,
  rotateEveningQuestions: boolean
): Promise<PlannedNotification[]> {
  const today = todayDateStr();
  const planned: PlannedNotification[] = [];

  for (let offset = 0; offset < DAYS_TO_SCHEDULE; offset++) {
    const dateStr = addDays(today, offset);

    const morningDone =
      offset === 0 && Boolean(await getAnswer(runId, `evergreen:${dateStr}`, "morning"));
    if (!morningDone) {
      planned.push({ date: dateTimeFor(dateStr, morningTime), body: EVERGREEN_MORNING_MESSAGE });
    }

    const eveningDone =
      offset === 0 &&
      (rotateEveningQuestions
        ? Boolean(await getAnswer(runId, `evergreen:${dateStr}`, "evening"))
        : Boolean((await getEveningEntry(runId, dateStr))?.completedAt));
    if (!eveningDone) {
      const body = EVENING_MESSAGES[offset % EVENING_MESSAGES.length];
      planned.push({ date: dateTimeFor(dateStr, eveningTime), body });
    }
  }

  return planned;
}

async function buildChallengeNotifications(
  runId: string,
  currentDay: number,
  morningTime: string,
  eveningTime: string
): Promise<PlannedNotification[]> {
  const activeDates = await getActiveDates();
  const activeDateSet = new Set(activeDates);
  const firstActiveDate = activeDates[0];
  const today = todayDateStr();

  const planned: PlannedNotification[] = [];

  for (let offset = 0; offset < DAYS_TO_SCHEDULE; offset++) {
    const dateStr = addDays(today, offset);
    const projectedDay = Math.min(currentDay + offset, TOTAL_DAYS);
    const content = getDay(projectedDay);
    if (!content) continue;

    const morningDone = offset === 0 && Boolean(await getAnswer(runId, currentDay, "morning"));
    if (!morningDone) {
      const yesterday = addDays(dateStr, -1);
      const missedYesterday =
        activeDates.length > 0 &&
        yesterday >= firstActiveDate &&
        !activeDateSet.has(yesterday);

      const body = missedYesterday
        ? `Day ${projectedDay} is still here whenever you are.`
        : `Day ${projectedDay}. ${content.title}.`;

      planned.push({ date: dateTimeFor(dateStr, morningTime), body });
    }

    const eveningDone = offset === 0 && Boolean(await getAnswer(runId, currentDay, "evening"));
    if (!eveningDone) {
      const body = EVENING_MESSAGES[(projectedDay - 1) % EVENING_MESSAGES.length];
      planned.push({ date: dateTimeFor(dateStr, eveningTime), body });
    }
  }

  return planned;
}

async function buildNotifications(): Promise<PlannedNotification[]> {
  const settings = await getSettings();
  const run = await getActiveRun();

  let planned: PlannedNotification[];
  if (run.currentDay <= TOTAL_DAYS) {
    planned = await buildChallengeNotifications(
      run.id,
      run.currentDay,
      settings.morningTime,
      settings.eveningTime
    );
  } else if (!run.acknowledgedAt) {
    // Mid-handover: no day content to reference yet, and it's short-lived.
    planned = [];
  } else {
    planned = await buildEvergreenNotifications(
      run.id,
      settings.morningTime,
      settings.eveningTime,
      settings.rotateEveningQuestions
    );
  }

  const now = Date.now();
  return planned.filter((item) => item.date.getTime() > now);
}

export async function requestNotificationPermission(): Promise<boolean> {
  const { status } = await Notifications.requestPermissionsAsync();
  return status === "granted";
}

export async function getNotificationPermissionStatus(): Promise<
  Notifications.PermissionStatus
> {
  const { status } = await Notifications.getPermissionsAsync();
  return status;
}

/**
 * Cancel every scheduled reminder and, if notifications are on and
 * permission is granted, schedule the next 7 days fresh. Call this
 * whenever the times change or the app opens — never anything else.
 */
export async function rescheduleAll(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();

  const settings = await getSettings();
  if (!settings.notificationsEnabled) return;

  const status = await getNotificationPermissionStatus();
  if (status !== "granted") return;

  await ensureAndroidChannel();

  const planned = await buildNotifications();
  for (const item of planned) {
    await Notifications.scheduleNotificationAsync({
      content: { title: "Thirty", body: item.body },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: item.date,
        channelId: CHANNEL_ID,
      },
    });
  }
}
