import { describe, expect, it } from "vitest";

import {
  localDateKey,
  shiftDate,
  recordProgress,
  progressForPeriod,
  summarizeProgress,
  PROGRESS_RETENTION_DAYS,
  type ProgressHistory,
} from "../src/domain/progress";

import { decodeProgressHistory } from "../src/lib/progressStorage";

const today = "2026-12-29";

describe("Progress history", () => {
  it("uses the local date at both ends of a day and handles leap days", () => {
    expect(localDateKey(new Date(2026, 11, 29, 0, 1))).toBe(today);

    expect(localDateKey(new Date(2026, 11, 29, 23, 59))).toBe(today);

    expect(shiftDate("2024-03-01", -1)).toBe("2024-02-29");
    expect(shiftDate("2026-03-29", 1)).toBe("2026-03-30");
    expect(shiftDate("2026-01-01", -1)).toBe("2025-12-31");
  });

  it("aggregates each mode independently and restarts the daily streak", () => {
    let history: ProgressHistory = {};

    for (const correct of [true, true, false, true]) {
      history = recordProgress(history, "notes", correct, today);
    }

    history = recordProgress(history, "mixed", false, today);

    history = recordProgress(history, "notes", true, shiftDate(today, 1));

    expect(history.notes).toEqual([
      {
        date: today,
        correct: 3,
        incorrect: 1,
        streak: 1,
        bestStreak: 2,
      },
      {
        date: shiftDate(today, 1),
        correct: 1,
        incorrect: 0,
        streak: 1,
        bestStreak: 1,
      },
    ]);

    expect(history.mixed).toEqual([
      {
        date: today,
        correct: 0,
        incorrect: 1,
        streak: 0,
        bestStreak: 0,
      },
    ]);
  });

  it("calculates weighted accuracy and distinguishes inactive days", () => {
    let history = recordProgress({}, "notes", true, shiftDate(today, -2));

    for (let i = 0; i < 9; i++) {
      history = recordProgress(history, "notes", false, today);
    }

    const days = progressForPeriod(history, "notes", 7, today);

    expect(days).toHaveLength(7);
    expect(days[0].date).toBe(shiftDate(today, -6));

    expect(days[5].correct + days[5].incorrect).toBe(0);

    expect(days[6].incorrect).toBe(9);

    expect(summarizeProgress(days)).toEqual({
      correct: 1,
      incorrect: 9,
      attempts: 10,
      accuracy: 10,
      bestStreak: 1,
    });
  });

  it.each([7, 30, 90] as const)(
    "returns exactly %i calendar days",
    (period) => {
      const days = progressForPeriod({}, "notes", period, today);

      expect(days).toHaveLength(period);
      expect(days[0].date).toBe(shiftDate(today, 1 - period));
      expect(days.at(-1)?.date).toBe(today);
      expect(summarizeProgress(days).attempts).toBe(0);
    },
  );

  it("retains the last 365 calendar days across all modes", () => {
    const expired = shiftDate(today, -PROGRESS_RETENTION_DAYS);
    const oldest = shiftDate(expired, 1);

    let history: ProgressHistory = {};

    history = recordProgress(history, "notes", true, expired);
    history = recordProgress(history, "intervals", true, expired);
    history = recordProgress(history, "notes", true, oldest);
    history = recordProgress(history, "notes", true, today);

    expect(history.notes?.map((day) => day.date)).toEqual([oldest, today]);

    expect(history.intervals).toBeUndefined();
  });

  it("caps the number of records even if the device clock moves backwards", () => {
    const days = Array.from(
      { length: PROGRESS_RETENTION_DAYS + 2 },
      (_, index) => ({
        date: shiftDate(today, index),
        correct: 1,
        incorrect: 0,
        streak: 1,
        bestStreak: 1,
      }),
    );

    expect(
      decodeProgressHistory({ notes: days }, false, today)?.notes,
    ).toHaveLength(PROGRESS_RETENTION_DAYS);

    expect(decodeProgressHistory({ notes: days }, true, today)).toBeNull();
  });

  it("salvages valid local entries and rejects malformed backup entries", () => {
    const valid = {
      date: today,
      correct: 2,
      incorrect: 1,
      streak: 1,
      bestStreak: 1,
    };

    for (const invalid of [
      { ...valid, date: "2026-02-30" },
      { ...valid, correct: -1 },
      { ...valid, streak: 2 },
      { ...valid, bestStreak: 3 },
      { ...valid, incorrect: 1.5 },
      valid,
    ]) {
      const input = {
        notes: [valid, invalid],
      };

      expect(decodeProgressHistory(input, false, today)).toEqual({
        notes: [valid],
      });

      expect(decodeProgressHistory(input, true, today)).toBeNull();
    }

    expect(decodeProgressHistory(undefined, true, today)).toEqual({});

    expect(decodeProgressHistory({ unknown: [valid] }, true, today)).toBeNull();
  });
});
