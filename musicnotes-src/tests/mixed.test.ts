import { describe, expect, it, vi } from "vitest";

import {
  DEFAULT_SETTINGS,
  EXERCISE_MODES,
  type ExerciseMode,
} from "../src/domain/music";

import {
  checkPracticeAnswer,
  practiceAnswerLabel,
} from "../src/domain/exercises";

import { MODE_TYPES, SCALE_TYPES } from "../src/domain/scales";

import {
  generateMixedQuestion,
  generateQuestionForMode,
  questionSourceMode,
} from "../src/domain/mixed";

import { createDefaultProfiles } from "../src/domain/practice";

describe("Mixed practice", () => {
  it("can generate all exercise types", () => {
    const profiles = createDefaultProfiles();

    const settings = profiles.mixed.settings;
    const random = vi.spyOn(Math, "random").mockReturnValue(0);

    try {
      for (const [index, mode] of EXERCISE_MODES.entries()) {
        random.mockReturnValueOnce((index + 0.5) / EXERCISE_MODES.length);

        const question = generateMixedQuestion(settings, profiles);

        expect(question.sourceMode).toBe(mode);
        expect(questionSourceMode("mixed", question)).toBe(mode);

        const expectedKind = {
          notes: "note",
          intervals: "interval",
          scales: "scale",
          modes: "scale",
          chords: "chord",
          keys: "key-signature",
          solmization: "solmization",
        } satisfies Record<ExerciseMode, string>;

        expect(question.kind).toBe(expectedKind[mode]);

        if (question.kind === "scale") {
          if (mode === "modes") {
            expect(
              MODE_TYPES.some((type) => type === question.value.type),
            ).toBe(true);
          } else {
            expect(
              SCALE_TYPES.some((type) => type === question.value.type),
            ).toBe(true);
          }
        }
      }
    } finally {
      random.mockRestore();
    }
  });

  it("only generates selected exercise types", () => {
    const profiles = createDefaultProfiles();

    profiles.mixed.settings.mixedModes = ["intervals", "chords"];

    for (let i = 0; i < 100; i++) {
      const question = generateMixedQuestion(profiles.mixed.settings, profiles);

      expect(["intervals", "chords"]).toContain(question.sourceMode);

      expect(["interval", "chord"]).toContain(question.kind);
    }
  });

  it("reuses each source mode's answer settings", () => {
    const profiles = createDefaultProfiles();

    profiles.mixed.settings.mixedModes = ["notes"];
    profiles.notes.settings.answerMode = "letter-octave";

    const question = generateMixedQuestion(profiles.mixed.settings, profiles);

    expect(question.kind).toBe("note");
    expect(question.sourceMode).toBe("notes");

    const sourceSettings = profiles.notes.settings;
    const expected = practiceAnswerLabel(question, sourceSettings);

    expect(checkPracticeAnswer(expected, question, sourceSettings)).toBe(
      "correct",
    );

    if (question.kind === "note") {
      const letterOnly = practiceAnswerLabel(question, {
        ...sourceSettings,
        answerMode: "letter",
      });

      expect(checkPracticeAnswer(letterOnly, question, sourceSettings)).toBe(
        "invalid",
      );
    }
  });

  it("uses the source chord level", () => {
    const profiles = createDefaultProfiles();

    profiles.mixed.settings.mixedModes = ["chords"];
    profiles.chords.settings.chordLevel = "sevenths";

    for (let i = 0; i < 30; i++) {
      const question = generateMixedQuestion(profiles.mixed.settings, profiles);

      expect(question.kind).toBe("chord");

      if (question.kind === "chord") {
        expect(question.value.notes).toHaveLength(4);
      }
    }
  });

  it("falls back safely when the selected list is empty", () => {
    const profiles = createDefaultProfiles();

    const question = generateMixedQuestion(
      {
        ...DEFAULT_SETTINGS,
        practiceMode: "mixed",
        mixedModes: [],
      },
      profiles,
    );

    expect(EXERCISE_MODES).toContain(question.sourceMode);
  });

  it("does not mistake scale questions for mode questions", () => {
    const profiles = createDefaultProfiles();

    profiles.mixed.settings.mixedModes = ["modes"];

    const question = generateQuestionForMode("mixed", profiles);

    expect(question.kind).toBe("scale");
    expect(questionSourceMode("mixed", question)).toBe("modes");

    if (question.kind === "scale") {
      expect(MODE_TYPES.some((type) => type === question.value.type)).toBe(
        true,
      );
    }
  });

  it("preserves standalone question behavior", () => {
    const profiles = createDefaultProfiles();

    const question = generateQuestionForMode("intervals", profiles);

    expect(question.kind).toBe("interval");
    expect(questionSourceMode("intervals", question)).toBe("intervals");
  });

  it("rejects a mixed question without its source mode", () => {
    expect(() =>
      questionSourceMode("mixed", {
        kind: "note",
        value: {
          letter: "C",
          octave: 4,
          clef: "treble",
          accidental: "none",
        },
      }),
    ).toThrow("missing its source mode");
  });
});
