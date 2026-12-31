import type { PracticeQuestion } from "./exercises";
import { questionSourceMode } from "./mixed";
import {
  DEFAULT_SETTINGS,
  type PracticeMode,
  type Question,
  type Settings,
} from "./music";
import type { OctaveNotation } from "./octaveNotation";
import {
  emptySession,
  emptyTotal,
  recordResult,
  type SessionStats,
} from "./statistics";

export const MAX_MISTAKES = 200;

export interface Mistake {
  originMode: PracticeMode;
  question: PracticeQuestion;
  answerMode: Settings["answerMode"];
  scaleLevel: Settings["scaleLevel"];
  chordLevel: Settings["chordLevel"];
  octaveNotation: OctaveNotation;
  earTraining: boolean;
}

export function createMistake(
  originMode: PracticeMode,
  question: PracticeQuestion,
  settings: Settings,
  octaveNotation: OctaveNotation,
  earTraining: boolean,
): Mistake {
  return {
    originMode,
    question,
    answerMode: question.kind === "note" ? settings.answerMode : "letter",
    scaleLevel: question.kind === "scale" ? settings.scaleLevel : "basic",
    chordLevel: question.kind === "chord" ? settings.chordLevel : "basic",
    octaveNotation:
      question.kind === "note" && settings.answerMode === "letter-octave"
        ? octaveNotation
        : "scientific",
    earTraining: question.kind !== "key-signature" && earTraining,
  };
}

export function mistakeSettings(mistake: Mistake): Settings {
  return {
    ...DEFAULT_SETTINGS,
    practiceMode: questionSourceMode(mistake.originMode, mistake.question),
    answerMode: mistake.answerMode,
    scaleLevel: mistake.scaleLevel,
    chordLevel: mistake.chordLevel,
    earTraining: mistake.earTraining,
  };
}

function pitchKey(note: Question) {
  return [note.letter, note.octave, note.clef, note.accidental];
}

function questionKey(question: PracticeQuestion): unknown {
  switch (question.kind) {
    case "note":
      return pitchKey(question.value);

    case "interval":
      return [pitchKey(question.value.first), pitchKey(question.value.second)];

    case "scale":
      return [
        question.value.keySignature,
        question.value.type,
        question.value.clef,
      ];

    case "chord":
      return [question.value.clef, question.value.notes.map(pitchKey)];

    case "solmization":
      return [question.value.keySignature, question.value.quality,
        question.value.clef, question.value.degree];

    case "key-signature":
      return [
        question.value.keySignature,
        question.value.quality,
        question.value.clef,
      ];
  }
}

export function mistakeKey(mistake: Mistake): string {
  return JSON.stringify([
    mistake.originMode,
    questionSourceMode(mistake.originMode, mistake.question),
    mistake.question.kind,
    questionKey(mistake.question),
    mistake.answerMode,
    mistake.scaleLevel,
    mistake.chordLevel,
    mistake.octaveNotation,
    mistake.earTraining,
  ]);
}

export function rememberMistake(
  mistakes: Mistake[],
  mistake: Mistake,
): Mistake[] {
  const key = mistakeKey(mistake);

  if (mistakes.some((item) => mistakeKey(item) === key)) {
    return mistakes;
  }

  return [...mistakes, mistake].slice(-MAX_MISTAKES);
}

export interface MistakeReview {
  current: Mistake;
  stats: SessionStats;
  phase: "asking" | "answered";
  lastCorrect: boolean | null;
}

export function startMistakeReview(mistakes: Mistake[]): MistakeReview | null {
  if (mistakes.length === 0) return null;

  return {
    current: mistakes[0],
    stats: emptySession(),
    phase: "asking",
    lastCorrect: null,
  };
}

export function submitMistakeReview(
  mistakes: Mistake[],
  review: MistakeReview,
  correct: boolean,
): { mistakes: Mistake[]; review: MistakeReview } {
  if (review.phase !== "asking") return { mistakes, review };

  const key = mistakeKey(review.current);
  const remaining = mistakes.filter((item) => mistakeKey(item) !== key);

  return {
    mistakes: correct ? remaining : [...remaining, review.current],
    review: {
      ...review,
      stats: recordResult(review.stats, emptyTotal(), correct).session,
      phase: "answered",
      lastCorrect: correct,
    },
  };
}

export function nextMistakeReview(
  mistakes: Mistake[],
  review: MistakeReview,
): MistakeReview | null {
  if (review.phase !== "answered") return review;
  if (mistakes.length === 0) return null;

  return {
    ...review,
    current: mistakes[0],
    phase: "asking",
    lastCorrect: null,
  };
}
