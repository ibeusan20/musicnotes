import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS } from "../src/domain/music";
import type { PracticeQuestion } from "../src/domain/exercises";
import { generatePracticeQuestion } from "../src/domain/exercises";
import {
  createDefaultProfiles,
  createPracticeState,
  practiceReducer,
} from "../src/domain/practice";
import { EXERCISE_MODES } from "../src/domain/music";
import { generateQuestionForMode } from "../src/domain/mixed";

const question: PracticeQuestion = {
  kind: "note",
  value: {
    letter: "C",
    octave: 4,
    clef: "treble",
    accidental: "none",
  },
};

const nextQuestion: PracticeQuestion = {
  kind: "note",
  value: {
    letter: "D",
    octave: 4,
    clef: "treble",
    accidental: "none",
  },
};

function initialState() {
  return createPracticeState("notes", createDefaultProfiles(), null, question);
}

describe("Practice state machine", () => {
  it("starts without a scored answer", () => {
    const state = initialState();

    expect(state.phase).toBe("asking");
    expect(state.session.correct).toBe(0);
    expect(state.profiles.notes.total.correct).toBe(0);
  });

  it("scores each question only once", () => {
    const first = practiceReducer(initialState(), {
      type: "submit",
      date: "2026-12-29",
      correct: true,
    });

    const second = practiceReducer(first, {
      type: "submit",
      date: "2026-12-29",
      correct: true,
    });

    expect(first.session.correct).toBe(1);
    expect(first.profiles.notes.total.correct).toBe(1);
    expect(second).toBe(first);
  });

  it("does not skip an unanswered question", () => {
    const state = initialState();

    const next = practiceReducer(state, {
      type: "next",
      question: nextQuestion,
    });

    expect(next).toBe(state);
  });

  it("advances after answering", () => {
    const answered = practiceReducer(initialState(), {
      type: "submit",
      date: "2026-12-29",
      correct: true,
    });

    const next = practiceReducer(answered, {
      type: "next",
      question: nextQuestion,
    });

    expect(next.question).toEqual(nextQuestion);
    expect(next.phase).toBe("asking");
    expect(next.session.streak).toBe(1);
  });

  it("separates statistics between modes", () => {
    const answered = practiceReducer(initialState(), {
      type: "submit",
      date: "2026-12-29",
      correct: true,
    });

    const intervalQuestion: PracticeQuestion = {
      kind: "interval",
      value: {
        first: question.value as Extract<
          PracticeQuestion,
          { kind: "note" }
        >["value"],
        second: {
          letter: "G",
          octave: 4,
          clef: "treble",
          accidental: "none",
        },
      },
    };

    const switched = practiceReducer(answered, {
      type: "switch-mode",
      mode: "intervals",
      question: intervalQuestion,
    });

    const scored = practiceReducer(switched, {
      type: "submit",
      date: "2026-12-29",
      correct: false,
    });

    expect(scored.profiles.notes.total.correct).toBe(1);
    expect(scored.profiles.notes.total.incorrect).toBe(0);
    expect(scored.profiles.intervals.total.correct).toBe(0);
    expect(scored.profiles.intervals.total.incorrect).toBe(1);
    expect(scored.session.correct).toBe(0);
    expect(scored.session.incorrect).toBe(1);
  });

  it("preserves independent settings", () => {
    const settings = {
      ...DEFAULT_SETTINGS,
      clef: "bass" as const,
    };

    const changed = practiceReducer(initialState(), {
      type: "change-settings",
      settings,
      question,
    });

    expect(changed.profiles.notes.settings.clef).toBe("bass");
    expect(changed.profiles.intervals.settings.clef).toBe("treble");
  });

  it("resets only the active mode's statistics", () => {
    const answered = practiceReducer(initialState(), {
      type: "submit",
      date: "2026-12-29",
      correct: true,
    });

    const reset = practiceReducer(answered, {
      type: "reset-all",
      question,
    });

    expect(reset.profiles.notes.total.correct).toBe(0);
    expect(reset.profiles.intervals.total.correct).toBe(0);
    expect(reset.session.correct).toBe(0);
  });

  it("keeps chord statistics separate", () => {
    const settings = {
      ...DEFAULT_SETTINGS,
      practiceMode: "chords" as const,
    };

    const question = generatePracticeQuestion(settings);

    const state = createPracticeState(
      "chords",
      createDefaultProfiles(),
      null,
      question,
    );

    const answered = practiceReducer(state, {
      type: "submit",
      date: "2026-12-29",
      correct: true,
    });

    expect(answered.profiles.chords.total.correct).toBe(1);
    expect(answered.profiles.notes.total.correct).toBe(0);
    expect(answered.profiles.intervals.total.correct).toBe(0);
    expect(answered.profiles.scales.total.correct).toBe(0);
    expect(answered.profiles.modes.total.correct).toBe(0);
  });

  it("toggles ear training without resetting the practice session", () => {
    const question: PracticeQuestion = {
      kind: "note",
      value: {
        letter: "C",
        octave: 4,
        clef: "treble",
        accidental: "none",
      },
    };

    const state = createPracticeState(
      "notes",
      createDefaultProfiles(),
      null,
      question,
    );

    const answered = practiceReducer(state, {
      type: "submit",
      date: "2026-12-29",
      correct: true,
    });

    const updated = practiceReducer(answered, {
      type: "set-ear-training",
      enabled: true,
    });

    expect(updated.profiles.notes.settings.earTraining).toBe(true);
    expect(updated.profiles.intervals.settings.earTraining).toBe(false);

    expect(updated.question).toBe(answered.question);
    expect(updated.session).toBe(answered.session);
    expect(updated.phase).toBe("answered");
    expect(updated.profiles.notes.total).toEqual(answered.profiles.notes.total);
  });

  it("records mixed results without changing source mode totals", () => {
    const profiles = createDefaultProfiles();

    profiles.mixed.settings.mixedModes = ["notes", "chords"];

    const question = generateQuestionForMode("mixed", profiles);
    const initial = createPracticeState("mixed", profiles, null, question);

    const answered = practiceReducer(initial, {
      type: "submit",
      date: "2026-12-29",
      correct: true,
    });

    expect(answered.profiles.mixed.total.correct).toBe(1);
    expect(answered.session.correct).toBe(1);

    for (const mode of EXERCISE_MODES) {
      expect(answered.profiles[mode].total.correct).toBe(0);
      expect(answered.profiles[mode].total.incorrect).toBe(0);
    }

    // A second submission must not count twice.
    const repeated = practiceReducer(answered, {
      type: "submit",
      date: "2026-12-29",
      correct: false,
    });

    expect(repeated).toBe(answered);
  });

  it("restores all profiles without retaining the old session", () => {
    const oldProfiles = createDefaultProfiles();

    const question = generatePracticeQuestion({
      ...DEFAULT_SETTINGS,
      practiceMode: "notes",
    });

    const previous = createPracticeState("notes", oldProfiles, null, question);

    const answered = practiceReducer(previous, {
      type: "submit",
      date: "2026-12-29",
      correct: true,
    });

    const importedProfiles = createDefaultProfiles();

    importedProfiles.notes.total.correct = 12;
    importedProfiles.chords.total.correct = 20;

    const restored = practiceReducer(answered, {
      type: "restore-data",
      mode: "notes",
      profiles: importedProfiles,
      legacyTotal: null,
      question,
    });

    expect(restored.profiles.notes.total.correct).toBe(12);
    expect(restored.profiles.chords.total.correct).toBe(20);
    expect(restored.session.correct).toBe(0);
    expect(restored.phase).toBe("asking");
  });

  it("clears only the previous shared statistics", () => {
    const state = {
      ...practiceReducer(initialState(), {
        type: "submit",
        date: "2026-12-29",
        correct: true,
      }),
      legacyTotal: { correct: 3, incorrect: 0, bestStreak: 3 },
    };

    expect(
      practiceReducer(state, { type: "reset-session", question }).legacyTotal,
    ).toEqual(state.legacyTotal);

    expect(
      practiceReducer(state, { type: "reset-all", question }).legacyTotal,
    ).toEqual(state.legacyTotal);

    const cleared = practiceReducer(state, {
      type: "clear-legacy-stats",
    });

    expect(cleared).toEqual({ ...state, legacyTotal: null });

    expect(practiceReducer(cleared, { type: "clear-legacy-stats" })).toBe(
      cleared,
    );
  });
});
