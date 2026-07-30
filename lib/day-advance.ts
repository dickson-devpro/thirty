/**
 * The daily hold/advance check. There's no backend and no background
 * scheduler, so this is evaluated lazily wherever a screen needs the
 * active run — call this instead of runs.ts's plain getActiveRun()
 * anywhere currentDay drives what's shown.
 *
 * currentDay only moves forward at the user's morning time, and only if
 * the day being left had at least one completed session. If neither
 * session was done, currentDay holds — the user repeats that day.
 * Content is never skipped, never lost.
 */

import { TOTAL_DAYS } from "../content";
import { isPastTimeToday } from "./gating";
import { getDayAnswers, todayDateStr } from "./progress";
import { getActiveRun, holdOrAdvanceDay, Run, setCurrentDayStartedAt } from "./runs";
import { getSettings } from "./settings";

export async function maybeAdvanceDay(): Promise<Run> {
  const run = await getActiveRun();
  if (run.currentDay > TOTAL_DAYS) return run;

  const today = todayDateStr();

  if (!run.currentDayStartedAt) {
    // First time this run is seen under the hold/advance system — seed
    // it without evaluating anything (there's no prior day to judge).
    return setCurrentDayStartedAt(run.id, today);
  }

  if (run.currentDayStartedAt === today) return run;

  const settings = await getSettings();
  if (!isPastTimeToday(settings.morningTime)) {
    // A new date has begun, but not this date's morning yet — still living in the prior day.
    return run;
  }

  const { morning, evening } = await getDayAnswers(run.id, run.currentDay);
  const hadSession = Boolean(morning || evening);
  return holdOrAdvanceDay(run.id, hadSession, today);
}
