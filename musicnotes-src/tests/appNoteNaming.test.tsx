// @vitest-environment jsdom
import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { loadStoredData } from "../src/lib/storage";
import { loadUiPreferences } from "../src/lib/uiPreferences";
import { translations } from "../src/i18n/translations";
import {
  button,
  copy,
  currentQuestion,
  currentAnswer,
  input,
  mount,
  modeSelect,
  openView,
  setupAppTest,
  startExam,
  submit,
} from "./helpers/appTest";

setupAppTest();

function selectNaming(naming: "croatian" | "international" | "solfege") {
  fireEvent.change(screen.getByLabelText(copy.noteNaming), {
    target: { value: naming },
  });
}

describe("Note naming workflow", () => {
  it("changes naming without changing the question, scores or language", () => {
    vi.spyOn(Math, "random").mockReturnValue(4 / 9);
    const app = mount();
    const question = currentQuestion();
    expect(currentAnswer()).toBe("H");
    expect(loadUiPreferences().noteNaming).toBe("croatian");
    const before = loadStoredData();
    fireEvent.change(input(), { target: { value: "B" } });

    selectNaming("international");

    expect(input().value).toBe("");
    expect(input().placeholder).toBe(copy.placeholderLetterInternational);
    expect(currentQuestion()).toEqual(question);
    expect(currentAnswer()).toBe("B");
    expect(loadStoredData()).toEqual(before);
    expect(loadUiPreferences().language).toBe("hr");

    submit("B");
    expect(loadStoredData().profiles.notes.total.correct).toBe(1);

    fireEvent.change(screen.getByLabelText(copy.language), {
      target: { value: "en" },
    });
    expect(loadUiPreferences().noteNaming).toBe("international");
    expect(screen.getByLabelText(translations.en.noteNaming)).toBeTruthy();

    app.unmount();
    mount();
    expect(loadUiPreferences().noteNaming).toBe("international");
    expect(loadStoredData().profiles.notes.total.correct).toBe(1);
  });

  it("reviews the same pitch under the new naming convention", () => {
    vi.spyOn(Math, "random").mockReturnValue(4 / 9);
    mount();
    const question = currentQuestion();
    fireEvent.click(button(copy.dontKnow));
    expect(loadStoredData().mistakes).toHaveLength(1);
    selectNaming("international");
    const before = loadStoredData();
    openView("Progress");
    fireEvent.click(button(copy.reviewStart));
    expect(currentQuestion()).toEqual(question);
    expect(screen.queryByLabelText(copy.noteNaming)).toBeNull();
    submit("B");
    expect(loadStoredData().mistakes ?? []).toHaveLength(0);
    expect(loadStoredData().profiles).toEqual(before.profiles);
    expect(loadStoredData().progressHistory).toEqual(before.progressHistory);
  });

  it("uses the international input copy during an exam without adding settings", () => {
    mount();
    selectNaming("international");
    startExam();
    expect(input().placeholder).toBe(copy.placeholderLetterInternational);
    expect(screen.queryByLabelText(copy.noteNaming)).toBeNull();
    submit("H", copy.examSubmit);
    expect(screen.getByRole("alert").textContent).toBe(
      copy.invalidLetterInternational,
    );
  });

  it("only shows naming where applicable", () => {
    mount();
    for (const mode of ["intervals", "chords"]) {
      fireEvent.change(modeSelect(), { target: { value: mode } });
      expect(screen.queryByLabelText(copy.noteNaming)).toBeNull();
    }
    for (const mode of ["notes", "scales", "modes", "keys", "mixed"]) {
      fireEvent.change(modeSelect(), { target: { value: mode } });
      expect(screen.getByLabelText(copy.noteNaming)).toBeTruthy();
    }
  });
  it("uses fixed-do without changing the saved question or scores", () => {
    vi.spyOn(Math, "random").mockReturnValue(4 / 9);
    const app = mount();
    const question = currentQuestion();
    const before = loadStoredData();
    expect(currentAnswer()).toBe("H");

    selectNaming("solfege");
    expect(currentQuestion()).toEqual(question);
    expect(loadStoredData()).toEqual(before);
    expect(currentAnswer()).toBe("si");
    expect(input().placeholder).toBe(copy.placeholderLetterSolfege);
    submit("ti");
    expect(loadStoredData().profiles.notes.total.correct).toBe(1);

    app.unmount();
    mount();
    expect(loadUiPreferences().noteNaming).toBe("solfege");
  });

  it("preserves solfège in mistake review and printable exams", () => {
    vi.spyOn(Math, "random").mockReturnValue(4 / 9);
    mount();
    selectNaming("solfege");
    const question = currentQuestion();
    fireEvent.click(button(copy.dontKnow));
    const totals = loadStoredData().profiles;
    openView("Progress");
    fireEvent.click(button(copy.reviewStart));
    expect(currentQuestion()).toEqual(question);
    submit("si");
    expect(loadStoredData().mistakes ?? []).toHaveLength(0);
    expect(loadStoredData().profiles).toEqual(totals);
    fireEvent.click(button(copy.reviewStop));

    openView("Exams");
    fireEvent.click(button(copy.paperPrepare));
    expect(
      screen.getByText(copy.noteNamingSolfege, { exact: false }),
    ).toBeTruthy();
    fireEvent.click(button(copy.paperShowAnswerKey));
    expect(screen.getByRole("list").textContent).toContain("si");
  });
});
