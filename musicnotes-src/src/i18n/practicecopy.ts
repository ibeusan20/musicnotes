import type { NoteNaming } from "../domain/noteNaming";
import type { OctaveNotation } from "../domain/octaveNotation";
import type { AnswerMode, ExerciseMode } from "../domain/music";
import type { Language, TranslationKey } from "./translations";
import {
  formatPracticeAnswer,
  type PracticeQuestion,
} from "../domain/exercises";
import { keyAnswerLabel } from "../domain/keys";
import { ENGLISH_SCALE_NAMES, tonicName } from "../domain/scales";
import type { IntervalNotation } from "../domain/intervals";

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
    invalid: "invalidMode",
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

  solmization: {
    heading: "solmizationPracticeLabel",
    question: "solmizationQuestion",
    instruction: "solmizationInstruction",
    placeholder: "solmizationPlaceholder",
    waiting: "solmizationWaiting",
    hint: "solmizationHint",
    invalid: "solmizationInvalid",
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

type AnswerCopy = Pick<PracticeCopy, "placeholder" | "invalid">;

export const NOTE_NAMING_LABELS: Record<NoteNaming, TranslationKey> = {
  croatian: "noteNamingCroatian",
  international: "noteNamingInternational",
  solfege: "noteNamingSolfege",
};

export const NOTE_NAMING_HINTS: Record<NoteNaming, TranslationKey> = {
  croatian: "notationHint",
  international: "notationHintInternational",
  solfege: "notationHintSolfege",
};

const NOTE_ANSWER_COPY: Record<
  NoteNaming,
  Record<"letter" | OctaveNotation, AnswerCopy>
> = {
  croatian: {
    letter: { placeholder: "placeholderLetter", invalid: "invalidLetter" },
    traditional: {
      placeholder: "placeholderOctaveTraditional",
      invalid: "invalidOctaveTraditional",
    },
    scientific: { placeholder: "placeholderOctave", invalid: "invalidOctave" },
  },
  international: {
    letter: {
      placeholder: "placeholderLetterInternational",
      invalid: "invalidLetterInternational",
    },
    traditional: {
      placeholder: "placeholderOctaveTraditionalInternational",
      invalid: "invalidOctaveTraditionalInternational",
    },
    scientific: {
      placeholder: "placeholderOctaveInternational",
      invalid: "invalidOctaveInternational",
    },
  },
  solfege: {
    letter: {
      placeholder: "placeholderLetterSolfege",
      invalid: "invalidLetterSolfege",
    },
    traditional: {
      placeholder: "placeholderOctaveTraditionalSolfege",
      invalid: "invalidOctaveTraditionalSolfege",
    },
    scientific: {
      placeholder: "placeholderOctaveSolfege",
      invalid: "invalidOctaveSolfege",
    },
  },
};

const TONAL_PLACEHOLDERS: Record<
  NoteNaming,
  Partial<Record<ExerciseMode, TranslationKey>>
> = {
  croatian: {},
  international: {
    scales: "placeholderScaleInternational",
    modes: "placeholderModeInternational",
    keys: "placeholderKeyInternational",
  },
  solfege: {
    scales: "placeholderScaleSolfege",
    modes: "placeholderModeSolfege",
    keys: "placeholderKeySolfege",
  },
};

export function intervalCopy(language: Language, notation: IntervalNotation) {
  const alternate = notation !== (language === "en" ? "international" : "croatian");
  return alternate
    ? {
        placeholder: "placeholderIntervalAlternate",
        invalid: "invalidIntervalAlternate",
        hint: "intervalHintAlternate",
      } as const
    : PRACTICE_COPY.intervals;
}

/** Shared input copy for practice, review and online exams. */
export function practiceAnswerCopy(
  mode: ExerciseMode,
  answerMode: AnswerMode,
  octaveNotation: OctaveNotation,
  naming: NoteNaming,
  language: Language = "hr",
  notation: IntervalNotation = language === "en" ? "international" : "croatian",
): AnswerCopy {
  if (mode === "intervals") return intervalCopy(language, notation);
  if (mode === "notes") {
    return NOTE_ANSWER_COPY[naming][
      answerMode === "letter-octave" ? octaveNotation : "letter"
    ];
  }

  const copy = PRACTICE_COPY[mode];
  return {
    placeholder: TONAL_PLACEHOLDERS[naming][mode] ?? copy.placeholder,
    invalid: copy.invalid,
  };
}

/** Translate musical terminology, not the chosen spelling of the pitch. */
export function formatLocalizedPracticeAnswer(
  question: PracticeQuestion,
  answer: string,
  intervalNotation: IntervalNotation,
  naming: NoteNaming,
  language: Language,
): string {
  if (language === "en") {
    if (question.kind === "scale") {
      const { keySignature, type } = question.value;
      const tonic = tonicName(keySignature, type, naming);
      return `${tonic} ${ENGLISH_SCALE_NAMES[type]}`;
    }

    if (question.kind === "key-signature") {
      const { keySignature, quality } = question.value;
      const type = quality === "major" ? "major" : "minor-natural";
      return `${tonicName(keySignature, type, naming)} ${quality}`;
    }
  }

  return formatPracticeAnswer(question, answer, intervalNotation);
}

/** Give the tonic as an absolute letter name, avoiding fixed-do/movable-do ambiguity. */
export function solmizationContext(
  question: PracticeQuestion,
  naming: NoteNaming,
  language: Language,
): string | null {
  if (question.kind !== "solmization") return null;
  const { keySignature, quality, clef } = question.value;
  const absoluteNaming = naming === "international" ? "international" : "croatian";
  const key = { keySignature, quality, clef };
  return language === "en"
    ? `${tonicName(keySignature, quality === "major" ? "major" : "minor-natural", absoluteNaming)} ${quality}`
    : keyAnswerLabel(key, absoluteNaming);
}
