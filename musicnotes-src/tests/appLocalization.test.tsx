// @vitest-environment jsdom
import { fireEvent, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { createDefaultProfiles } from "../src/domain/practice";
import { formatLocalizedPracticeAnswer } from "../src/i18n/practicecopy";
import { translations } from "../src/i18n/translations";
import {
  loadStoredData,
  saveStoredData,
  STORAGE_KEY,
} from "../src/lib/storage";
import { loadUiPreferences } from "../src/lib/uiPreferences";
import {
  button,
  copy,
  currentQuestion,
  currentAnswer,
  input,
  mount,
  openView,
  setupAppTest,
  startExam,
  submit,
} from "./helpers/appTest";

setupAppTest();

const en = translations.en;

function prepareKeys(quality: "major" | "minor") {
  const profiles = createDefaultProfiles();
  profiles.keys.settings.keyLevel = quality;
  saveStoredData({ mode: "keys", profiles, legacyTotal: null });
}

function switchToEnglish() {
  fireEvent.change(screen.getByLabelText(copy.language), {
    target: { value: "en" },
  });
}

function englishAnswer() {
  return formatLocalizedPracticeAnswer(
    currentQuestion(),
    currentAnswer(),
    "international",
    loadUiPreferences().noteNaming,
    "en",
  );
}

describe("English practice, exam and print workflows", () => {
  it("localizes prompts, examples and feedback without changing saved naming or question", () => {
    prepareKeys("major");
    mount();
    const question = currentQuestion();
    const stored = localStorage.getItem(STORAGE_KEY);
    expect(
      screen.getByRole("heading", { name: copy.keyQuestionMajor }),
    ).toBeTruthy();

    switchToEnglish();
    expect(
      screen.getByRole("heading", { name: en.keyQuestionMajor }),
    ).toBeTruthy();
    expect(input().placeholder).toBe(en.placeholderKey);
    expect(currentQuestion()).toEqual(question);
    expect(localStorage.getItem(STORAGE_KEY)).toBe(stored);
    expect(loadUiPreferences().noteNaming).toBe("croatian");

    const expected = englishAnswer();
    submit(expected, en.check);
    expect(screen.getByRole("status").textContent).toContain(expected);
    expect(loadStoredData().profiles.keys.total.correct).toBe(1);

    fireEvent.change(screen.getByLabelText(en.language), {
      target: { value: "hr" },
    });
    expect(screen.getByRole("status").textContent).toContain(currentAnswer());
    expect(loadStoredData().profiles.keys.total.correct).toBe(1);
  });

  it("localizes online exam prompts and review without changing the saved practice", () => {
    prepareKeys("minor");
    mount();
    startExam();
    const saved = localStorage.getItem(STORAGE_KEY);
    switchToEnglish();

    const expected = englishAnswer();
    for (let i = 0; i < 10; i++) {
      expect(
        screen.getByRole("heading", { name: en.keyQuestionMinor }),
      ).toBeTruthy();
      submit(englishAnswer(), en.examSubmit);
    }
    expect(screen.getByText("100%")).toBeTruthy();
    fireEvent.click(
      screen.getAllByRole("button", { name: /IDENTIFY THE KEY/ })[0],
    );
    expect(screen.getByText(en.keyQuestionMinor)).toBeTruthy();
    expect(
      screen.getAllByText(expected, { exact: false }).length,
    ).toBeGreaterThan(0);
    expect(localStorage.getItem(STORAGE_KEY)).toBe(saved);
  });

  it("localizes printable worksheet prompts and answer keys", () => {
    prepareKeys("major");
    mount();
    const saved = localStorage.getItem(STORAGE_KEY);
    switchToEnglish();
    openView("Exams");
    fireEvent.click(button(en.paperPrepare));
    expect(
      screen.getAllByText(new RegExp(en.keyQuestionMajor.replace("?", "\\?"))),
    ).not.toHaveLength(0);
    fireEvent.click(button(en.paperShowAnswerKey));
    const list = screen.getByRole("list");
    const items = within(list).getAllByRole("listitem");
    expect(items.length).toBeGreaterThan(0);
    for (const item of items) {
      expect(item.textContent).toMatch(/ major$/);
      expect(item.textContent).not.toContain("-dur");
    }
    expect(localStorage.getItem(STORAGE_KEY)).toBe(saved);
  });
});
