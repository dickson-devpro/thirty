/**
 * The readable export — the whole journal as one plain-text file: every
 * day, both sessions, every attempt (including redos), dated, plus the
 * prayer list and testimony. Recordings are on-device only and are not
 * bundled by this export (see the CLAUDE.md note on why there's no
 * accompanying zip yet).
 */

import { getBlockForDay, getDay, TOTAL_DAYS } from "../content";
import { Answer, getDayAnswers } from "./progress";
import { getOpenPrayers, getTestimony } from "./prayers";
import { getRedoAttempts, RedoAttempt } from "./redo";
import { getRuns } from "./runs";

const RULE = "=".repeat(40);

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatAttempt(label: string, dateIso: string, text: string | undefined, hasAudio: boolean): string {
  const lines = [`  ${label} — ${formatDateTime(dateIso)}`];
  if (text) lines.push(`    ${text}`);
  if (hasAudio) lines.push(`    (voice recording — not included in this export)`);
  if (!text && !hasAudio) lines.push(`    Marked done — nothing written.`);
  return lines.join("\n");
}

function formatAttempts(canonical: Answer | undefined, attempts: RedoAttempt[]): string[] {
  if (!canonical && attempts.length === 0) return ["  Nothing recorded here."];

  const lines: string[] = [];
  if (canonical) lines.push(formatAttempt("Original", canonical.savedAt, canonical.text, Boolean(canonical.audioUri)));

  const sorted = [...attempts].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  sorted.forEach((attempt, i) => {
    lines.push(formatAttempt(`Redo ${sorted.length - i}`, attempt.createdAt, attempt.text, Boolean(attempt.audioUri)));
  });

  return lines;
}

async function formatDay(runId: string, day: number): Promise<string[] | null> {
  const content = getDay(day);
  if (!content) return null;
  const block = getBlockForDay(day);

  const { morning, evening } = await getDayAnswers(runId, day);
  const [morningAttempts, eveningAttempts] = await Promise.all([
    getRedoAttempts(runId, day, "morning"),
    getRedoAttempts(runId, day, "evening"),
  ]);

  if (!morning && !evening && morningAttempts.length === 0 && eveningAttempts.length === 0) {
    return null;
  }

  const lines = [`Day ${day} — ${content.title}${block ? ` (${block.title})` : ""}`];
  lines.push(`Morning: ${content.morning.question}`);
  lines.push(...formatAttempts(morning, morningAttempts));
  lines.push(`Evening: ${content.evening.question}`);
  lines.push(...formatAttempts(evening, eveningAttempts));
  lines.push("");
  return lines;
}

export async function buildReadableExport(): Promise<string> {
  const runs = await getRuns();
  const out: string[] = ["UNSCRIPTED PRAYER — Your Journal", `Exported ${formatDateTime(new Date().toISOString())}`, ""];

  for (const [index, run] of runs.entries()) {
    const dayLines: string[] = [];
    for (let day = 1; day <= TOTAL_DAYS; day++) {
      const lines = await formatDay(run.id, day);
      if (lines) dayLines.push(...lines);
    }
    if (dayLines.length === 0) continue;

    out.push(RULE, runs.length > 1 ? `RUN ${index + 1}` : "YOUR 30 DAYS", RULE, "");
    out.push(...dayLines);
  }

  const [open, testimony] = await Promise.all([getOpenPrayers(), getTestimony()]);
  out.push(RULE, "PRAYER LIST", RULE, "", "Open:");
  out.push(...(open.length === 0 ? ["  Nothing on the list."] : open.map((p) => `  - ${p.title} (added ${formatDateTime(p.createdAt)})`)));
  out.push("", "Testimony:");
  if (testimony.length === 0) {
    out.push("  Nothing here yet.");
  } else {
    for (const p of testimony) {
      out.push(`  - ${p.title} — ${p.status === "answered" ? "Answered" : "Changed"}${p.resolvedAt ? ` ${formatDateTime(p.resolvedAt)}` : ""}`);
      if (p.resolutionNote) out.push(`    ${p.resolutionNote}`);
    }
  }

  return out.join("\n");
}
