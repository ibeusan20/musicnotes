import { useState } from "react";
import MusicStaff from "./MusicStaff";

import {
  examAccuracy,
  examCorrectCount,
  type ExamSession,
} from "../domain/exam";

import {
  formatLocalizedPracticeAnswer,
  PRACTICE_COPY,
  practiceQuestionTitle,
  solmizationContext,
} from "../i18n/practicecopy";
import type { Language, Translate } from "../i18n/translations";
import type { IntervalNotation } from "../domain/intervals";

interface Props {
  exam: ExamSession;
  onExit: () => void;
  onRestart: () => void;
  t: Translate;
  intervalNotation: IntervalNotation;
  language: Language;
}

export default function ExamResults({
  exam,
  intervalNotation,
  language,
  onExit,
  onRestart,
  t,
}: Props) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  const correct = examCorrectCount(exam);
  const selected = selectedIndex === null ? null : exam.answers[selectedIndex];

  return (
    <section className="panel exam-results">
      <div className="section-heading">
        <h2>{t("examResults")}</h2>
      </div>

      <div className="exam-summary">
        <div className="stat">
          <span>{t("correct")}</span>
          <strong className="positive">{correct}</strong>
        </div>

        <div className="stat">
          <span>{t("incorrect")}</span>
          <strong className="negative">{exam.answers.length - correct}</strong>
        </div>

        <div className="stat">
          <span>{t("accuracy")}</span>
          <strong>{examAccuracy(exam)}%</strong>
        </div>
      </div>

      <h3>{t("examReview")}</h3>

      <ol className="exam-answer-list">
        {exam.answers.map((entry, index) => (
          <li key={index}>
            <button
              type="button"
              className="exam-answer-button"
              aria-expanded={selectedIndex === index}
              onClick={() =>
                setSelectedIndex(selectedIndex === index ? null : index)
              }>
              <span>
                {index + 1}. {t(PRACTICE_COPY[entry.sourceMode].heading)}
              </span>

              <span className={entry.correct ? "positive" : "negative"}>
                {t(entry.correct ? "correctFeedback" : "incorrectFeedback")}
              </span>
            </button>
          </li>
        ))}
      </ol>

      {selected && (
        <div className="exam-answer-details">
          <h3>
            {t("examReview")} #{selectedIndex! + 1}
          </h3>

          {selected.question.kind === "key-signature" && (
            <p>
              <strong>
                {t(
                  practiceQuestionTitle(
                    selected.question,
                    PRACTICE_COPY[selected.sourceMode].question,
                  ),
                )}
              </strong>
            </p>
          )}

          {selected.question.kind === "solmization" && (
            <p>{t("solmizationKey")}: {solmizationContext(selected.question, exam.noteNaming, language)}</p>
          )}

          <MusicStaff
            question={selected.question}
            ariaLabel={t(PRACTICE_COPY[selected.sourceMode].instruction)}
          />

          <p>
            <strong>{t("examYourAnswer")}:</strong> {selected.givenAnswer}
          </p>

          <p>
            <strong>{t("examCorrectAnswer")}:</strong>{" "}
            {formatLocalizedPracticeAnswer(
              selected.question,
              selected.expectedAnswer,
              intervalNotation,
              exam.noteNaming,
              language,
            )}
          </p>
        </div>
      )}

      <div className="exam-actions">
        <button type="button" className="button secondary" onClick={onExit}>
          {t("examExit")}
        </button>

        <button type="button" className="button primary" onClick={onRestart}>
          {t("examRetry")}
        </button>
      </div>
    </section>
  );
}
