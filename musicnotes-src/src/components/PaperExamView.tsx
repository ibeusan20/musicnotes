import MusicStaff from "./MusicStaff";
import type { PaperExam } from "../domain/paperExam";
import { PRACTICE_COPY } from "../i18n/practicecopy";
import type { Translate, TranslationKey } from "../i18n/translations";

interface Props {
  paper: PaperExam;
  onClose: () => void;
  t: Translate;
}

function questionTitle(paper: PaperExam, index: number): TranslationKey {
  const item = paper.questions[index];

  if (item.question.kind === "key-signature") {
    return item.question.value.quality === "major"
      ? "keyQuestionMajor"
      : "keyQuestionMinor";
  }

  if (item.sourceMode === "notes" && paper.notesRequireOctave) {
    return "paperNoteWithOctave";
  }

  return PRACTICE_COPY[item.sourceMode].question;
}

export default function PaperExamView({ paper, onClose, t }: Props) {
  return (
    <div className="paper-exam-preview">
      <div className="paper-toolbar">
        <div>
          <strong>{t("paperPreviewTitle")}</strong>
          <p>{t("paperPreviewHelp")}</p>
        </div>

        <div className="paper-toolbar-actions">
          <button type="button" className="button secondary" onClick={onClose}>
            {t("paperClose")}
          </button>

          <button
            type="button"
            className="button primary"
            onClick={() => window.print()}>
            {t("paperPrint")}
          </button>
        </div>
      </div>

      <article className="paper-sheet">
        <header className="paper-sheet-header">
          <h1>MusicNotes — {t("examTitle")}</h1>

          <p>
            {t("paperQuestionsCount")}: {paper.length}
          </p>

          <div className="paper-student-fields">
            <span>{t("paperStudent")}: ____________________</span>
            <span>{t("paperDate")}: ______________</span>
          </div>

          <p className="paper-instructions">{t("paperInstructions")}</p>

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

        <ol className="paper-question-list">
          {paper.questions.map((item, index) => (
            <li
              key={index}
              className={
                "paper-question" +
                (item.question.kind === "scale" ? " paper-question--scale" : "")
              }>
              <div className="paper-question-heading">
                <strong>
                  {index + 1}. {t(questionTitle(paper, index))}
                </strong>

                <small>{t(PRACTICE_COPY[item.sourceMode].heading)}</small>
              </div>

              <MusicStaff
                question={item.question}
                ariaLabel={t(PRACTICE_COPY[item.sourceMode].instruction)}
              />

              <div className="paper-answer-line">
                <span>{t("paperAnswer")}:</span>
                <span aria-hidden="true" />
              </div>
            </li>
          ))}
        </ol>
      </article>
    </div>
  );
}
