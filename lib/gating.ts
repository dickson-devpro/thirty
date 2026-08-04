/**
 * Small time-gating helpers shared by the Today screen and the daily
 * hold/advance check. Everything here is a plain, on-device clock
 * comparison — there's no server and no background scheduler, so these
 * are evaluated lazily whenever a screen loads.
 */

import { isSubscribed } from "./purchases";

function timeToday(time: string): Date {
  const [hour, minute] = time.split(":").map(Number);
  const date = new Date();
  date.setHours(hour, minute, 0, 0);
  return date;
}

export function isPastTimeToday(time: string): boolean {
  return new Date() >= timeToday(time);
}

/**
 * Evening unlocks at the later of the user's evening time and two hours
 * after morning was completed — never earlier than either.
 */
export function isEveningUnlocked(morningSavedAt: string | undefined, eveningTime: string): boolean {
  if (!isPastTimeToday(eveningTime)) return false;
  if (morningSavedAt) {
    const twoHoursAfterMorning = new Date(new Date(morningSavedAt).getTime() + 2 * 60 * 60 * 1000);
    if (new Date() < twoHoursAfterMorning) return false;
  }
  return true;
}

/** "07:00" -> "7:00am" */
export function formatTime12h(time: string): string {
  const [hour, minute] = time.split(":").map(Number);
  const period = hour >= 12 ? "pm" : "am";
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${hour12}:${String(minute).padStart(2, "0")}${period}`;
}

/** Day 1 is free for everyone. Day 2 onward needs the "pro" entitlement. */
export async function needsPaywall(currentDay: number): Promise<boolean> {
  if (currentDay <= 1) return false;
  return !(await isSubscribed());
}
