import { describe, expect, it } from "vitest";
import {
  ACCIDENTALS,
  DEFAULT_SETTINGS,
  LETTERS,
  type Question,
} from "../src/domain/music";
import { namedPitch, type NoteNaming } from "../src/domain/noteNaming";
import { checkAnswer } from "../src/domain/quiz";
import { formatTraditionalNote } from "../src/domain/octaveNotation";
import {
  checkPracticeAnswer,
  practiceAnswerLabel,
} from "../src/domain/exercises";
import {
  buildScaleQuestion,
  checkScaleAnswer,
  MAJOR_KEYS,
  MODE_TYPES,
  SCALE_TYPES,
  scaleAnswerLabel,
} from "../src/domain/scales";
import { checkKeyAnswer, keyAnswerLabel } from "../src/domain/keys";
import { createDefaultProfiles } from "../src/domain/practice";
import { startExamSession, submitExamAnswer } from "../src/domain/exam";
import { createPaperExam } from "../src/domain/paperExam";

const B: Question = {
  letter: "B",
  octave: 4,
  accidental: "none",
  clef: "treble",
};
const Bb: Question = { ...B, accidental: "flat" };
const international = "international";
const systems: NoteNaming[] = ["croatian", international];

describe("Note naming", () => {
  it("preserves Croatian B/H semantics by default", () => {
    expect(checkAnswer("H", B, "letter")).toBe("correct");
    expect(checkAnswer("B", B, "letter")).toBe("incorrect");
    expect(checkAnswer("B", Bb, "letter")).toBe("correct");
    expect(checkAnswer("hes", Bb, "letter")).toBe("correct");
  });

  it("distinguishes B natural and B flat internationally", () => {
    expect(namedPitch(B, international)).toBe("B");
    expect(namedPitch(Bb, international)).toBe("Bb");
    expect(checkAnswer("B", B, "letter", "scientific", international)).toBe(
      "correct",
    );
    expect(checkAnswer("B", Bb, "letter", "scientific", international)).toBe(
      "incorrect",
    );
    expect(checkAnswer("B♭", Bb, "letter", "scientific", international)).toBe(
      "correct",
    );
    expect(checkAnswer("H", B, "letter", "scientific", international)).toBe(
      "invalid",
    );
    expect(checkAnswer("B♮", B, "letter", "scientific", international)).toBe(
      "correct",
    );
  });

  it.each([
    ["sharp", "B#", "B♯"],
    ["flat", "Bb", "B♭"],
    ["double-sharp", "B##", "B𝄪"],
    ["double-sharp", "B##", "Bx"],
    ["double-flat", "Bbb", "B𝄫"],
    ["natural", "B", "Bn"],
  ] as const)("accepts %s symbols (%s, %s)", (accidental, ascii, alias) => {
    const pitch = { ...B, accidental };
    for (const name of [ascii, alias]) {
      expect(
        checkAnswer(name, pitch, "letter", "scientific", international),
      ).toBe("correct");
      expect(
        checkAnswer(
          name + "4",
          pitch,
          "letter-octave",
          "scientific",
          international,
        ),
      ).toBe("correct");
      expect(
        checkAnswer(
          name[0].toLowerCase() + name.slice(1) + "1",
          pitch,
          "letter-octave",
          "traditional",
          international,
        ),
      ).toBe("correct");
    }
  });

  it("preserves case-sensitive traditional octaves", () => {
    expect(formatTraditionalNote(Bb, international)).toBe("bb1");
    expect(formatTraditionalNote({ ...Bb, octave: 2 }, international)).toBe(
      "Bb",
    );
    expect(
      checkAnswer("b♭1", Bb, "letter-octave", "traditional", international),
    ).toBe("correct");
    expect(
      checkAnswer("Bb1", Bb, "letter-octave", "traditional", international),
    ).toBe("invalid");
    expect(
      checkAnswer("b", Bb, "letter-octave", "traditional", international),
    ).toBe("incorrect");
  });

  it.each(systems)(
    "round-trips every written pitch and octave in %s",
    (naming) => {
      for (const letter of LETTERS) {
        for (const accidental of ACCIDENTALS) {
          for (let octave = 0; octave <= 8; octave++) {
            const question = {
              kind: "note",
              value: { letter, accidental, octave, clef: "treble" },
            } as const;

            for (const answerMode of ["letter", "letter-octave"] as const) {
              for (const notation of ["traditional", "scientific"] as const) {
                const settings = { ...DEFAULT_SETTINGS, answerMode };
                const answer = practiceAnswerLabel(
                  question,
                  settings,
                  notation,
                  naming,
                );
                expect(
                  checkPracticeAnswer(
                    answer,
                    question,
                    settings,
                    notation,
                    "croatian",
                    naming,
                  ),
                ).toBe("correct");
              }
            }
          }
        }
      }
    },
  );
});

describe("Tonal answers", () => {
  it("does not discard accidentals or confuse B and Bb", () => {
    const bb = {
      keySignature: "Bb",
      quality: "major",
      clef: "treble",
    } as const;
    const b = { ...bb, keySignature: "B" } as const;
    const c = { ...bb, keySignature: "C" } as const;
    const cis = { ...bb, keySignature: "C#" } as const;
    expect(keyAnswerLabel(bb, international)).toBe("Bb-dur");
    expect(checkKeyAnswer("B♭ major", bb, international)).toBe("correct");
    expect(checkKeyAnswer("B major", bb, international)).toBe("incorrect");
    expect(checkKeyAnswer("B-dur", b, international)).toBe("correct");
    expect(checkKeyAnswer("Bb-dur", b, international)).toBe("incorrect");
    expect(checkKeyAnswer("C♯ major", cis, international)).toBe("correct");
    expect(checkKeyAnswer("C#-dur", c, international)).toBe("incorrect");
    expect(checkKeyAnswer("C#-dur", c, "croatian")).toBe("invalid");
    expect(checkKeyAnswer("B-dur", bb, "croatian")).toBe("correct");
  });

  it.each(systems)("round-trips all scales and modes in %s", (naming) => {
    for (const key of MAJOR_KEYS) {
      for (const type of [...SCALE_TYPES, ...MODE_TYPES]) {
        const question = buildScaleQuestion(key, type, "treble");
        const settings = {
          ...DEFAULT_SETTINGS,
          practiceMode: MODE_TYPES.some((mode) => mode === type)
            ? "modes"
            : "scales",
          scaleLevel: "all",
        } as const;
        expect(
          checkScaleAnswer(
            scaleAnswerLabel(question, naming),
            question,
            settings,
            naming,
          ),
        ).toBe("correct");
      }

      for (const quality of ["major", "minor"] as const) {
        const question = {
          keySignature: key,
          quality,
          clef: "treble",
        } as const;
        expect(
          checkKeyAnswer(keyAnswerLabel(question, naming), question, naming),
        ).toBe("correct");
      }
    }
  });

  it("accepts English and Croatian scale and mode terms with international note names", () => {
    const scale = buildScaleQuestion("A", "minor-harmonic", "treble");
    const settings = {
      ...DEFAULT_SETTINGS,
      practiceMode: "scales",
      scaleLevel: "all",
    } as const;
    expect(scaleAnswerLabel(scale, international)).toBe("F#-mol (harmonijski)");
    expect(
      checkScaleAnswer("F♯ harmonic minor", scale, settings, international),
    ).toBe("correct");
    expect(
      checkScaleAnswer("fis harmonijski mol", scale, settings, international),
    ).toBe("invalid");
    expect(
      checkScaleAnswer("F# harmonijski mol", scale, settings, international),
    ).toBe("correct");
    expect(checkScaleAnswer("F# minor", scale, settings, international)).toBe(
      "invalid",
    );
    const mode = buildScaleQuestion("Ab", "dorian", "treble");
    expect(
      checkScaleAnswer(
        "B♭ Dorian",
        mode,
        { ...settings, practiceMode: "modes" },
        international,
      ),
    ).toBe("correct");
    expect(
      checkScaleAnswer(
        "B Dorian",
        mode,
        { ...settings, practiceMode: "modes" },
        international,
      ),
    ).toBe("incorrect");
  });
});

describe("Exam notation", () => {
  it("uses the frozen naming preference for validation and exam results", () => {
    const profiles = createDefaultProfiles();
    const exam = {
      ...startExamSession("notes", profiles, 10, "scientific", international),
      current: { kind: "note", value: Bb } as const,
    };
    const submission = submitExamAnswer(exam, "B♭");
    expect(submission.result).toBe("correct");
    expect(submission.session.answers[0].expectedAnswer).toBe("Bb");
    expect(submission.session.noteNaming).toBe(international);
  });

  it("generates a consistent mixed printable answer key", () => {
    const profiles = createDefaultProfiles();
    const paper = createPaperExam(
      "mixed",
      profiles,
      20,
      "traditional",
      international,
    );
    expect(paper.noteNaming).toBe(international);
    paper.questions.forEach(({ question, sourceMode }, index) => {
      expect(
        checkPracticeAnswer(
          paper.answerKey[index],
          question,
          profiles[sourceMode].settings,
          paper.octaveNotation,
          "croatian",
          paper.noteNaming,
        ),
      ).toBe("correct");
    });
  });
});
