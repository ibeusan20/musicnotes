import { useSyncExternalStore, type ReactNode } from "react";

type PanelLayout = "wide" | "medium" | "compact";

const COMPACT_QUERY = "(max-width: 760px)";
const MEDIUM_QUERY = "(max-width: 1100px)";

function getLayout(): PanelLayout {
  if (window.matchMedia(COMPACT_QUERY).matches) return "compact";
  if (window.matchMedia(MEDIUM_QUERY).matches) return "medium";
  return "wide";
}

function subscribe(onChange: () => void) {
  const queries = [COMPACT_QUERY, MEDIUM_QUERY].map((query) =>
    window.matchMedia(query),
  );

  for (const media of queries) {
    media.addEventListener("change", onChange);
  }

  return () => {
    for (const media of queries) {
      media.removeEventListener("change", onChange);
    }
  };
}

interface Props {
  practice: ReactNode;
  statistics: ReactNode;
  settings: ReactNode;
  exam: ReactNode;
  backup: ReactNode;
  reset: ReactNode;
  examActive: boolean;
}

export default function PracticeLayout({
  practice,
  statistics,
  settings,
  exam,
  backup,
  reset,
  examActive,
}: Props) {
  const layout = useSyncExternalStore(subscribe, getLayout);

  return (
    <div
      className={`main-grid main-grid--${layout}${
        examActive ? " main-grid--exam" : ""
      }`}>
      {practice}

      {!examActive && layout !== "compact" && (
        <div className="panel-column secondary-column">
          {layout === "wide" && statistics}
          {settings}
          {layout === "medium" && backup}
        </div>
      )}

      <div className="panel-column primary-tools">
        {!examActive && layout !== "wide" && statistics}
        {!examActive && layout === "compact" && settings}
        {exam}
        {!examActive && layout !== "medium" && backup}
        {!examActive && reset}
      </div>
    </div>
  );
}
