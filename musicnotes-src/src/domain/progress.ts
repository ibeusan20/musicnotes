import { PRACTICE_MODES, type PracticeMode } from "./music";
import {
  emptySession,
  emptyTotal,
  recordResult,
  successRate,
  type SessionStats,
} from "./statistics";

export const PROGRESS_RETENTION_DAYS = 365;
export const PROGRESS_PERIODS = [7, 30, 90] as const;

export type ProgressPeriod = (typeof PROGRESS_PERIODS)[number];

export interface DailyProgress extends SessionStats {
  date: string;
}

export type ProgressHistory = Partial<Record<PracticeMode, DailyProgress[]>>;

export function localDateKey(date = new Date()): string {
  const year = String(date.getFullYear()).padStart(4, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

// Use UTC only for arithmetic on calendar-date keys, not to determine today.
export function shiftDate(date: string, days: number): string {
  const value = new Date(`${date}T00:00:00Z`);

  value.setUTCDate(value.getUTCDate() + days);

  return value.toISOString().slice(0, 10);
}

export function pruneProgressHistory(
  history: ProgressHistory,
  today: string,
): ProgressHistory {
  const cutoff = shiftDate(today, 1 - PROGRESS_RETENTION_DAYS);
  const result: ProgressHistory = {};

  for (const mode of PRACTICE_MODES) {
    const days = (history[mode] ?? [])
      .filter((day) => day.date >= cutoff)
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-PROGRESS_RETENTION_DAYS);

    if (days.length > 0) {
      result[mode] = days;
    }
  }

  return result;
}

export function recordProgress(
  history: ProgressHistory,
  mode: PracticeMode,
  correct: boolean,
  date: string,
): ProgressHistory {
  const days = history[mode] ?? [];

  const previous = days.find((day) => day.date === date) ?? emptySession();

  const { session } = recordResult(previous, emptyTotal(), correct);

  return pruneProgressHistory(
    {
      ...history,
      [mode]: [
        ...days.filter((day) => day.date !== date),
        { date, ...session },
      ],
    },
    date,
  );
}

export function progressForPeriod(
  history: ProgressHistory,
  mode: PracticeMode,
  period: ProgressPeriod,
  today: string,
): DailyProgress[] {
  const byDate = new Map((history[mode] ?? []).map((day) => [day.date, day]));

  return Array.from({ length: period }, (_, index) => {
    const date = shiftDate(today, index + 1 - period);

    return (
      byDate.get(date) ?? {
        date,
        ...emptySession(),
      }
    );
  });
}

export function summarizeProgress(days: readonly DailyProgress[]) {
  const correct = days.reduce((sum, day) => sum + day.correct, 0);

  const incorrect = days.reduce((sum, day) => sum + day.incorrect, 0);

  return {
    correct,
    incorrect,
    attempts: correct + incorrect,
    accuracy: successRate(correct, incorrect),
    bestStreak: days.reduce((best, day) => Math.max(best, day.bestStreak), 0),
  };
}
