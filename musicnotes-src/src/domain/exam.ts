import { type ExerciseMode, type PracticeMode } from "./music";

import {
  checkPracticeAnswer,
  practiceAnswerLabel,
  type PracticeQuestion,
} from "./exercises";

import {
  enabledMixedModes,
  generateMixedQuestionForMode,
  generateQuestionForMode,
  questionSourceMode,
} from "./mixed";

import type { ModeProfiles } from "./practice";
import type { AnswerResult } from "./quiz";
import { DEFAULT_NOTE_NAMING, type NoteNaming } from "./noteNaming";
import type { OctaveNotation } from "./octaveNotation";
import type { IntervalNotation } from "./intervals";

export const EXAM_LENGTHS = [10, 20, 50] as const;
export type ExamLength = (typeof EXAM_LENGTHS)[number];

export interface ExamAnswer {
  question: PracticeQuestion;
  sourceMode: ExerciseMode;
  givenAnswer: string;
  expectedAnswer: string;
  correct: boolean;
}

export interface ExamSession {
  mode: PracticeMode;
  profiles: ModeProfiles;
  length: ExamLength;
  questionModes: readonly ExerciseMode[];
  current: PracticeQuestion | null;
  answers: ExamAnswer[];
  octaveNotation: OctaveNotation;
  noteNaming: NoteNaming;
}

export interface ExamSubmission {
  result: AnswerResult;
  session: ExamSession;
}

/** Fisher–Yates shuffle; the input array is never mutated. */
function shuffle<T>(items: readonly T[]): T[] {
  const result = [...items];

  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }

  return result;
}

/**
 * Allocate question types before an exam starts.
 * Randomize which modes receive the remainder, then shuffle the full plan.
 */
export function createExamQuestionPlan(
  mode: PracticeMode,
  profiles: ModeProfiles,
  length: ExamLength,
): readonly ExerciseMode[] {
  if (!EXAM_LENGTHS.includes(length)) {
    throw new Error("Unsupported exam length.");
  }

  if (mode !== "mixed") {
    return Array.from({ length }, () => mode);
  }

  const modes = shuffle(enabledMixedModes(profiles.mixed.settings));
  const plan = Array.from(
    { length },
    (_, index) => modes[index % modes.length],
  );

  return shuffle(plan);
}

/** Generate the next planned question using its own practice settings. */
export function generateExamQuestion(
  mode: PracticeMode,
  sourceMode: ExerciseMode,
  profiles: ModeProfiles,
  previous?: PracticeQuestion,
): PracticeQuestion {
  return mode === "mixed"
    ? generateMixedQuestionForMode(sourceMode, profiles, previous)
    : generateQuestionForMode(
        mode,
        profiles,
        profiles[mode].settings,
        previous,
      );
}

/**
 * Create an independent exam using the current practice profiles.
 * The profiles form a snapshot of the exam configuration.
 */
/**
 * Create an independent exam using the current practice profiles.
 * The profiles form a snapshot of the exam configuration.
 */
export function startExamSession(
  mode: PracticeMode,
  profiles: ModeProfiles,
  length: ExamLength,
  octaveNotation: OctaveNotation = "scientific",
  noteNaming: NoteNaming = DEFAULT_NOTE_NAMING,
): ExamSession {
  const questionModes = createExamQuestionPlan(mode, profiles, length);

  return {
    mode,
    profiles,
    length,
    questionModes,
    current: generateExamQuestion(mode, questionModes[0], profiles),
    answers: [],
    octaveNotation,
    noteNaming,
  };
}

/**
 * Validate and record one answer.
 * Invalid answers do not consume a question.
 * Ordinary practice statistics are never modified.
 */
export function submitExamAnswer(
  session: ExamSession,
  rawAnswer: string,
  intervalNotation: IntervalNotation = "croatian",
): ExamSubmission {
  if (!session.current) {
    return { result: "invalid", session };
  }

  const question = session.current;
  const sourceMode = questionSourceMode(session.mode, question);
  const settings = session.profiles[sourceMode].settings;

  const result = checkPracticeAnswer(
    rawAnswer,
    question,
    settings,
    session.octaveNotation,
    intervalNotation,
    session.noteNaming,
  );

  if (result === "invalid") {
    return { result, session };
  }

  const entry: ExamAnswer = {
    question,
    sourceMode,
    givenAnswer: rawAnswer.trim(),

    expectedAnswer: practiceAnswerLabel(
      question,
      settings,
      session.octaveNotation,
      session.noteNaming,
    ),

    correct: result === "correct",
  };

  const answers = [...session.answers, entry];
  const finished = answers.length === session.length;

  return {
    result,
    session: {
      ...session,
      answers,
      current: finished
        ? null
        : generateExamQuestion(
            session.mode,
            session.questionModes[answers.length],
            session.profiles,
            question,
          ),
    },
  };
}

export function examCorrectCount(session: ExamSession): number {
  return session.answers.reduce(
    (count, answer) => count + Number(answer.correct),
    0,
  );
}

export function examAccuracy(session: ExamSession): number {
  if (session.answers.length === 0) return 0;

  return Math.round((examCorrectCount(session) / session.answers.length) * 100);
}
