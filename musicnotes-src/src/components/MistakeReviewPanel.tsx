import { MAX_MISTAKES, type MistakeReview } from "../domain/mistakes";
import type { Translate } from "../i18n/translations";

interface Props {
  pending: number;
  review: MistakeReview | null;
  onStart: () => void;
  onStop: () => void;
  t: Translate;
}

export default function MistakeReviewPanel({
  pending,
  review,
  onStart,
  onStop,
  t,
}: Props) {
  return (
    <section className="panel review-panel" aria-labelledby="review-title">
      <h2 id="review-title">{t("reviewTitle")}</h2>

      <p className="settings-help" aria-live="polite">
        {t("reviewPending")}: <strong>{pending}</strong>
      </p>

      {review ? (
        <>
          <div className="stats-grid">
            <div className="stat">
              <span>{t("correct")}</span>
              <strong className="positive">{review.stats.correct}</strong>
            </div>

            <div className="stat">
              <span>{t("incorrect")}</span>
              <strong className="negative">{review.stats.incorrect}</strong>
            </div>

            <div className="stat">
              <span>{t("attempts")}</span>
              <strong>{review.stats.correct + review.stats.incorrect}</strong>
            </div>
          </div>

          <p className="settings-help">
            {t(pending === 0 ? "reviewComplete" : "reviewSeparate")}
          </p>

          <button type="button" className="button secondary" onClick={onStop}>
            {t("reviewStop")}
          </button>
        </>
      ) : (
        <>
          <p className="settings-help">
            {t(pending === 0 ? "reviewEmpty" : "reviewHelp")}{" "}
            {t("reviewLimit").replace("{limit}", String(MAX_MISTAKES))}
          </p>

          <button
            type="button"
            className="button secondary"
            disabled={pending === 0}
            onClick={onStart}>
            {t("reviewStart")}
          </button>
        </>
      )}
    </section>
  );
}
