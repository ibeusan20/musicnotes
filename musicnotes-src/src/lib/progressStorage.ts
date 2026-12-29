import { PRACTICE_MODES } from "../domain/music";

import {
  localDateKey,
  PROGRESS_RETENTION_DAYS,
  pruneProgressHistory,
  type DailyProgress,
  type ProgressHistory,
} from "../domain/progress";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isCount(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

function isDateKey(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00Z`);

  return (
    Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
  );
}

function decodeDay(value: unknown): DailyProgress | null {
  if (!isRecord(value)) return null;

  const { date, correct, incorrect, streak, bestStreak } = value;

  if (
    !isDateKey(date) ||
    !isCount(correct) ||
    !isCount(incorrect) ||
    !isCount(streak) ||
    !isCount(bestStreak) ||
    !Number.isSafeInteger(correct + incorrect) ||
    correct + incorrect === 0 ||
    streak > bestStreak ||
    bestStreak > correct ||
    (correct > 0 && bestStreak === 0)
  ) {
    return null;
  }

  return {
    date,
    correct,
    incorrect,
    streak,
    bestStreak,
  };
}

/** Salvage valid local data, but reject malformed or duplicate backup entries. */
export function decodeProgressHistory(
  value: unknown,
  strict = false,
  today = localDateKey(),
): ProgressHistory | null {
  if (value === undefined) return {};

  if (!isRecord(value)) {
    return strict ? null : {};
  }

  if (
    strict &&
    Object.keys(value).some(
      (key) => !PRACTICE_MODES.some((mode) => mode === key),
    )
  ) {
    return null;
  }

  const history: ProgressHistory = {};

  for (const mode of PRACTICE_MODES) {
    const raw = value[mode];

    if (raw === undefined) continue;

    if (!Array.isArray(raw)) {
      if (strict) return null;
      continue;
    }

    if (strict && raw.length > PROGRESS_RETENTION_DAYS) {
      return null;
    }

    const days = new Map<string, DailyProgress>();

    for (const item of raw) {
      const day = decodeDay(item);

      if (!day || days.has(day.date)) {
        if (strict) return null;
        continue;
      }

      days.set(day.date, day);
    }

    history[mode] = [...days.values()];
  }

  return pruneProgressHistory(history, today);
}
