import type { Translate, TranslationKey } from "../i18n/translations";

const views = [
  ["practice", "navPractice"],
  ["exams", "navExams"],
  ["progress", "navProgress"],
  ["settings", "navSettings"],
] as const satisfies readonly (readonly [string, TranslationKey])[];

export type AppView = (typeof views)[number][0];

interface Props {
  view: AppView;
  locked: boolean;
  onChange: (view: AppView) => void;
  t: Translate;
}

export default function AppNavigation({ view, locked, onChange, t }: Props) {
  return (
    <nav className="app-navigation" aria-label={t("appNavigation")}>
      {views.map(([id, label]) => (
        <button
          key={id}
          type="button"
          className="button secondary"
          aria-current={view === id ? "page" : undefined}
          disabled={locked && view !== id}
          onClick={() => onChange(id)}>
          {t(label)}
        </button>
      ))}
    </nav>
  );
}
