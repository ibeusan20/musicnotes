import { describe, expect, it } from "vitest";
import { CLEFS, DEFAULT_SETTINGS } from "../src/domain/music";
import { midiNumber } from "../src/domain/audio";
import { MAJOR_KEYS, soundingScaleNotes } from "../src/domain/scales";
import {
  SCALE_DEGREES, solmizationScale, solmizationAnswer,
  checkSolmizationAnswer, generateSolmizationQuestion,
  type SolmizationQuestion,
} from "../src/domain/solmization";
import { practicePlaybackEvents } from "../src/domain/playback";
import { checkPracticeAnswer, practiceAnswerLabel } from "../src/domain/exercises";
import { createDefaultProfiles, createPracticeState, practiceReducer } from "../src/domain/practice";
import { decodeStoredDataV2 } from "../src/lib/storage";
import { parseBackupJson, serializeBackup } from "../src/lib/backup";
import { createPaperExam } from "../src/domain/paperExam";
import { startExamSession, submitExamAnswer } from "../src/domain/exam";

const settings = { ...DEFAULT_SETTINGS, practiceMode: "solmization" } as const;

describe("Movable-do solfège", () => {
  it.each(["major", "minor"] as const)("maps every key, clef and degree in %s", (quality) => {
    const expected = quality === "major"
      ? ["do", "re", "mi", "fa", "sol", "la", "si"]
      : ["do", "re", "me", "fa", "sol", "le", "te"];
    const intervals = quality === "major"
      ? [0, 2, 4, 5, 7, 9, 11]
      : [0, 2, 3, 5, 7, 8, 10];

    for (const keySignature of MAJOR_KEYS) {
      for (const clef of CLEFS) {
        for (const degree of SCALE_DEGREES) {
          const value: SolmizationQuestion = { keySignature, quality, clef, degree };
          const question = { kind: "solmization", value } as const;
          const written = solmizationScale(value).notes[degree - 1];
          const events = practicePlaybackEvents(question);
          const pitches = soundingScaleNotes(solmizationScale(value));
          expect(events[0].notes).toEqual([pitches[0]]);
          expect(events[1].notes).toEqual([pitches[degree - 1]]);
          expect(events[1].start).toBeGreaterThan(events[0].duration);
          expect(midiNumber(events[1].notes[0]) - midiNumber(events[0].notes[0]))
            .toBe(intervals[degree - 1]);
          expect(written.accidental).toBe("none");
          for (const naming of ["croatian", "international", "solfege"] as const) {
            expect(practiceAnswerLabel(question, settings, "traditional", naming))
              .toBe(expected[degree - 1]);
            expect(checkPracticeAnswer(expected[degree - 1], question, settings, "scientific", "international", naming))
              .toBe("correct");
          }
        }
      }
    }
  });

  it("normalizes common syllables without accepting absolute pitches or other degrees", () => {
    const fifth: SolmizationQuestion = { keySignature: "D", quality: "major", clef: "treble", degree: 5 };
    expect(checkSolmizationAnswer(" SO ", fifth)).toBe("correct");
    expect(checkSolmizationAnswer("la", fifth)).toBe("incorrect");
    expect(checkSolmizationAnswer("A", fifth)).toBe("invalid");
    expect(checkSolmizationAnswer("ti", { ...fifth, degree: 7 })).toBe("correct");
    expect(checkSolmizationAnswer("si", { ...fifth, quality: "minor", degree: 7 })).toBe("incorrect");
    expect(solmizationAnswer({ ...fifth, quality: "minor", degree: 3 })).toBe("me");
  });

  it("honors key limits, quality, clef and avoids immediate repetition", () => {
    const options = { ...settings, keyLevel: "minor", maxSharps: 0, maxFlats: 0, clef: "bass" } as const;
    let previous = generateSolmizationQuestion(options);
    for (let i = 0; i < 50; i++) {
      const current = generateSolmizationQuestion(options, previous);
      expect(current).not.toEqual(previous);
      expect(current).toMatchObject({ keySignature: "C", quality: "minor", clef: "bass" });
      previous = current;
    }
  });

  it("keeps older local data and backup profiles intact", () => {
    const profiles = createDefaultProfiles();
    profiles.notes.total.correct = 9;
    for (const profile of Object.values(profiles)) {
      profile.settings.mixedModes = profile.settings.mixedModes.filter((m) => m !== "solmization");
    }
    const ui = { language: "hr", theme: "system", octaveNotation: "traditional", noteNaming: "croatian" } as const;
    const raw = JSON.parse(serializeBackup({ mode: "notes", profiles, legacyTotal: null }, ui));
    delete raw.storage.profiles.solmization;
    const decoded = decodeStoredDataV2(raw.storage)!;
    expect(decoded.profiles.notes.total.correct).toBe(9);
    expect(decoded.profiles.solmization.total.correct).toBe(0);
    expect(decoded.profiles.mixed.settings.mixedModes).not.toContain("solmization");
    expect(parseBackupJson(JSON.stringify(raw)).stored).toEqual(decoded);
    raw.storage.mode = "solmization";
    expect(() => parseBackupJson(JSON.stringify(raw))).toThrow();
    raw.storage.mode = "notes";
    raw.storage.profiles.mixed.settings.mixedModes.push("solmization");
    expect(() => parseBackupJson(JSON.stringify(raw))).toThrow();
  });

  it("records mistakes and progress and round-trips the backup", () => {
    const profiles = createDefaultProfiles();
    const question = { kind: "solmization", value: generateSolmizationQuestion(settings) } as const;
    const state = createPracticeState("solmization", profiles, null, question);
    const answered = practiceReducer(state, { type: "submit", correct: false, date: "2026-12-30" });
    const data = { mode: answered.mode, profiles: answered.profiles, legacyTotal: null,
      mistakes: answered.mistakes, progressHistory: answered.progressHistory };
    const ui = { language: "hr", theme: "system", octaveNotation: "traditional", noteNaming: "croatian" } as const;
    expect(answered.profiles.solmization.total.incorrect).toBe(1);
    expect(answered.profiles.notes.total.incorrect).toBe(0);
    expect(parseBackupJson(serializeBackup(data, ui)).stored).toEqual(data);
    const invalid = JSON.parse(serializeBackup(data, ui));
    invalid.storage.mistakes[0].question.value.degree = 8;
    expect(() => parseBackupJson(JSON.stringify(invalid))).toThrow();
  });

  it("creates and scores online and printable exams", () => {
    const profiles = createDefaultProfiles();
    const paper = createPaperExam("solmization", profiles, 10);
    expect(paper.questions).toHaveLength(10);
    expect(paper.questions.every(({ question }) => question.kind === "solmization")).toBe(true);
    let exam = startExamSession("solmization", profiles, 10);
    while (exam.current) {
      const answer = practiceAnswerLabel(exam.current, settings);
      const submission = submitExamAnswer(exam, answer);
      expect(submission.result).toBe("correct");
      exam = submission.session;
    }
    expect(exam.answers).toHaveLength(10);
    expect(exam.answers.every(({ correct }) => correct)).toBe(true);
    expect(profiles.solmization.total.correct).toBe(0);
  });
});
