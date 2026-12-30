import { describe, expect, it } from "vitest";
import { buildChordQuestion } from "../src/domain/chords";
import {
  checkPracticeAnswer,
  practiceAnswerLabel,
  type PracticeQuestion,
} from "../src/domain/exercises";
import {
  createMistake,
  MAX_MISTAKES,
  mistakeKey,
  mistakeSettings,
  rememberMistake,
  type Mistake,
} from "../src/domain/mistakes";
import {
  DEFAULT_SETTINGS,
  type ExerciseMode,
  type Question,
  PRACTICE_MODES,
} from "../src/domain/music";
import {
  createDefaultProfiles,
  createPracticeState,
  practiceReducer,
} from "../src/domain/practice";
import { buildScaleQuestion } from "../src/domain/scales";
import {
  MAX_BACKUP_SIZE,
  parseBackupJson,
  serializeBackup,
} from "../src/lib/backup";
import { decodeMistakes } from "../src/lib/mistakeStorage";
import { decodeStoredDataV2 } from "../src/lib/storage";
import {
  localDateKey,
  shiftDate,
  PROGRESS_RETENTION_DAYS,
  type ProgressHistory,
} from "../src/domain/progress";

const c4: Question = {
  letter: "C",
  octave: 4,
  clef: "treble",
  accidental: "none",
};

const note: PracticeQuestion = {
  kind: "note",
  value: c4,
};

const settings = {
  ...DEFAULT_SETTINGS,
  answerMode: "letter-octave",
  scaleLevel: "all",
  chordLevel: "all",
} as const;

const questions: [ExerciseMode, PracticeQuestion][] = [
  ["notes", note],
  [
    "intervals",
    {
      kind: "interval",
      value: {
        first: c4,
        second: { ...c4, letter: "E" },
      },
    },
  ],
  [
    "scales",
    {
      kind: "scale",
      value: buildScaleQuestion("C", "minor-harmonic", "treble"),
    },
  ],
  [
    "modes",
    {
      kind: "scale",
      value: buildScaleQuestion("F", "dorian", "alto"),
    },
  ],
  [
    "chords",
    {
      kind: "chord",
      value: buildChordQuestion("major", 1, c4)!,
    },
  ],
  [
    "keys",
    {
      kind: "key-signature",
      value: {
        keySignature: "Bb",
        quality: "minor",
        clef: "bass",
      },
    },
  ],
];

const create = (question: PracticeQuestion = note) =>
  createMistake("notes", question, settings, "traditional", false);

describe("Mistake collection and review", () => {
  it.each(questions)(
    "records %s questions including their mixed source mode",
    (mode, question) => {
      const profiles = createDefaultProfiles();

      profiles[mode].settings = {
        ...profiles[mode].settings,
        answerMode: "letter-octave",
        scaleLevel: "all",
        chordLevel: "all",
      };

      const mixed = { ...question, sourceMode: mode };

      const initial = createPracticeState("mixed", profiles, null, mixed);

      const wrong = practiceReducer(initial, {
        type: "submit",
        date: "2026-12-29",
        correct: false,
        octaveNotation: "traditional",
      });

      expect(wrong.mistakes).toHaveLength(1);
      expect(wrong.mistakes[0].originMode).toBe("mixed");
      expect(wrong.mistakes[0].question).toEqual(mixed);
      expect(wrong.profiles.mixed.total.incorrect).toBe(1);

      const restored = decodeMistakes(
        JSON.parse(JSON.stringify(wrong.mistakes)),
        true,
      )!;

      expect(restored).toEqual(wrong.mistakes);

      const mistake = restored[0];
      const context = mistakeSettings(mistake);

      expect(context.practiceMode).toBe(mode);

      const answer = practiceAnswerLabel(
        mistake.question,
        context,
        mistake.octaveNotation,
      );

      expect(
        checkPracticeAnswer(
          answer,
          mistake.question,
          context,
          mistake.octaveNotation,
        ),
      ).toBe("correct");
    },
  );

  it("deduplicates equivalent questions, but preserves answer context and origin", () => {
    const a = create();

    const b = createMistake(
      "notes",
      {
        kind: "note",
        value: {
          accidental: "none",
          octave: 4,
          clef: "treble",
          letter: "C",
        },
      },
      settings,
      "traditional",
      false,
    );

    expect(mistakeKey(a)).toBe(mistakeKey(b));
    expect(rememberMistake([a], b)).toEqual([a]);

    const different = createMistake(
      "notes",
      note,
      settings,
      "scientific",
      false,
    );

    expect(rememberMistake([a], different)).toHaveLength(2);

    const mixed = createMistake(
      "mixed",
      { ...note, sourceMode: "notes" },
      settings,
      "traditional",
      false,
    );

    expect(rememberMistake([a], mixed)).toHaveLength(2);
  });

  it("rotates incorrect reviews, removes successful reviews and leaves normal state intact", () => {
    const first = create();

    const second = create({
      kind: "note",
      value: { ...c4, letter: "D" },
    });

    const initial = createPracticeState(
      "notes",
      createDefaultProfiles(),
      null,
      note,
      [first, second],
    );

    let state = practiceReducer(initial, {
      type: "start-review",
    });

    expect(state.review?.current).toBe(first);

    state = practiceReducer(state, {
      type: "submit",
      date: "2026-12-29",
      correct: false,
    });

    expect(state.mistakes).toEqual([second, first]);
    expect(state.review?.stats.incorrect).toBe(1);

    expect(
      practiceReducer(state, {
        type: "submit",
        date: "2026-12-29",
        correct: true,
      }),
    ).toBe(state);

    state = practiceReducer(state, {
      type: "next-review",
    });

    expect(state.review?.current).toBe(second);

    state = practiceReducer(state, {
      type: "submit",
      date: "2026-12-29",
      correct: true,
    });

    expect(state.mistakes).toEqual([first]);

    state = practiceReducer(state, {
      type: "next-review",
    });

    state = practiceReducer(state, {
      type: "submit",
      date: "2026-12-29",
      correct: true,
    });

    expect(state.review?.stats.correct).toBe(2);
    expect(state.mistakes).toEqual([]);

    state = practiceReducer(state, {
      type: "next-review",
    });

    expect(state.review).toBeNull();
    expect(state.profiles).toBe(initial.profiles);
    expect(state.session).toBe(initial.session);
    expect(state.progressHistory).toBe(initial.progressHistory);
    expect(state.question).toBe(initial.question);
    expect(state.phase).toBe(initial.phase);
  });

  it("keeps queued mistakes on session reset and removes only the reset origin mode", () => {
    const mixed = createMistake(
      "mixed",
      { ...note, sourceMode: "notes" },
      settings,
      "traditional",
      false,
    );

    const initial = createPracticeState(
      "notes",
      createDefaultProfiles(),
      null,
      note,
      [create(), mixed],
    );

    const sessionReset = practiceReducer(initial, {
      type: "reset-session",
      question: note,
    });

    expect(sessionReset.mistakes).toHaveLength(2);

    const allReset = practiceReducer(initial, {
      type: "reset-all",
      question: note,
    });

    expect(allReset.mistakes).toEqual([mixed]);

    expect(
      practiceReducer(initial, { type: "start-review" }).review,
    ).not.toBeNull();

    expect(
      practiceReducer(practiceReducer(initial, { type: "start-review" }), {
        type: "stop-review",
      }).mistakes,
    ).toBe(initial.mistakes);
  });

  it("bounds the queue and replaces the oldest distinct item", () => {
    let list: Mistake[] = [];

    for (let i = 0; i <= MAX_MISTAKES; i++) {
      list = rememberMistake(
        list,
        create({
          kind: "note",
          value: {
            ...c4,
            octave: Math.floor(i / 42),
            letter: ["C", "D", "E", "F", "G", "A", "B"][
              Math.floor(i / 6) % 7
            ] as Question["letter"],
            accidental: [
              "none",
              "natural",
              "sharp",
              "flat",
              "double-sharp",
              "double-flat",
            ][i % 6] as Question["accidental"],
          },
        }),
      );
    }

    expect(list).toHaveLength(MAX_MISTAKES);

    expect(list[0].question).toEqual({
      kind: "note",
      value: {
        ...c4,
        octave: 0,
        accidental: "natural",
      },
    });
  });
});

describe("Mistake persistence", () => {
  const ui = {
    language: "hr",
    theme: "system",
    octaveNotation: "traditional",
    noteNaming: "croatian",
  } as const;

  const stored = {
    mode: "notes",
    profiles: createDefaultProfiles(),
    legacyTotal: null,
  } as const;

  it("round-trips backup data and migrates older data without mistakes", () => {
    const data = {
      ...stored,
      mistakes: [create()],
    };

    expect(parseBackupJson(serializeBackup(data, ui)).stored).toEqual(data);

    expect(decodeStoredDataV2({ version: 2, ...data })).toEqual(data);

    expect(parseBackupJson(serializeBackup(stored, ui)).stored).toEqual(stored);

    expect(decodeStoredDataV2({ version: 2, ...stored })).toEqual(stored);
  });

  it("salvages valid local entries and rejects malformed backups", () => {
    const valid = create();

    const invalid = {
      ...valid,
      question: {
        kind: "note",
        value: {
          ...c4,
          octave: 99,
        },
      },
    };

    expect(decodeMistakes([invalid, valid, valid])).toEqual([valid]);
    expect(decodeMistakes([valid, invalid], true)).toBeNull();
    expect(decodeMistakes([valid, valid], true)).toBeNull();

    const backup = JSON.parse(serializeBackup(stored, ui));

    backup.storage.mistakes = [invalid, valid];

    expect(() => parseBackupJson(JSON.stringify(backup))).toThrow(
      "Invalid stored data",
    );
  });

  it("rejects a mismatched exercise source and incompatible scale context", () => {
    const wrongMode = {
      ...create(),
      originMode: "chords",
    };

    const wrongScaleLevel = createMistake(
      "scales",
      {
        kind: "scale",
        value: buildScaleQuestion("C", "minor-harmonic", "treble"),
      },
      DEFAULT_SETTINGS,
      "traditional",
      false,
    );

    expect(decodeMistakes([wrongMode], true)).toBeNull();
    expect(decodeMistakes([wrongScaleLevel], true)).toBeNull();
  });

  it("keeps a full queue of long questions within the backup size limit", () => {
    let mistakes: Mistake[] = [];

    for (const key of ["C", "G", "D", "A", "E", "B", "F#", "C#"] as const) {
      for (const type of [
        "major",
        "minor-natural",
        "minor-harmonic",
        "minor-melodic",
      ] as const) {
        for (const clef of ["treble", "bass", "alto", "tenor"] as const) {
          const question = {
            kind: "scale",
            value: buildScaleQuestion(key, type, clef),
          } as const;

          for (const earTraining of [false, true]) {
            mistakes = rememberMistake(
              mistakes,
              createMistake(
                "scales",
                question,
                settings,
                "scientific",
                earTraining,
              ),
            );
          }
        }
      }
    }

    expect(mistakes).toHaveLength(MAX_MISTAKES);

    const today = localDateKey();

    const progressHistory: ProgressHistory = {};

    for (const mode of PRACTICE_MODES) {
      progressHistory[mode] = Array.from(
        { length: PROGRESS_RETENTION_DAYS },
        (_, index) => ({
          date: shiftDate(today, index + 1 - PROGRESS_RETENTION_DAYS),
          correct: 100_000,
          incorrect: 100_000,
          streak: 100_000,
          bestStreak: 100_000,
        }),
      );
    }

    const data = {
      ...stored,
      mistakes,
      progressHistory,
    };
    const backup = serializeBackup(data, ui);

    expect(new TextEncoder().encode(backup).length).toBeLessThan(
      MAX_BACKUP_SIZE,
    );

    expect(parseBackupJson(backup).stored).toEqual(data);
  });
});
