import { describe, expect, it } from "vitest";
import { translations } from "../src/i18n/translations";
import {
  formatLocalizedPracticeAnswer,
  practiceAnswerCopy,
} from "../src/i18n/practicecopy";
import {
  practiceAnswerLabel,
  generatePracticeQuestion,
  checkPracticeAnswer,
  type PracticeQuestion,
} from "../src/domain/exercises";
import { DEFAULT_SETTINGS } from "../src/domain/music";
import {
  buildScaleQuestion,
  MAJOR_KEYS,
  MODE_TYPES,
  SCALE_TYPES,
} from "../src/domain/scales";
import type { NoteNaming } from "../src/domain/noteNaming";

const systems: NoteNaming[] = ["croatian", "international", "solfege"];

describe("English localization", () => {
  it("uses equivalent translation keys and translates both key prompts", () => {
    expect(Object.keys(translations.en).sort()).toEqual(
      Object.keys(translations.hr).sort(),
    );
    expect(translations.en.keyQuestionMajor).toBe(
      "Which major key matches this key signature?",
    );
    expect(translations.en.keyQuestionMinor).toBe(
      "Which minor key matches this key signature?",
    );
    expect(translations.en.keyQuestionMajor).not.toBe(
      translations.hr.keyQuestionMajor,
    );
    expect(translations.en.keyQuestionMinor).not.toBe(
      translations.hr.keyQuestionMinor,
    );
  });

  it.each([
    ["croatian", "B-dur", "B major"],
    ["international", "Bb-dur", "Bb major"],
    ["solfege", "Sib-dur", "Sib major"],
  ] as const)(
    "localizes terminology without changing %s pitch spelling",
    (naming, hr, en) => {
      const question: PracticeQuestion = {
        kind: "key-signature",
        value: { keySignature: "Bb", quality: "major", clef: "treble" },
      };
      const settings = { ...DEFAULT_SETTINGS, practiceMode: "keys" } as const;
      const canonical = practiceAnswerLabel(
        question,
        settings,
        "scientific",
        naming,
      );
      expect(canonical).toBe(hr);
      expect(
        formatLocalizedPracticeAnswer(
          question,
          canonical,
          "croatian",
          naming,
          "hr",
        ),
      ).toBe(hr);
      expect(
        formatLocalizedPracticeAnswer(
          question,
          canonical,
          "international",
          naming,
          "en",
        ),
      ).toBe(en);
      for (const answer of [hr, en]) {
        expect(
          checkPracticeAnswer(
            answer,
            question,
            settings,
            "scientific",
            "international",
            naming,
          ),
        ).toBe("correct");
      }
    },
  );

  it.each(systems)(
    "accepts every localized scale, mode and key label in %s",
    (naming) => {
      for (const key of MAJOR_KEYS) {
        for (const type of [...SCALE_TYPES, ...MODE_TYPES]) {
          const question: PracticeQuestion = {
            kind: "scale",
            value: buildScaleQuestion(key, type, "treble"),
          };
          const settings = {
            ...DEFAULT_SETTINGS,
            practiceMode: MODE_TYPES.some((mode) => mode === type)
              ? "modes"
              : "scales",
            scaleLevel: "all",
          } as const;
          const canonical = practiceAnswerLabel(
            question,
            settings,
            "scientific",
            naming,
          );
          const english = formatLocalizedPracticeAnswer(
            question,
            canonical,
            "international",
            naming,
            "en",
          );
          expect(english).not.toBe(canonical);
          expect(
            checkPracticeAnswer(
              english,
              question,
              settings,
              "scientific",
              "international",
              naming,
            ),
          ).toBe("correct");
          expect(
            checkPracticeAnswer(
              canonical,
              question,
              settings,
              "scientific",
              "international",
              naming,
            ),
          ).toBe("correct");
        }
        for (const quality of ["major", "minor"] as const) {
          const question: PracticeQuestion = {
            kind: "key-signature",
            value: { keySignature: key, quality, clef: "treble" },
          };
          const settings = {
            ...DEFAULT_SETTINGS,
            practiceMode: "keys",
          } as const;
          const canonical = practiceAnswerLabel(
            question,
            settings,
            "scientific",
            naming,
          );
          const english = formatLocalizedPracticeAnswer(
            question,
            canonical,
            "international",
            naming,
            "en",
          );
          expect(
            checkPracticeAnswer(
              english,
              question,
              settings,
              "scientific",
              "international",
              naming,
            ),
          ).toBe("correct");
        }
      }
    },
  );

  it("still requires the minor form in advanced exercises", () => {
    const question: PracticeQuestion = {
      kind: "scale",
      value: buildScaleQuestion("C", "minor-harmonic", "treble"),
    };
    const settings = {
      ...DEFAULT_SETTINGS,
      practiceMode: "scales",
      scaleLevel: "all",
    } as const;
    expect(checkPracticeAnswer("a minor", question, settings)).toBe("invalid");
    expect(checkPracticeAnswer("a harmonic minor", question, settings)).toBe(
      "correct",
    );
  });

  it("preserves intentionally selected note and chord codes", () => {
    const note: PracticeQuestion = {
      kind: "note",
      value: { letter: "B", accidental: "none", octave: 4, clef: "treble" },
    };
    expect(
      formatLocalizedPracticeAnswer(
        note,
        "H",
        "international",
        "croatian",
        "en",
      ),
    ).toBe("H");
    const settings = { ...DEFAULT_SETTINGS, practiceMode: "chords" } as const;
    const chord = generatePracticeQuestion(settings);
    const code = practiceAnswerLabel(chord, settings);
    expect(
      formatLocalizedPracticeAnswer(
        chord,
        code,
        "international",
        "croatian",
        "en",
      ),
    ).toBe(code);
    expect(
      practiceAnswerCopy("modes", "letter", "traditional", "croatian").invalid,
    ).toBe("invalidMode");
  });
});
