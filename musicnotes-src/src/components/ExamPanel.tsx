import {
  EXAM_LENGTHS,
  type ExamLength,
  type ExamSession,
} from "../domain/exam";

import type { Translate } from "../i18n/translations";

interface Props {
  exam: ExamSession | null;
  length: ExamLength;
  onLengthChange: (length: ExamLength) => void;
  onStart: (length: ExamLength) => void;
  onCancel: () => void;
  t: Translate;
  onPrint: (length: ExamLength) => void;
}

export default function ExamPanel({
  exam,
  length,
  onLengthChange,
  onStart,
  onCancel,
  onPrint,
  t,
}: Props) {
  if (exam?.current) {
    const currentNumber = exam.answers.length + 1;

    return (
      <section className="panel exam-panel">
        <h2>{t("examTitle")}</h2>

        <p className="exam-progress-label">
          {t("examProgress")}: {currentNumber} / {exam.length}
        </p>

        <progress
          className="exam-progress"
          value={exam.answers.length}
          max={exam.length}
          aria-label={t("examProgress")}
        />

        <p className="settings-help">{t("examNoHints")}</p>

        <button type="button" className="button secondary" onClick={onCancel}>
          {t("examCancel")}
        </button>
      </section>
    );
  }

  return (
    <section className="panel exam-panel">
      <h2>{t("examTitle")}</h2>
      <p className="settings-help">{t("examHelp")}</p>

      <label className="field">
        <span>{t("examLength")}</span>

        <select
          value={length}
          onChange={(event) =>
            onLengthChange(Number(event.target.value) as ExamLength)
          }>
          {EXAM_LENGTHS.map((count) => (
            <option key={count} value={count}>
              {count}
            </option>
          ))}
        </select>
      </label>

      <button
        type="button"
        className="button primary"
        onClick={() => onStart(length)}>
        {t("examStart")}
      </button>

      <button
        type="button"
        className="button secondary"
        onClick={() => onPrint(length)}>
        {t("paperPrepare")}
      </button>

      <p className="settings-help">{t("examNotSaved")}</p>
    </section>
  );
}
