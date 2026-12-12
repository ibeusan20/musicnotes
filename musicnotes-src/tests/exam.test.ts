import { describe, expect, it } from "vitest";

import {
  examAccuracy,
  examCorrectCount,
  startExamSession,
  submitExamAnswer,
} from "../src/domain/exam";

import { practiceAnswerLabel } from "../src/domain/exercises";
import { questionSourceMode } from "../src/domain/mixed";
import { createDefaultProfiles } from "../src/domain/practice";

describe("Exam mode", () => {
  it.each([10, 20, 50] as const)(
    "starts an exam with %i questions",
    (length) => {
      const profiles = createDefaultProfiles();

      const session = startExamSession("notes", profiles, length);

      expect(session.length).toBe(length);
      expect(session.current?.kind).toBe("note");
      expect(session.answers).toHaveLength(0);
    },
  );

  it("does not consume a question for invalid input", () => {
    const profiles = createDefaultProfiles();
    const session = startExamSession("notes", profiles, 10);
    const submission = submitExamAnswer(session, "not-a-note");

    expect(submission.result).toBe("invalid");
    expect(submission.session).toBe(session);
    expect(submission.session.answers).toHaveLength(0);
  });

  it("records valid incorrect answers without showing solutions early", () => {
    const profiles = createDefaultProfiles();
    const session = startExamSession("notes", profiles, 10);
    const question = session.current!;
    const expected = practiceAnswerLabel(question, profiles.notes.settings);
    const wrong = expected === "C" ? "D" : "C";
    const submission = submitExamAnswer(session, wrong);

    expect(submission.result).toBe("incorrect");
    expect(submission.session.answers).toHaveLength(1);

    expect(submission.session.answers[0]).toMatchObject({
      givenAnswer: wrong,
      expectedAnswer: expected,
      correct: false,
      sourceMode: "notes",
    });

    expect(submission.session.current).not.toBeNull();
  });

  it("finishes after the exact number of questions", () => {
    const profiles = createDefaultProfiles();
    let exam = startExamSession("notes", profiles, 10);

    for (let index = 0; index < 10; index++) {
      expect(exam.current).not.toBeNull();

      const answer = practiceAnswerLabel(
        exam.current!,
        profiles.notes.settings,
      );

      const submission = submitExamAnswer(exam, answer);

      expect(submission.result).toBe("correct");
      exam = submission.session;
    }

    expect(exam.current).toBeNull();
    expect(exam.answers).toHaveLength(10);
    expect(examCorrectCount(exam)).toBe(10);
    expect(examAccuracy(exam)).toBe(100);

    const repeated = submitExamAnswer(exam, "C");

    expect(repeated.session).toBe(exam);
    expect(exam.answers).toHaveLength(10);
  });

  it("calculates exam accuracy correctly", () => {
    const profiles = createDefaultProfiles();
    let exam = startExamSession("notes", profiles, 10);

    for (let index = 0; index < 10; index++) {
      const expected = practiceAnswerLabel(
        exam.current!,
        profiles.notes.settings,
      );

      const answer = index < 8 ? expected : expected === "C" ? "D" : "C";

      exam = submitExamAnswer(exam, answer).session;
    }

    expect(exam.current).toBeNull();
    expect(examCorrectCount(exam)).toBe(8);
    expect(examAccuracy(exam)).toBe(80);
  });

  it("does not change ordinary practice statistics", () => {
    const profiles = createDefaultProfiles();
    profiles.notes.total.correct = 12;
    profiles.notes.total.incorrect = 3;

    const before = structuredClone(profiles);
    const exam = startExamSession("notes", profiles, 10);

    submitExamAnswer(
      exam,
      practiceAnswerLabel(exam.current!, profiles.notes.settings),
    );

    expect(profiles).toEqual(before);
    expect(profiles.notes.total.correct).toBe(12);
    expect(profiles.notes.total.incorrect).toBe(3);
  });

  it("supports mixed practice and its original settings", () => {
    const profiles = createDefaultProfiles();

    profiles.mixed.settings.mixedModes = ["chords"];
    profiles.chords.settings.chordLevel = "sevenths";

    const exam = startExamSession("mixed", profiles, 10);

    expect(exam.current?.kind).toBe("chord");

    const sourceMode = questionSourceMode(exam.mode, exam.current!);

    expect(sourceMode).toBe("chords");

    const answer = practiceAnswerLabel(exam.current!, profiles.chords.settings);
    const submission = submitExamAnswer(exam, answer);

    expect(submission.result).toBe("correct");
    expect(submission.session.answers[0].sourceMode).toBe("chords");
    expect(profiles.mixed.total.correct).toBe(0);
    expect(profiles.chords.total.correct).toBe(0);
  });

  it("uses the selected octave notation throughout the exam", () => {
    const profiles = createDefaultProfiles();

    profiles.notes.settings.answerMode = "letter-octave";

    const exam = startExamSession("notes", profiles, 10, "traditional");

    expect(exam.octaveNotation).toBe("traditional");
    expect(exam.current?.kind).toBe("note");

    const answer = practiceAnswerLabel(
      exam.current!,
      profiles.notes.settings,
      "traditional",
    );

    const submission = submitExamAnswer(exam, answer);

    expect(submission.result).toBe("correct");

    expect(submission.session.answers[0].expectedAnswer).toBe(answer);

    expect(submission.session.octaveNotation).toBe("traditional");
  });
});
