import { afterEach, describe, expect, it, vi } from "vitest";
import { EXERCISE_MODES, type ExerciseMode } from "../src/domain/music";
import {
  createExamQuestionPlan,
  EXAM_LENGTHS,
  startExamSession,
  submitExamAnswer,
  type ExamLength,
} from "../src/domain/exam";
import { createPaperExam } from "../src/domain/paperExam";
import { createDefaultProfiles } from "../src/domain/practice";
import { generateQuestionForMode } from "../src/domain/mixed";
import {
  checkPracticeAnswer,
  practiceAnswerLabel,
} from "../src/domain/exercises";

afterEach(() => {
  vi.restoreAllMocks();
});

function expectBalanced(
  plan: readonly ExerciseMode[],
  enabled: readonly ExerciseMode[],
  length: ExamLength,
) {
  expect(plan).toHaveLength(length);
  expect(new Set(plan)).toEqual(new Set(enabled));

  const counts = enabled.map(
    (mode) => plan.filter((entry) => entry === mode).length,
  );

  expect(Math.min(...counts)).toBe(Math.floor(length / enabled.length));
  expect(Math.max(...counts)).toBe(Math.ceil(length / enabled.length));
}

describe("Exam question allocation", () => {
  it.each(EXAM_LENGTHS)(
    "balances %i questions for every non-empty selection",
    (length) => {
      vi.spyOn(Math, "random").mockReturnValue(0.37);
      const profiles = createDefaultProfiles();

      for (let mask = 1; mask < 2 ** EXERCISE_MODES.length; mask++) {
        const enabled = EXERCISE_MODES.filter(
          (_, index) => (mask & (1 << index)) !== 0,
        );

        profiles.mixed.settings.mixedModes = enabled;
        const before = structuredClone(profiles);
        const plan = createExamQuestionPlan("mixed", profiles, length);

        expectBalanced(plan, enabled, length);
        expect(profiles).toEqual(before);
      }
    },
  );

  it("randomizes order without changing counts", () => {
    const profiles = createDefaultProfiles();
    const enabled = ["notes", "intervals", "chords", "keys"] as const;
    profiles.mixed.settings.mixedModes = enabled;

    const random = vi.spyOn(Math, "random").mockReturnValue(0);
    const first = createExamQuestionPlan("mixed", profiles, 20);

    random.mockReturnValue(0.999999);
    const second = createExamQuestionPlan("mixed", profiles, 20);

    expectBalanced(first, enabled, 20);
    expectBalanced(second, enabled, 20);
    expect(first).not.toEqual(second);
  });

  it("randomizes which mode receives an extra question", () => {
    const profiles = createDefaultProfiles();
    const enabled = ["notes", "intervals", "chords"] as const;
    profiles.mixed.settings.mixedModes = enabled;

    const random = vi.spyOn(Math, "random").mockReturnValue(0);
    const first = createExamQuestionPlan("mixed", profiles, 10);

    random.mockReturnValue(0.999999);
    const second = createExamQuestionPlan("mixed", profiles, 10);

    expectBalanced(first, enabled, 10);
    expectBalanced(second, enabled, 10);

    const extra = (plan: readonly ExerciseMode[]) =>
      enabled.find(
        (mode) => plan.filter((entry) => entry === mode).length === 4,
      );

    expect(extra(first)).toBeDefined();
    expect(extra(second)).toBeDefined();
    expect(extra(first)).not.toBe(extra(second));
  });

  it("ignores duplicate and unsupported selections", () => {
    const profiles = createDefaultProfiles();
    profiles.mixed.settings.mixedModes = [
      "notes",
      "notes",
      "keys",
      "unsupported" as ExerciseMode,
    ];

    expectBalanced(
      createExamQuestionPlan("mixed", profiles, 10),
      ["notes", "keys"],
      10,
    );
  });

  it("falls back to all modes for an empty or invalid selection", () => {
    const profiles = createDefaultProfiles();

    for (const selection of [[], ["unsupported" as ExerciseMode]]) {
      profiles.mixed.settings.mixedModes = selection;

      expectBalanced(
        createExamQuestionPlan("mixed", profiles, 10),
        EXERCISE_MODES,
        10,
      );
    }
  });

  it("keeps standalone exams in their selected mode", () => {
    const profiles = createDefaultProfiles();
    const random = vi.spyOn(Math, "random").mockReturnValue(0);

    for (const mode of EXERCISE_MODES) {
      expect(createExamQuestionPlan(mode, profiles, 20)).toEqual(
        Array(20).fill(mode),
      );
    }

    expect(random).not.toHaveBeenCalled();
  });

  it("rejects unsupported exam lengths in both exam types", () => {
    const profiles = createDefaultProfiles();

    expect(() => startExamSession("mixed", profiles, 0 as ExamLength)).toThrow(
      "Unsupported exam length.",
    );
    expect(() => createPaperExam("mixed", profiles, 0 as ExamLength)).toThrow(
      "Unsupported exam length.",
    );
  });

  it("does not enforce exam quotas on unlimited mixed practice", () => {
    const profiles = createDefaultProfiles();
    vi.spyOn(Math, "random").mockReturnValue(0);

    for (let i = 0; i < 10; i++) {
      expect(generateQuestionForMode("mixed", profiles).sourceMode).toBe(
        "notes",
      );
    }
  });
});

describe("Balanced online and printable mixed exams", () => {
  it.each(EXAM_LENGTHS)(
    "uses the same allocation rules for %i questions",
    (length) => {
      const profiles = createDefaultProfiles();
      profiles.notes.settings.answerMode = "letter-octave";
      profiles.chords.settings.chordLevel = "sevenths";
      profiles.keys.settings.keyLevel = "minor";
      profiles.keys.settings.maxSharps = 0;
      profiles.keys.settings.maxFlats = 0;
      const before = structuredClone(profiles);

      // Both exams receive the same deterministic random input.
      vi.spyOn(Math, "random").mockReturnValue(0.37);

      const paper = createPaperExam("mixed", profiles, length, "traditional");
      let exam = startExamSession("mixed", profiles, length, "traditional");

      const plan = exam.questionModes;

      expectBalanced(plan, EXERCISE_MODES, length);
      expect(paper.questions.map((entry) => entry.sourceMode)).toEqual(plan);

      for (let index = 0; index < length; index++) {
        const current = exam.current!;
        const sourceMode = plan[index];
        const settings = profiles[sourceMode].settings;

        expect(current.sourceMode).toBe(sourceMode);
        expect(current).toEqual(paper.questions[index].question);

        if (current.kind === "key-signature") {
          expect(current.value.keySignature).toBe("C");
          expect(current.value.quality).toBe("minor");
        }

        if (current.kind === "chord") {
          expect(current.value.notes).toHaveLength(4);
        }

        const invalid = submitExamAnswer(exam, "?");
        expect(invalid.result).toBe("invalid");
        expect(invalid.session).toBe(exam);

        const answer = practiceAnswerLabel(current, settings, "traditional");
        expect(paper.answerKey[index]).toBe(answer);
        expect(
          checkPracticeAnswer(answer, current, settings, "traditional"),
        ).toBe("correct");

        const submission = submitExamAnswer(exam, answer);
        expect(submission.result).toBe("correct");
        exam = submission.session;
        expect(exam.questionModes).toBe(plan);
      }

      expect(exam.current).toBeNull();
      expect(exam.answers.map((entry) => entry.sourceMode)).toEqual(plan);
      expect(profiles).toEqual(before);
    },
  );

  it("supports a single enabled source with only one possible question", () => {
    const profiles = createDefaultProfiles();
    profiles.mixed.settings.mixedModes = ["keys"];
    Object.assign(profiles.keys.settings, {
      clef: "treble",
      keyLevel: "major",
      maxSharps: 0,
      maxFlats: 0,
    });

    const paper = createPaperExam("mixed", profiles, 50);
    expect(paper.answerKey).toEqual(Array(50).fill("C-dur"));

    let exam = startExamSession("mixed", profiles, 50);

    for (let index = 0; index < 50; index++) {
      const submission = submitExamAnswer(exam, "C-dur");
      expect(submission.result).toBe("correct");
      exam = submission.session;
    }

    expect(exam.current).toBeNull();
    expect(exam.answers).toHaveLength(50);
  });

  it("keeps the original question allocation after an incorrect answer", () => {
    const profiles = createDefaultProfiles();
    profiles.mixed.settings.mixedModes = ["notes", "keys"];
    vi.spyOn(Math, "random").mockReturnValue(0.999999);

    const exam = startExamSession("mixed", profiles, 10);
    expect(exam.current?.sourceMode).toBe("notes");

    const expected = practiceAnswerLabel(
      exam.current!,
      profiles.notes.settings,
    );
    const wrong = expected === "C" ? "D" : "C";
    const submission = submitExamAnswer(exam, wrong);

    expect(submission.result).toBe("incorrect");
    expect(submission.session.answers).toHaveLength(1);
    expect(submission.session.questionModes).toBe(exam.questionModes);
    expect(submission.session.current?.sourceMode).toBe(exam.questionModes[1]);
  });
});
