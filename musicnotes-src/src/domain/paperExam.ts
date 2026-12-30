import type { ExerciseMode, PracticeMode } from "./music";
import { practiceAnswerLabel, type PracticeQuestion } from "./exercises";
import type { ModeProfiles } from "./practice";
import {
  createExamQuestionPlan,
  generateExamQuestion,
  type ExamLength,
} from "./exam";
import { DEFAULT_NOTE_NAMING, type NoteNaming } from "./noteNaming";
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
  noteNaming: NoteNaming;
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
  noteNaming: NoteNaming = DEFAULT_NOTE_NAMING,
): PaperExam {
  const questionModes = createExamQuestionPlan(mode, profiles, length);

  const questions: PaperQuestion[] = [];
  let previous: PracticeQuestion | undefined;

  for (const sourceMode of questionModes) {
    const question = generateExamQuestion(mode, sourceMode, profiles, previous);

    questions.push({ question, sourceMode });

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
        noteNaming,
      ),
    ),
    notesRequireOctave: profiles.notes.settings.answerMode === "letter-octave",
    octaveNotation,
    noteNaming,
  };
}
