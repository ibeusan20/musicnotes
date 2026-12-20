import type { ExerciseMode, PracticeMode } from "./music";
import { generateQuestionForMode, questionSourceMode } from "./mixed";
import { practiceAnswerLabel, type PracticeQuestion } from "./exercises";
import type { ModeProfiles } from "./practice";
import { EXAM_LENGTHS, type ExamLength } from "./exam";
import type { OctaveNotation } from "./octaveNotation";

export interface PaperQuestion {
  question: PracticeQuestion;
  sourceMode: ExerciseMode;
}

export interface PaperExam {
  mode: PracticeMode;
  length: ExamLength;
  questions: readonly PaperQuestion[];
  answerKey: readonly string[];
  notesRequireOctave: boolean;
  octaveNotation: OctaveNotation;
}

/**
 * Generate an independent exam worksheet.
 *
 * It neither starts an online exam nor changes practice statistics.
 */
export function createPaperExam(
  mode: PracticeMode,
  profiles: ModeProfiles,
  length: ExamLength,
  octaveNotation: OctaveNotation = "scientific",
): PaperExam {
  if (!EXAM_LENGTHS.includes(length)) {
    throw new Error("Unsupported exam length.");
  }

  const questions: PaperQuestion[] = [];
  let previous: PracticeQuestion | undefined;

  for (let index = 0; index < length; index++) {
    const question = generateQuestionForMode(
      mode,
      profiles,
      profiles[mode].settings,
      previous,
    );

    questions.push({
      question,
      sourceMode: questionSourceMode(mode, question),
    });

    previous = question;
  }

  return {
    mode,
    length,
    questions,
    answerKey: questions.map(({ question, sourceMode }) =>
      practiceAnswerLabel(
        question,
        profiles[sourceMode].settings,
        octaveNotation,
      ),
    ),
    notesRequireOctave: profiles.notes.settings.answerMode === "letter-octave",
    octaveNotation,
  };
}
