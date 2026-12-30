// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import PaperExamView from "../src/components/PaperExamView";
import { createPaperExam } from "../src/domain/paperExam";
import { createDefaultProfiles } from "../src/domain/practice";
import { translations } from "../src/i18n/translations";
import type { StaffVariant } from "../src/components/staffLayout";

vi.mock("../src/components/MusicStaff", () => ({
  default: ({ variant }: { variant?: StaffVariant }) => (
    <div data-testid="staff" data-variant={variant} />
  ),
}));

const t = (key: keyof typeof translations.hr) => translations.hr[key];

beforeEach(() => {
  vi.spyOn(window, "scrollTo").mockImplementation(() => {});
  vi.spyOn(Math, "random").mockReturnValue(0.37);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("Printable exam layout", () => {
  it.each(["notes", "intervals", "chords", "keys"] as const)(
    "uses the compact layout for %s",
    (mode) => {
      const paper = createPaperExam(mode, createDefaultProfiles(), 10);
      render(
        <PaperExamView
          paper={paper}
          intervalNotation="croatian"
          language="hr"
          onClose={() => {}}
          t={t}
        />,
      );

      const list = screen.getByRole("list");
      expect(list.classList.contains("paper-question-list--compact")).toBe(
        true,
      );
      expect(within(list).getAllByRole("listitem")).toHaveLength(10);

      for (const staff of within(list).getAllByTestId("staff")) {
        expect(staff.getAttribute("data-variant")).toBe("paper");
      }
    },
  );

  it.each(["scales", "modes", "mixed"] as const)(
    "preserves full-width long notation and question order in %s",
    (mode) => {
      const paper = createPaperExam(mode, createDefaultProfiles(), 10);
      render(
        <PaperExamView
          paper={paper}
          intervalNotation="croatian"
          language="hr"
          onClose={() => {}}
          t={t}
        />,
      );

      const list = screen.getByRole("list");
      const items = within(list).getAllByRole("listitem");
      expect(list.classList.contains("paper-question-list--compact")).toBe(
        false,
      );
      expect(items).toHaveLength(paper.length);

      items.forEach((item, index) => {
        expect(item.textContent).toMatch(new RegExp(`^${index + 1}\\. `));
        expect(item.classList.contains("paper-question--scale")).toBe(
          paper.questions[index].question.kind === "scale",
        );
        expect(
          within(item).getByTestId("staff").getAttribute("data-variant"),
        ).toBe("paper");
      });
    },
  );

  it("uses compact layout in mixed exams without scales or modes", () => {
    const profiles = createDefaultProfiles();
    profiles.mixed.settings.mixedModes = ["notes", "keys"];
    const paper = createPaperExam("mixed", profiles, 10);
    render(
      <PaperExamView
        paper={paper}
        intervalNotation="croatian"
        language="hr"
        onClose={() => {}}
        t={t}
      />,
    );

    expect(
      screen
        .getByRole("list")
        .classList.contains("paper-question-list--compact"),
    ).toBe(true);
  });

  it("keeps the answer key separate and in the original order", () => {
    const paper = createPaperExam("mixed", createDefaultProfiles(), 50);
    render(
      <PaperExamView
        paper={paper}
        intervalNotation="croatian"
        language="hr"
        onClose={() => {}}
        t={t}
      />,
    );
    fireEvent.click(
      screen.getByRole("button", { name: t("paperShowAnswerKey") }),
    );

    expect(screen.queryAllByTestId("staff")).toHaveLength(0);
    expect(
      screen.getAllByRole("listitem").map((item) => item.textContent),
    ).toEqual(paper.answerKey);

    fireEvent.click(screen.getByRole("button", { name: t("paperShowExam") }));
    expect(screen.getAllByTestId("staff")).toHaveLength(50);
  });
});
