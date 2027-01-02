import type { ReactNode } from "react";

interface Props {
  practice: ReactNode;
  tools: ReactNode;
}

export default function PracticeLayout({ practice, tools }: Props) {
  return (
    <div className="main-grid">
      {practice}
      <div className="panel-column">{tools}</div>
    </div>
  );
}
