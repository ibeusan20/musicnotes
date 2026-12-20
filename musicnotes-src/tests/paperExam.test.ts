import { describe, expect, it } from "vitest";
import { createDefaultProfiles } from "../src/domain/practice";
import { createPaperExam } from "../src/domain/paperExam";
import { PRACTICE_MODES, EXERCISE_MODES } from "../src/domain/music";
import {
  checkPracticeAnswer,
  practiceAnswerLabel,
} from "../src/domain/exercises";

describe("Printable exams", () => {
  it.each([10, 20, 50] as const)("generates exactly %i questions", (length) => {
    const profiles = createDefaultProfiles();

    const paper = createPaperExam("notes", profiles, length);

    expect(paper.length).toBe(length);
    expect(paper.questions).toHaveLength(length);
    expect(paper.answerKey).toHaveLength(length);
  });

  it("supports all existing practice modes", () => {
    const profiles = createDefaultProfiles();

    for (const mode of PRACTICE_MODES) {
      const paper = createPaperExam(mode, profiles, 10);

      expect(paper.questions).toHaveLength(10);

      for (const item of paper.questions) {
        expect(EXERCISE_MODES).toContain(item.sourceMode);
      }
    }
  });

  it("uses only the selected mixed exercise types", () => {
    const profiles = createDefaultProfiles();

    profiles.mixed.settings.mixedModes = ["notes", "chords"];

    const paper = createPaperExam("mixed", profiles, 50);

    for (const item of paper.questions) {
      expect(["notes", "chords"]).toContain(item.sourceMode);

      expect(["note", "chord"]).toContain(item.question.kind);
    }
  });

  it("retains the requested key quality", () => {
    const profiles = createDefaultProfiles();
    profiles.keys.settings.keyLevel = "minor";

    const paper = createPaperExam("keys", profiles, 10);

    for (const item of paper.questions) {
      expect(item.question.kind).toBe("key-signature");

      if (item.question.kind === "key-signature") {
        expect(item.question.value.quality).toBe("minor");
      }
    }
  });

  it("preserves the note octave requirement", () => {
    const profiles = createDefaultProfiles();

    profiles.notes.settings.answerMode = "letter-octave";

    const paper = createPaperExam("notes", profiles, 10);

    expect(paper.notesRequireOctave).toBe(true);
  });

  it("does not change existing statistics", () => {
    const profiles = createDefaultProfiles();

    profiles.notes.total.correct = 23;
    profiles.chords.total.incorrect = 7;

    const before = structuredClone(profiles);

    createPaperExam("mixed", profiles, 20);

    expect(profiles).toEqual(before);
  });

  it("does not embed solutions into worksheet entries", () => {
    const profiles = createDefaultProfiles();
    const paper = createPaperExam("chords", profiles, 10);

    for (const item of paper.questions) {
      expect("expectedAnswer" in item).toBe(false);
      expect("givenAnswer" in item).toBe(false);
    }
  });

  it("retains the selected octave notation for printing", () => {
    const profiles = createDefaultProfiles();

    profiles.notes.settings.answerMode = "letter-octave";

    const paper = createPaperExam("notes", profiles, 10, "traditional");

    expect(paper.octaveNotation).toBe("traditional");
    expect(paper.notesRequireOctave).toBe(true);
    expect(paper.questions).toHaveLength(10);
  });

  it.each(PRACTICE_MODES)(
    "generates correct ordered answers for %s",
    (mode) => {
      const profiles = createDefaultProfiles();
      profiles.notes.settings.answerMode = "letter-octave";
      profiles.mixed.settings.mixedModes = [...EXERCISE_MODES];

      const paper = createPaperExam(mode, profiles, 20, "traditional");

      expect(paper.answerKey).toHaveLength(paper.questions.length);

      paper.questions.forEach(({ question, sourceMode }, index) => {
        const settings = profiles[sourceMode].settings;
        const answer = paper.answerKey[index];

        expect(answer).toBe(
          practiceAnswerLabel(question, settings, "traditional"),
        );

        expect(
          checkPracticeAnswer(answer, question, settings, "traditional"),
        ).toBe("correct");
      });
    },
  );

  it.each(["scientific", "traditional"] as const)(
    "preserves %s note answers when settings change",
    (octaveNotation) => {
      const profiles = createDefaultProfiles();
      profiles.notes.settings.answerMode = "letter-octave";

      const paper = createPaperExam("notes", profiles, 10, octaveNotation);

      const expected = paper.questions.map(({ question }) =>
        practiceAnswerLabel(question, profiles.notes.settings, octaveNotation),
      );

      profiles.notes.settings.answerMode = "letter";

      expect(paper.answerKey).toEqual(expected);
    },
  );
});
