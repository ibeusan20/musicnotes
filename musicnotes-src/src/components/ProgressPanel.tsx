import { useState, useSyncExternalStore } from "react";

import { PRACTICE_MODES, type PracticeMode } from "../domain/music";

import {
  localDateKey,
  progressForPeriod,
  PROGRESS_PERIODS,
  summarizeProgress,
  type ProgressHistory,
  type ProgressPeriod,
} from "../domain/progress";

import { successRate } from "../domain/statistics";

import type { Language, Translate, TranslationKey } from "../i18n/translations";

const MODE_LABELS: Record<PracticeMode, TranslationKey> = {
  notes: "modeNotesShort",
  intervals: "modeIntervalsShort",
  scales: "modeScalesShort",
  modes: "modeModesShort",
  chords: "modeChordsShort",
  keys: "modeKeysShort",
  solmization: "modeSolmizationShort",
  mixed: "modeMixedShort",
};

function subscribeDate(onChange: () => void) {
  const timer = window.setInterval(onChange, 60_000);

  window.addEventListener("focus", onChange);

  return () => {
    window.clearInterval(timer);
    window.removeEventListener("focus", onChange);
  };
}

interface Props {
  history: ProgressHistory;
  mode: PracticeMode;
  language: Language;
  t: Translate;
}

export default function ProgressPanel({ history, mode, language, t }: Props) {
  const [selection, setSelection] = useState<PracticeMode | "current">(
    "current",
  );

  const [period, setPeriod] = useState<ProgressPeriod>(7);

  const today = useSyncExternalStore(subscribeDate, localDateKey);

  const days = progressForPeriod(
    history,
    selection === "current" ? mode : selection,
    period,
    today,
  );

  const summary = summarizeProgress(days);

  const formatter = new Intl.DateTimeFormat(
    language === "hr" ? "hr-HR" : "en-GB",
    {
      dateStyle: "medium",
      timeZone: "UTC",
    },
  );

  const formatDate = (date: string) =>
    formatter.format(new Date(`${date}T00:00:00Z`));

  return (
    <section
      className="panel progress-panel"
      aria-labelledby="progress-heading">
      <div className="section-heading">
        <h2 id="progress-heading">{t("progressTitle")}</h2>
      </div>

      <div className="progress-controls">
        <label className="field">
          <span>{t("progressMode")}</span>

          <select
            value={selection}
            onChange={(event) =>
              setSelection(event.target.value as PracticeMode | "current")
            }>
            <option value="current">
              {t("progressCurrentMode")} ({t(MODE_LABELS[mode])})
            </option>

            {PRACTICE_MODES.map((entry) => (
              <option key={entry} value={entry}>
                {t(MODE_LABELS[entry])}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>{t("progressPeriod")}</span>

          <select
            value={period}
            onChange={(event) =>
              setPeriod(Number(event.target.value) as ProgressPeriod)
            }>
            {PROGRESS_PERIODS.map((entry) => (
              <option key={entry} value={entry}>
                {t("progressDays").replace("{days}", String(entry))}
              </option>
            ))}
          </select>
        </label>
      </div>

      {summary.attempts === 0 ? (
        <p className="settings-help">{t("progressEmpty")}</p>
      ) : (
        <>
          <div className="total-grid progress-summary">
            <div>
              <span>{t("correct")}</span>
              <strong>{summary.correct}</strong>
            </div>

            <div>
              <span>{t("incorrect")}</span>
              <strong>{summary.incorrect}</strong>
            </div>

            <div>
              <span>{t("totalAttempts")}</span>
              <strong>{summary.attempts}</strong>
            </div>

            <div>
              <span>{t("accuracy")}</span>
              <strong>{summary.accuracy}%</strong>
            </div>

            <div>
              <span>{t("bestStreak")}</span>
              <strong>{summary.bestStreak}</strong>
            </div>
          </div>

          <figure className="progress-figure">
            <figcaption className="stats-subtitle">
              {t("progressDailyAccuracy")}
            </figcaption>

            <div className="progress-chart" aria-hidden="true">
              <div className="progress-scale">
                <span>100%</span>
                <span>0%</span>
              </div>

              <div
                className="progress-bars"
                style={{
                  gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))`,
                }}>
                {days.map((day) => (
                  <div key={day.date} className="progress-bar-slot">
                    {day.correct + day.incorrect > 0 && (
                      <span
                        className="progress-bar"
                        style={{
                          height: `${successRate(day.correct, day.incorrect)}%`,
                        }}
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="progress-dates" aria-hidden="true">
              <span>{formatDate(days[0].date)}</span>
              <span>{formatDate(today)}</span>
            </div>

            <p className="settings-help">{t("progressChartHelp")}</p>
          </figure>

          <details className="progress-details">
            <summary>{t("progressDetails")}</summary>

            <div
              className="progress-table-wrap"
              role="region"
              aria-label={t("progressDetails")}
              tabIndex={0}>
              <table className="progress-table">
                <caption className="stats-subtitle">
                  {t("progressDailyStats")}
                </caption>

                <thead>
                  <tr>
                    <th scope="col">{t("progressDate")}</th>
                    <th scope="col">{t("correct")}</th>
                    <th scope="col">{t("incorrect")}</th>
                    <th scope="col">{t("totalAttempts")}</th>
                    <th scope="col">{t("accuracy")}</th>
                    <th scope="col">{t("bestStreak")}</th>
                  </tr>
                </thead>

                <tbody>
                  {[...days].reverse().map((day) => {
                    const attempts = day.correct + day.incorrect;

                    return (
                      <tr key={day.date}>
                        <th scope="row">
                          <time dateTime={day.date}>
                            {formatDate(day.date)}
                          </time>
                        </th>

                        <td>{day.correct}</td>
                        <td>{day.incorrect}</td>
                        <td>{attempts}</td>

                        <td>
                          {attempts > 0
                            ? `${successRate(day.correct, day.incorrect)}%`
                            : "—"}
                        </td>

                        <td>{day.bestStreak}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </details>
        </>
      )}
    </section>
  );
}
