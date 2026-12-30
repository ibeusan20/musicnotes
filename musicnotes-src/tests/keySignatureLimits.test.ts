import { describe, expect, it, vi } from "vitest";
import {
  DEFAULT_SETTINGS,
  KEY_SIGNATURE_LIMITS,
  PRACTICE_MODES,
} from "../src/domain/music";
import {
  allowedMajorKeys,
  buildScaleQuestion,
  checkScaleAnswer,
} from "../src/domain/scales";
import {
  generateKeySignatureQuestion,
  checkKeyAnswer,
} from "../src/domain/keys";
import { createDefaultProfiles } from "../src/domain/practice";
import { generateQuestionForMode } from "../src/domain/mixed";
import { practiceAnswerLabel } from "../src/domain/exercises";
import { startExamSession, submitExamAnswer } from "../src/domain/exam";
import { createPaperExam } from "../src/domain/paperExam";
import { decodeStoredDataV2 } from "../src/lib/storage";
import { parseBackupJson, serializeBackup } from "../src/lib/backup";

const sharpKeys = ["G", "D", "A", "E", "B", "F#", "C#"];
const flatKeys = ["F", "Bb", "Eb", "Ab", "Db", "Gb", "Cb"];
const modes = ["keys", "scales", "modes"] as const;

const ui = {
  language: "hr",
  theme: "system",
  octaveNotation: "traditional",
  noteNaming: "croatian",
} as const;

describe("Key signature limits", () => {
  it("selects the exact keys for every combination of limits", () => {
    for (const maxSharps of KEY_SIGNATURE_LIMITS) {
      for (const maxFlats of KEY_SIGNATURE_LIMITS) {
        expect(allowedMajorKeys({ maxSharps, maxFlats })).toEqual([
          ...flatKeys.slice(0, maxFlats).reverse(),
          "C",
          ...sharpKeys.slice(0, maxSharps),
        ]);
      }
    }
  });

  it("allows repetition when only one question is possible", () => {
    const settings = {
      ...DEFAULT_SETTINGS,
      practiceMode: "keys",
      keyLevel: "major",
      clef: "treble",
      maxSharps: 0,
      maxFlats: 0,
    } as const;

    const previous = generateKeySignatureQuestion(settings);

    expect(previous).toEqual({
      keySignature: "C",
      quality: "major",
      clef: "treble",
    });

    expect(generateKeySignatureQuestion(settings, previous)).toEqual(previous);
  });

  it("still avoids repetition when alternatives exist", () => {
    const settings = {
      ...DEFAULT_SETTINGS,
      maxSharps: 0,
      maxFlats: 0,
    } as const;

    const previous = generateKeySignatureQuestion(settings);

    expect(generateKeySignatureQuestion(settings, previous)).not.toEqual(
      previous,
    );
  });

  it.each(modes)(
    "applies limits in %s practice, mixed practice and exams",
    (mode) => {
      const profiles = createDefaultProfiles();
      profiles.mixed.settings.mixedModes = [mode];

      const random = vi.spyOn(Math, "random");

      try {
        for (const [maxSharps, maxFlats, allowed] of [
          [2, 0, ["C", "G", "D"]],
          [0, 2, ["Bb", "F", "C"]],
          [0, 0, ["C"]],
        ] as const) {
          profiles[mode].settings.maxSharps = maxSharps;
          profiles[mode].settings.maxFlats = maxFlats;

          const verify = (
            question: ReturnType<typeof generateQuestionForMode>,
          ) => {
            if (
              question.kind !== "scale" &&
              question.kind !== "key-signature"
            ) {
              throw new Error("Unexpected question type");
            }

            expect(allowed).toContain(question.value.keySignature);
          };

          // Exercise both ends of the candidate pool without relying on chance.
          for (const value of [0, 0.999999]) {
            random.mockReturnValue(value);

            for (const activeMode of [mode, "mixed"] as const) {
              verify(generateQuestionForMode(activeMode, profiles));

              const paper = createPaperExam(activeMode, profiles, 10);

              for (const entry of paper.questions) {
                expect(entry.sourceMode).toBe(mode);
                verify(entry.question);
              }

              let exam = startExamSession(activeMode, profiles, 10);

              for (let i = 0; i < 10; i++) {
                const question = exam.current!;
                verify(question);

                const answer = practiceAnswerLabel(
                  question,
                  profiles[mode].settings,
                );

                const submission = submitExamAnswer(exam, answer);

                expect(submission.result).toBe("correct");
                exam = submission.session;
              }

              expect(exam.current).toBeNull();
            }
          }
        }
      } finally {
        random.mockRestore();
      }
    },
  );

  it("can finish an exam when only one question is possible", () => {
    const profiles = createDefaultProfiles();

    Object.assign(profiles.keys.settings, {
      maxSharps: 0,
      maxFlats: 0,
      keyLevel: "major",
      clef: "treble",
    });

    const paper = createPaperExam("keys", profiles, 50);

    expect(paper.answerKey).toEqual(Array(50).fill("C-dur"));

    let exam = startExamSession("keys", profiles, 50);

    for (let i = 0; i < 50; i++) {
      const submission = submitExamAnswer(exam, "C-dur");

      expect(submission.result).toBe("correct");
      exam = submission.session;
    }

    expect(exam.current).toBeNull();
    expect(exam.answers).toHaveLength(50);
  });

  it("does not change musical accidentals or the valid answer vocabulary", () => {
    const settings = {
      ...DEFAULT_SETTINGS,
      practiceMode: "scales",
      scaleLevel: "all",
      maxSharps: 0,
      maxFlats: 0,
    } as const;

    const harmonic = buildScaleQuestion("C", "minor-harmonic", "treble");

    expect(harmonic.notes[6].accidental).toBe("sharp");

    expect(checkScaleAnswer("a-mol harmonijski", harmonic, settings)).toBe(
      "correct",
    );

    expect(checkScaleAnswer("G-dur", harmonic, settings)).toBe("incorrect");

    expect(
      checkKeyAnswer("G-dur", {
        keySignature: "C",
        quality: "major",
        clef: "treble",
      }),
    ).toBe("incorrect");
  });
});

describe("Key signature limit persistence", () => {
  function sample() {
    return {
      mode: "keys" as const,
      profiles: createDefaultProfiles(),
      legacyTotal: null,
    };
  }

  it("defaults older storage and backups to the full range", () => {
    const backup = JSON.parse(serializeBackup(sample(), ui));

    for (const mode of PRACTICE_MODES) {
      delete backup.storage.profiles[mode].settings.maxSharps;
      delete backup.storage.profiles[mode].settings.maxFlats;
    }

    backup.storage.profiles.keys.total.correct = 12;

    const stored = decodeStoredDataV2(backup.storage)!;

    expect(parseBackupJson(JSON.stringify(backup)).stored).toEqual(stored);
    expect(stored.profiles.keys.total.correct).toBe(12);

    for (const mode of PRACTICE_MODES) {
      expect(stored.profiles[mode].settings.maxSharps).toBe(7);
      expect(stored.profiles[mode].settings.maxFlats).toBe(7);
    }
  });

  it("round-trips independent limits, including zero", () => {
    const original = sample();

    original.profiles.keys.settings.maxSharps = 0;
    original.profiles.scales.settings.maxFlats = 3;
    original.profiles.modes.settings.maxSharps = 1;

    const backup = serializeBackup(original, ui);

    expect(parseBackupJson(backup).stored).toEqual(original);

    expect(decodeStoredDataV2(JSON.parse(backup).storage)).toEqual(original);
  });

  it.each([-1, 8, 1.5, "2", null, true])(
    "normalizes invalid stored limits but rejects invalid backup values: %s",
    (value) => {
      const backup = JSON.parse(serializeBackup(sample(), ui));
      const settings = backup.storage.profiles.keys.settings;

      settings.maxSharps = value;
      settings.maxFlats = value;

      const parsed = decodeStoredDataV2(backup.storage)!;

      expect(parsed.profiles.keys.settings.maxSharps).toBe(7);
      expect(parsed.profiles.keys.settings.maxFlats).toBe(7);

      expect(() => parseBackupJson(JSON.stringify(backup))).toThrow(
        "Invalid profile: keys",
      );
    },
  );
});
