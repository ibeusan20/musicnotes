import { useState, useLayoutEffect } from "react";
import MusicStaff from "./MusicStaff";
import type { PaperExam } from "../domain/paperExam";
import { PRACTICE_COPY, practiceQuestionTitle } from "../i18n/practicecopy";
import type { Translate, TranslationKey } from "../i18n/translations";
import { formatPracticeAnswer } from "../domain/exercises";
import { usesNoteNaming } from "../domain/noteNaming";
import type { IntervalNotation } from "../domain/intervals";

interface Props {
  paper: PaperExam;
  onClose: () => void;
  t: Translate;
  intervalNotation: IntervalNotation;
}

function questionTitle(paper: PaperExam, index: number): TranslationKey {
  const item = paper.questions[index];

  if (item.sourceMode === "notes" && paper.notesRequireOctave) {
    return "paperNoteWithOctave";
  }

  return practiceQuestionTitle(
    item.question,
    PRACTICE_COPY[item.sourceMode].question,
  );
}

export default function PaperExamView({
  paper,
  intervalNotation,
  onClose,
  t,
}: Props) {
  const [showAnswerKey, setShowAnswerKey] = useState(false);
  const hasLongNotation = paper.questions.some(
    ({ question }) => question.kind === "scale",
  );

  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="paper-exam-preview">
      <div className="paper-toolbar">
        <div>
          <strong>
            {t(showAnswerKey ? "paperAnswerKeyTitle" : "paperPreviewTitle")}
          </strong>
          <p>{t(showAnswerKey ? "paperAnswerKeyHelp" : "paperPreviewHelp")}</p>
        </div>

        <div className="paper-toolbar-actions">
          <button type="button" className="button secondary" onClick={onClose}>
            {t("paperClose")}
          </button>

          <button
            type="button"
            className="button secondary"
            onClick={() => setShowAnswerKey((previous) => !previous)}>
            {t(showAnswerKey ? "paperShowExam" : "paperShowAnswerKey")}
          </button>

          <button
            type="button"
            className="button primary"
            onClick={() => window.print()}>
            {t(showAnswerKey ? "paperPrintAnswerKey" : "paperPrint")}
          </button>
        </div>
      </div>

      <article className="paper-sheet">
        <header className="paper-sheet-header">
          <h1>
            MusicNotes —{" "}
            {t(showAnswerKey ? "paperAnswerKeyTitle" : "examTitle")}
          </h1>

          <p>
            {t("paperQuestionsCount")}: {paper.length}
          </p>

          {!showAnswerKey && (
            <>
              <div className="paper-student-fields">
                <span>{t("paperStudent")}: ____________________</span>
                <span>{t("paperDate")}: ______________</span>
              </div>

              <p className="paper-instructions">{t("paperInstructions")}</p>
            </>
          )}

          {paper.questions.some(({ sourceMode }) =>
            usesNoteNaming(sourceMode),
          ) && (
            <p>
              {t("noteNaming")}:{" "}
              {t(
                paper.noteNaming === "international"
                  ? "noteNamingInternational"
                  : "noteNamingCroatian",
              )}
            </p>
          )}

          {paper.notesRequireOctave &&
            paper.questions.some((item) => item.sourceMode === "notes") && (
              <p>
                {t("paperOctaveNotation")}:{" "}
                {t(
                  paper.octaveNotation === "traditional"
                    ? "octaveTraditional"
                    : "octaveScientific",
                )}
              </p>
            )}
        </header>

        {showAnswerKey ? (
          <ol className="paper-answer-key-list">
            {paper.answerKey.map((answer, index) => (
              <li key={index}>
                {formatPracticeAnswer(
                  paper.questions[index].question,
                  answer,
                  intervalNotation,
                )}
              </li>
            ))}
          </ol>
        ) : (
          <ol
            className={
              hasLongNotation
                ? "paper-question-list"
                : "paper-question-list paper-question-list--compact"
            }>
            {paper.questions.map((item, index) => (
              <li
                key={index}
                className={
                  "paper-question" +
                  (item.question.kind === "scale"
                    ? " paper-question--scale"
                    : "")
                }>
                <div className="paper-question-heading">
                  <strong>
                    {index + 1}. {t(questionTitle(paper, index))}
                  </strong>
                </div>

                <MusicStaff
                  question={item.question}
                  variant="paper"
                  ariaLabel={t(PRACTICE_COPY[item.sourceMode].instruction)}
                />

                <div className="paper-answer-line">
                  <span>{t("paperAnswer")}:</span>
                  <span aria-hidden="true" />
                </div>
              </li>
            ))}
          </ol>
        )}
      </article>
    </div>
  );
}
