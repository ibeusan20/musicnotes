import { describe, expect, it } from "vitest";

import {
  ACCIDENTALS,
  LETTERS,
  DEFAULT_SETTINGS,
  type Question,
} from "../src/domain/music";

import {
  formatTraditionalNote,
  normalizeTraditionalNoteAnswer,
} from "../src/domain/octaveNotation";

import { checkAnswer } from "../src/domain/quiz";

import {
  checkPracticeAnswer,
  practiceAnswerLabel,
  type PracticeQuestion,
} from "../src/domain/exercises";

function note(
  letter: Question["letter"],
  octave: number,
  accidental: Question["accidental"] = "none",
): Question {
  return {
    letter,
    octave,
    accidental,
    clef: "treble",
  };
}

describe("Traditional octave notation", () => {
  it.each([
    [0, "2C"],
    [1, "1C"],
    [2, "C"],
    [3, "c"],
    [4, "c1"],
    [5, "c2"],
    [6, "c3"],
    [7, "c4"],
    [8, "c5"],
  ] as const)("formats C%d as %s", (octave, expected) => {
    expect(formatTraditionalNote(note("C", octave))).toBe(expected);
  });

  it("formats Croatian accidentals correctly", () => {
    expect(formatTraditionalNote(note("C", 4, "sharp"))).toBe("cis1");
    expect(formatTraditionalNote(note("F", 2, "sharp"))).toBe("Fis");
    expect(formatTraditionalNote(note("E", 2, "flat"))).toBe("Es");
    expect(formatTraditionalNote(note("B", 4, "flat"))).toBe("hes1");
    expect(formatTraditionalNote(note("C", 0, "sharp"))).toBe("2Cis");
    expect(formatTraditionalNote(note("C", 4, "double-sharp"))).toBe("cisis1");
  });

  it("accepts every supported note in every octave", () => {
    for (const letter of LETTERS) {
      for (const accidental of ACCIDENTALS) {
        for (let octave = 0; octave <= 8; octave++) {
          const question = note(letter, octave, accidental);

          const answer = formatTraditionalNote(question);

          expect(
            checkAnswer(answer, question, "letter-octave", "traditional"),
          ).toBe("correct");
        }
      }
    }
  });

  it("distinguishes uppercase and lowercase octaves", () => {
    const greatC = note("C", 2);
    const smallC = note("C", 3);
    const middleC = note("C", 4);

    expect(checkAnswer("C", greatC, "letter-octave", "traditional")).toBe("correct",);
    expect(checkAnswer("c", smallC, "letter-octave", "traditional")).toBe("correct",);
    expect(checkAnswer("c1", middleC, "letter-octave", "traditional")).toBe("correct",);
    expect(checkAnswer("c", greatC, "letter-octave", "traditional")).toBe("incorrect",);
    expect(checkAnswer("C", smallC, "letter-octave", "traditional")).toBe("incorrect",);
    expect(checkAnswer("c2", middleC, "letter-octave", "traditional")).toBe("incorrect",);
  });

  it("rejects malformed or mixed octave conventions", () => {
    const middleC = note("C", 4);

    for (const answer of ["", "C1", "C4", "1c", "2c", "not-a-note"]) {
      expect(
        checkAnswer(answer, middleC, "letter-octave", "traditional"),
        answer,
      ).toBe("invalid");
    }

    expect(checkAnswer("cis4", middleC, "letter-octave", "traditional")).toBe(
      "incorrect",
    );

    expect(normalizeTraditionalNoteAnswer("C4")).toBeNull();
  });

  it("supports B as an alias for H-flat", () => {
    expect(
      checkAnswer("B", note("B", 2, "flat"), "letter-octave", "traditional"),
    ).toBe("correct");

    expect(
      checkAnswer("b1", note("B", 4, "flat"), "letter-octave", "traditional"),
    ).toBe("correct");

    expect(
      checkAnswer("B", note("B", 2, "none"), "letter-octave", "traditional"),
    ).toBe("incorrect");
  });

  it("retains scientific notation behavior", () => {
    const middleC = note("C", 4);

    expect(checkAnswer("C4", middleC, "letter-octave")).toBe("correct");
    expect(checkAnswer("c4", middleC, "letter-octave")).toBe("correct");
    expect(checkAnswer("c1", middleC, "letter-octave", "traditional")).toBe(
      "correct",
    );
  });

  it("keeps letter-only answers case-insensitive", () => {
    const greatC = note("C", 2);

    expect(checkAnswer("C", greatC, "letter", "traditional")).toBe("correct");
    expect(checkAnswer("c", greatC, "letter", "traditional")).toBe("correct");
  });

  it("uses the selected notation in practice routing", () => {
    const settings = {
      ...DEFAULT_SETTINGS,
      answerMode: "letter-octave" as const,
    };

    const question: PracticeQuestion = {
      kind: "note",
      value: note("C", 4),
    };

    expect(practiceAnswerLabel(question, settings, "scientific")).toBe("C4");
    expect(practiceAnswerLabel(question, settings, "traditional")).toBe("c1");
    expect(checkPracticeAnswer("c1", question, settings, "traditional")).toBe(
      "correct",
    );

    expect(checkPracticeAnswer("C4", question, settings, "traditional")).toBe(
      "invalid",
    );
  });

  it("rejects octaves outside the defined range", () => {
    expect(() => formatTraditionalNote(note("C", -1))).toThrow(RangeError);
    expect(() => formatTraditionalNote(note("C", 9))).toThrow(RangeError);
  });
});
