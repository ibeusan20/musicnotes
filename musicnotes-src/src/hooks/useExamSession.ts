import { useState } from "react";
import {
  startExamSession,
  submitExamAnswer,
  type ExamLength,
  type ExamSession,
} from "../domain/exam";
import type { PracticeMode } from "../domain/music";
import type { NoteNaming } from "../domain/noteNaming";
import type { OctaveNotation } from "../domain/octaveNotation";
import { createPaperExam, type PaperExam } from "../domain/paperExam";
import type { ModeProfiles } from "../domain/practice";
import type { IntervalNotation } from "../domain/intervals";

export function useExamSession(
  mode: PracticeMode,
  profiles: ModeProfiles,
  octaveNotation: OctaveNotation,
  noteNaming: NoteNaming,
) {
  const [exam, setExam] = useState<ExamSession | null>(null);
  const [paperExam, setPaperExam] = useState<PaperExam | null>(null);

  function start(length: ExamLength) {
    setExam(
      startExamSession(mode, profiles, length, octaveNotation, noteNaming),
    );
  }

  function submitAnswer(answer: string, intervalNotation: IntervalNotation) {
    if (!exam?.current) return null;

    const submission = submitExamAnswer(exam, answer, intervalNotation);

    if (submission.result !== "invalid") {
      setExam(submission.session);
    }

    return submission.result;
  }

  function cancel() {
    setExam(null);
  }

  function restart() {
    if (!exam) return;

    setExam(
      startExamSession(
        exam.mode,
        exam.profiles,
        exam.length,
        exam.octaveNotation,
        exam.noteNaming,
      ),
    );
  }

  function preparePaper(length: ExamLength) {
    if (exam !== null) return false;

    setPaperExam(
      createPaperExam(mode, profiles, length, octaveNotation, noteNaming),
    );

    return true;
  }

  function closePaper() {
    setPaperExam(null);
  }

  return {
    exam,
    paperExam,
    start,
    submitAnswer,
    cancel,
    restart,
    preparePaper,
    closePaper,
  };
}
