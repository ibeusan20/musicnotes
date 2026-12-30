import type { NoteNaming } from "../domain/noteNaming";
import type { OctaveNotation } from "../domain/octaveNotation";
import type { AnswerMode, ExerciseMode } from "../domain/music";
import type { TranslationKey } from "./translations";
import type { PracticeQuestion } from "../domain/exercises";

interface PracticeCopy {
  heading: TranslationKey;
  question: TranslationKey;
  instruction: TranslationKey;
  placeholder: TranslationKey;
  waiting: TranslationKey;
  hint: TranslationKey;
  invalid: TranslationKey;
}

export const PRACTICE_COPY = {
  notes: {
    heading: "practiceLabel",
    question: "question",
    instruction: "staffInstruction",
    placeholder: "placeholderLetter",
    waiting: "waiting",
    hint: "notationHint",
    invalid: "invalidLetter",
  },

  intervals: {
    heading: "intervalPracticeLabel",
    question: "intervalQuestion",
    instruction: "staffInstructionInterval",
    placeholder: "placeholderInterval",
    waiting: "waitingInterval",
    hint: "intervalHint",
    invalid: "invalidInterval",
  },

  scales: {
    heading: "scalePracticeLabel",
    question: "scaleQuestion",
    instruction: "staffInstructionScale",
    placeholder: "placeholderScale",
    waiting: "waitingScale",
    hint: "scaleHint",
    invalid: "invalidScale",
  },

  modes: {
    heading: "modePracticeLabel",
    question: "modeQuestion",
    instruction: "staffInstructionMode",
    placeholder: "placeholderMode",
    waiting: "waitingMode",
    hint: "modeHint",
    invalid: "invalidScale",
  },

  chords: {
    heading: "chordPracticeLabel",
    question: "chordQuestion",
    instruction: "staffInstructionChord",
    placeholder: "placeholderChord",
    waiting: "waitingChord",
    hint: "chordHint",
    invalid: "invalidChord",
  },

  keys: {
    heading: "keyPracticeLabel",
    question: "keyQuestion",
    instruction: "staffInstructionKey",
    placeholder: "placeholderKey",
    waiting: "waitingKey",
    hint: "keyHint",
    invalid: "invalidKey",
  },
} satisfies Record<ExerciseMode, PracticeCopy>;

export function practiceQuestionTitle(
  question: PracticeQuestion,
  fallback: TranslationKey,
): TranslationKey {
  if (question.kind !== "key-signature") {
    return fallback;
  }

  return question.value.quality === "major"
    ? "keyQuestionMajor"
    : "keyQuestionMinor";
}

/** Shared input copy for practice, review and online exams. */
export function practiceAnswerCopy(
  mode: ExerciseMode,
  answerMode: AnswerMode,
  octaveNotation: OctaveNotation,
  naming: NoteNaming,
): Pick<PracticeCopy, "placeholder" | "invalid"> {
  const copy = PRACTICE_COPY[mode];

  if (mode === "notes") {
    if (answerMode === "letter-octave") {
      if (octaveNotation === "traditional") {
        return naming === "international"
          ? {
              placeholder: "placeholderOctaveTraditionalInternational",
              invalid: "invalidOctaveTraditionalInternational",
            }
          : {
              placeholder: "placeholderOctaveTraditional",
              invalid: "invalidOctaveTraditional",
            };
      }

      return naming === "international"
        ? {
            placeholder: "placeholderOctaveInternational",
            invalid: "invalidOctaveInternational",
          }
        : { placeholder: "placeholderOctave", invalid: "invalidOctave" };
    }

    if (naming === "international") {
      return {
        placeholder: "placeholderLetterInternational",
        invalid: "invalidLetterInternational",
      };
    }
  }

  if (naming === "international") {
    if (mode === "scales")
      return {
        placeholder: "placeholderScaleInternational",
        invalid: copy.invalid,
      };
    if (mode === "modes")
      return {
        placeholder: "placeholderModeInternational",
        invalid: copy.invalid,
      };
    if (mode === "keys")
      return {
        placeholder: "placeholderKeyInternational",
        invalid: copy.invalid,
      };
  }

  return { placeholder: copy.placeholder, invalid: copy.invalid };
}
