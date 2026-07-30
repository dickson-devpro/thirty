/**
 * Day 30 handover stats. Two shapes: a first-run summary scoped to that
 * run's own 30 days, and a repeat-run summary that's cumulative across
 * every run — because by the second run, the story is "look how far
 * this has come," not "here's this month."
 */

import { TOTAL_DAYS } from "../content";
import { getActiveDates, getDayAnswers } from "./progress";
import { getPrayers } from "./prayers";
import { getRecordingDurationSeconds } from "./recordings";
import { Run } from "./runs";

export interface FirstRunStats {
  daysShownUp: number;
  sessionsCompleted: number;
  minutesRecorded: number;
  requestsLogged: number;
  requestsAnswered: number;
}

export interface RepeatRunStats {
  totalDaysShownUp: number;
  totalRuns: number;
  requestsAnsweredSincePreviousRun: number;
  gapDays: number;
}

function inWindow(iso: string | undefined, start: string, end: string): boolean {
  if (!iso) return false;
  return iso >= start && iso <= end;
}

export async function getFirstRunStats(run: Run): Promise<FirstRunStats> {
  const start = run.startedAt;
  const end = run.completedAt ?? new Date().toISOString();

  let sessionsCompleted = 0;
  let minutesRecorded = 0;

  for (let day = 1; day <= TOTAL_DAYS; day++) {
    const { morning, evening } = await getDayAnswers(run.id, day);
    for (const answer of [morning, evening]) {
      if (!answer) continue;
      sessionsCompleted += 1;
      if (answer.audioUri) {
        minutesRecorded += (await getRecordingDurationSeconds(answer.audioUri)) / 60;
      }
    }
  }

  const activeDates = await getActiveDates();
  const daysShownUp = activeDates.filter((d) => d >= start.slice(0, 10) && d <= end.slice(0, 10))
    .length;

  const prayers = await getPrayers();
  const requestsLogged = prayers.filter((p) => inWindow(p.createdAt, start, end)).length;
  const requestsAnswered = prayers.filter(
    (p) => p.status !== "open" && inWindow(p.resolvedAt, start, end)
  ).length;

  return {
    daysShownUp,
    sessionsCompleted,
    minutesRecorded: Math.round(minutesRecorded),
    requestsLogged,
    requestsAnswered,
  };
}

export async function getRepeatRunStats(runs: Run[]): Promise<RepeatRunStats> {
  const activeRun = runs[runs.length - 1];
  const previousRun = runs[runs.length - 2];

  const activeDates = await getActiveDates();
  const prayers = await getPrayers();

  const requestsAnsweredSincePreviousRun = previousRun?.completedAt
    ? prayers.filter(
        (p) =>
          p.status !== "open" &&
          p.resolvedAt &&
          p.resolvedAt > previousRun.completedAt! &&
          p.resolvedAt <= (activeRun.completedAt ?? new Date().toISOString())
      ).length
    : prayers.filter((p) => p.status !== "open").length;

  const gapDays = previousRun?.completedAt
    ? Math.floor(
        (new Date(activeRun.startedAt).getTime() - new Date(previousRun.completedAt).getTime()) /
          86_400_000
      )
    : 0;

  return {
    totalDaysShownUp: activeDates.length,
    totalRuns: runs.length,
    requestsAnsweredSincePreviousRun,
    gapDays,
  };
}
