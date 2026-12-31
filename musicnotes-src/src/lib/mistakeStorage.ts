import { SCALE_DEGREES } from "../domain/solmization";
import { identifyChord } from "../domain/chords";
import {
  checkPracticeAnswer,
  practiceAnswerLabel,
  type PracticeQuestion,
} from "../domain/exercises";
import { identifyInterval } from "../domain/intervals";
import {
  createMistake,
  MAX_MISTAKES,
  mistakeKey,
  mistakeSettings,
  type Mistake,
} from "../domain/mistakes";
import {
  ACCIDENTALS,
  CLEFS,
  DEFAULT_SETTINGS,
  EXERCISE_MODES,
  LETTERS,
  PRACTICE_MODES,
  type Question,
} from "../domain/music";
import {
  buildScaleQuestion,
  MAJOR_KEYS,
  MODE_TYPES,
  SCALE_TYPES,
} from "../domain/scales";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isOneOf<T>(value: unknown, values: readonly T[]): value is T {
  return values.some((item) => item === value);
}

function parsePitch(value: unknown): Question | null {
  if (
    !isRecord(value) ||
    !isOneOf(value.letter, LETTERS) ||
    !isOneOf(value.clef, CLEFS) ||
    !isOneOf(value.accidental, ACCIDENTALS) ||
    typeof value.octave !== "number" ||
    !Number.isInteger(value.octave) ||
    value.octave < 0 ||
    value.octave > 8
  ) {
    return null;
  }

  return {
    letter: value.letter,
    octave: value.octave,
    clef: value.clef,
    accidental: value.accidental,
  };
}

function parseQuestion(raw: unknown): PracticeQuestion | null {
  if (!isRecord(raw) || !isRecord(raw.value)) return null;

  const value = raw.value;

  switch (raw.kind) {
    case "note": {
      const note = parsePitch(value);

      return note ? { kind: "note", value: note } : null;
    }

    case "interval": {
      const first = parsePitch(value.first);
      const second = parsePitch(value.second);

      if (!first || !second || first.clef !== second.clef) {
        return null;
      }

      const interval = { first, second };

      return identifyInterval(interval)
        ? { kind: "interval", value: interval }
        : null;
    }

    case "scale": {
      if (
        !isOneOf(value.keySignature, MAJOR_KEYS) ||
        !isOneOf(value.type, [...SCALE_TYPES, ...MODE_TYPES]) ||
        !isOneOf(value.clef, CLEFS)
      ) {
        return null;
      }

      // Scales are deterministically constructed from these three fields.
      const scale = buildScaleQuestion(
        value.keySignature,
        value.type,
        value.clef,
      );

      const notes = value.notes;

      if (
        value.tonic !== scale.tonic ||
        !Array.isArray(notes) ||
        notes.length !== scale.notes.length ||
        !scale.notes.every((note, index) => {
          const saved = notes[index];

          return (
            isRecord(saved) &&
            saved.letter === note.letter &&
            saved.octave === note.octave &&
            saved.accidental === note.accidental
          );
        })
      ) {
        return null;
      }

      return {
        kind: "scale",
        value: scale,
      };
    }

    case "chord": {
      if (
        !isOneOf(value.clef, CLEFS) ||
        !Array.isArray(value.notes) ||
        ![3, 4].includes(value.notes.length)
      ) {
        return null;
      }

      const notes = value.notes.map(parsePitch);

      if (
        !notes.every(
          (note): note is Question => note !== null && note.clef === value.clef,
        )
      ) {
        return null;
      }

      const chord = {
        clef: value.clef,
        notes,
      };

      return identifyChord(chord) ? { kind: "chord", value: chord } : null;
    }

    case "solmization":
      return isOneOf(value.keySignature, MAJOR_KEYS) &&
        isOneOf(value.quality, ["major", "minor"] as const) &&
        isOneOf(value.clef, CLEFS) &&
        isOneOf(value.degree, SCALE_DEGREES)
        ? {
            kind: "solmization",
            value: {
              keySignature: value.keySignature,
              quality: value.quality,
              clef: value.clef,
              degree: value.degree,
            },
          }
        : null;

    case "key-signature":
      return isOneOf(value.keySignature, MAJOR_KEYS) &&
        isOneOf(value.quality, ["major", "minor"] as const) &&
        isOneOf(value.clef, CLEFS)
        ? {
            kind: "key-signature",
            value: {
              keySignature: value.keySignature,
              quality: value.quality,
              clef: value.clef,
            },
          }
        : null;

    default:
      return null;
  }
}

function exerciseMode(question: PracticeQuestion) {
  switch (question.kind) {
    case "note":
      return "notes";

    case "interval":
      return "intervals";

    case "scale":
      return isOneOf(question.value.type, MODE_TYPES) ? "modes" : "scales";

    case "chord":
      return "chords";

    case "solmization":
      return "solmization";

    case "key-signature":
      return "keys";
  }
}

function parseMistake(raw: unknown): Mistake | null {
  if (
    !isRecord(raw) ||
    !isOneOf(raw.originMode, PRACTICE_MODES) ||
    !isRecord(raw.question) ||
    !isOneOf(raw.answerMode, ["letter", "letter-octave"] as const) ||
    !isOneOf(raw.scaleLevel, ["basic", "all"] as const) ||
    !isOneOf(raw.chordLevel, ["basic", "triads", "sevenths", "all"] as const) ||
    !isOneOf(raw.octaveNotation, ["scientific", "traditional"] as const) ||
    typeof raw.earTraining !== "boolean"
  ) {
    return null;
  }

  const question = parseQuestion(raw.question);

  if (!question) return null;

  const sourceMode =
    raw.originMode === "mixed" ? raw.question.sourceMode : raw.originMode;

  if (!isOneOf(sourceMode, EXERCISE_MODES)) return null;

  const actualMode = exerciseMode(question);

  if (sourceMode !== actualMode) return null;

  if (raw.originMode === "mixed") {
    question.sourceMode = sourceMode;
  }

  const mistake = createMistake(
    raw.originMode,
    question,
    {
      ...DEFAULT_SETTINGS,
      practiceMode: sourceMode,
      answerMode: raw.answerMode,
      scaleLevel: raw.scaleLevel,
      chordLevel: raw.chordLevel,
    },
    raw.octaveNotation,
    raw.earTraining,
  );

  // Reject incompatible context.
  const settings = mistakeSettings(mistake);

  const answer = practiceAnswerLabel(
    question,
    settings,
    mistake.octaveNotation,
  );

  return checkPracticeAnswer(
    answer,
    question,
    settings,
    mistake.octaveNotation,
  ) === "correct"
    ? mistake
    : null;
}

/**
 * Local storage salvages valid entries.
 * Backup imports reject malformed entries.
 */
export function decodeMistakes(
  value: unknown,
  strict = false,
): Mistake[] | null {
  if (value === undefined) return [];
  if (!Array.isArray(value)) return strict ? null : [];
  if (strict && value.length > MAX_MISTAKES) return null;

  const mistakes: Mistake[] = [];
  const keys = new Set<string>();

  for (const raw of value.slice(-MAX_MISTAKES)) {
    const mistake = parseMistake(raw);

    if (!mistake) {
      if (strict) return null;
      continue;
    }

    const key = mistakeKey(mistake);

    if (keys.has(key)) {
      if (strict) return null;
      continue;
    }

    keys.add(key);
    mistakes.push(mistake);
  }

  return mistakes;
}
