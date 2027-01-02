// @vitest-environment jsdom
import { fireEvent, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  formatPracticeAnswer,
  practiceAnswerLabel,
  type PracticeQuestion,
} from "../src/domain/exercises";
import { questionSourceMode } from "../src/domain/mixed";
import { createDefaultProfiles } from "../src/domain/practice";
import { translations } from "../src/i18n/translations";
import {
  loadStoredData,
  saveStoredData,
  STORAGE_KEY,
} from "../src/lib/storage";
import { loadUiPreferences, saveUiPreferences } from "../src/lib/uiPreferences";
import {
  copy,
  button,
  input,
  modeSelect,
  currentQuestion,
  currentAnswer,
  submit,
  startExam,
  mount,
  openView,
  setupAppTest,
} from "./helpers/appTest";

setupAppTest();

describe("Exam workflows", () => {
  it("preserves a practice question and excludes exam answers from statistics", () => {
    mount();

    const question = currentQuestion();
    const saved = localStorage.getItem(STORAGE_KEY);

    startExam();

    expect(modeSelect().disabled).toBe(true);

    submit("?", copy.examSubmit);

    expect(screen.getByRole("alert").textContent).toBe(copy.invalidLetter);

    for (let i = 0; i < 10; i++) {
      submit(currentAnswer(), copy.examSubmit);
    }

    expect(
      screen.getByRole("heading", {
        name: copy.examResults,
      }),
    ).toBeTruthy();

    expect(screen.getByText("100%")).toBeTruthy();
    expect(localStorage.getItem(STORAGE_KEY)).toBe(saved);

    fireEvent.click(button(copy.examExit));

    expect(modeSelect().disabled).toBe(false);
    expect(currentQuestion()).toEqual(question);
  });

  it("honors exam cancellation and allows restarting a completed exam", () => {
    mount();
    startExam();

    vi.mocked(window.confirm).mockReturnValueOnce(false);

    fireEvent.click(button(copy.examCancel));

    expect(modeSelect().disabled).toBe(true);

    fireEvent.click(button(copy.examCancel));

    expect(modeSelect().disabled).toBe(false);

    startExam();

    for (let i = 0; i < 10; i++) {
      submit(currentAnswer(), copy.examSubmit);
    }

    fireEvent.click(button(copy.examRetry));

    expect(modeSelect().disabled).toBe(true);

    expect(
      screen.queryByRole("heading", {
        name: copy.examResults,
      }),
    ).toBeNull();

    expect(screen.getByText(/1 \/ 10/)).toBeTruthy();
  });

  it("opens and closes a paper exam without changing practice", () => {
    mount();

    const question = currentQuestion();

    fireEvent.change(input(), {
      target: { value: "C" },
    });

    const data = localStorage.getItem(STORAGE_KEY);

    openView("Exams");
    fireEvent.change(screen.getByLabelText(copy.examLength), {
      target: { value: "10" },
    });

    fireEvent.click(button(copy.paperPrepare));

    expect(screen.getAllByTestId("staff")).toHaveLength(10);

    fireEvent.click(button(copy.paperClose));

    openView("Practice");
    expect(currentQuestion()).toEqual(question);
    expect(input().value).toBe("C");
    expect(localStorage.getItem(STORAGE_KEY)).toBe(data);
  });

  it.each(["traditional", "scientific"] as const)(
    "validates the %s octave format in practice and exams",
    (octaveNotation) => {
      const profiles = createDefaultProfiles();

      profiles.notes.settings.answerMode = "letter-octave";

      saveStoredData({
        mode: "notes",
        profiles,
        legacyTotal: null,
      });

      saveUiPreferences({
        language: "hr",
        theme: "system",
        octaveNotation,
        noteNaming: "croatian",
      });

      mount();

      const invalid =
        octaveNotation === "traditional"
          ? copy.invalidOctaveTraditional
          : copy.invalidOctave;

      submit("?");

      expect(screen.getByRole("alert").textContent).toBe(invalid);

      submit(currentAnswer());

      expect(loadStoredData().profiles.notes.total.correct).toBe(1);

      startExam();

      submit("?", copy.examSubmit);

      expect(screen.getByRole("alert").textContent).toBe(invalid);

      submit(currentAnswer(), copy.examSubmit);

      expect(screen.queryByRole("alert")).toBeNull();
      expect(screen.getByText(/2 \/ 10/)).toBeTruthy();

      expect(loadStoredData().profiles.notes.total.correct).toBe(1);
    },
  );

  it("retains the requested key type in exam prompts and review", () => {
    const profiles = createDefaultProfiles();

    profiles.keys.settings.keyLevel = "minor";

    saveStoredData({
      mode: "keys",
      profiles,
      legacyTotal: null,
    });

    mount();
    startExam();

    for (let i = 0; i < 10; i++) {
      expect(
        screen.getByRole("heading", {
          name: copy.keyQuestionMinor,
        }),
      ).toBeTruthy();

      submit(currentAnswer(), copy.examSubmit);
    }

    fireEvent.click(
      screen.getAllByRole("button", {
        name: /PREPOZNAJ TONALITET/,
      })[0],
    );

    expect(screen.getByText(copy.keyQuestionMinor)).toBeTruthy();
  });

  it("prints a separate answer key for the same worksheet", () => {
    const print = vi.spyOn(window, "print").mockImplementation(() => {});
    mount();

    const practiceQuestion = currentQuestion();
    const stored = localStorage.getItem(STORAGE_KEY);
    const settings = loadStoredData().profiles.notes.settings;
    const octaveNotation = loadUiPreferences().octaveNotation;

    openView("Exams");
    fireEvent.change(screen.getByLabelText(copy.examLength), {
      target: { value: "10" },
    });

    fireEvent.click(button(copy.paperPrepare));

    const readQuestions = () =>
      screen
        .getAllByTestId("staff")
        .map(
          (staff) =>
            JSON.parse(
              staff.getAttribute("data-question")!,
            ) as PracticeQuestion,
        );

    const questions = readQuestions();

    const expected = questions.map((question) =>
      practiceAnswerLabel(question, settings, octaveNotation),
    );

    expect(
      screen.queryByRole("heading", {
        name: `MusicNotes — ${copy.paperAnswerKeyTitle}`,
      }),
    ).toBeNull();

    fireEvent.click(button(copy.paperShowAnswerKey));

    expect(screen.queryAllByTestId("staff")).toHaveLength(0);

    expect(
      screen.getByRole("heading", {
        name: `MusicNotes — ${copy.paperAnswerKeyTitle}`,
      }),
    ).toBeTruthy();

    expect(
      within(screen.getByRole("list"))
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual(expected);

    fireEvent.click(button(copy.paperPrintAnswerKey));
    expect(print).toHaveBeenCalledTimes(1);

    fireEvent.click(button(copy.paperShowExam));

    expect(readQuestions()).toEqual(questions);

    expect(
      screen.queryByRole("button", {
        name: copy.paperPrintAnswerKey,
      }),
    ).toBeNull();

    fireEvent.click(button(copy.paperPrint));
    expect(print).toHaveBeenCalledTimes(2);

    fireEvent.click(button(copy.paperClose));

    openView("Practice");
    expect(currentQuestion()).toEqual(practiceQuestion);
    expect(localStorage.getItem(STORAGE_KEY)).toBe(stored);
  });

  it("uses the current notation to score and review a mixed exam", () => {
    const profiles = createDefaultProfiles();
    profiles.mixed.settings.mixedModes = ["notes", "intervals"];

    saveStoredData({ mode: "mixed", profiles, legacyTotal: null });
    mount();

    const saved = localStorage.getItem(STORAGE_KEY);

    startExam();

    const en = translations.en;

    fireEvent.change(screen.getByLabelText(copy.language), {
      target: { value: "en" },
    });

    let firstInterval: {
      index: number;
      canonical: string;
      international: string;
    } | null = null;

    for (let index = 0; index < 10; index++) {
      const question = currentQuestion();
      const canonical = currentAnswer();
      const expected = formatPracticeAnswer(
        question,
        canonical,
        "international",
      );

      if (question.kind === "interval" && firstInterval === null) {
        firstInterval = {
          index,
          canonical,
          international: expected,
        };
      }

      submit(expected, en.examSubmit);
    }

    expect(screen.getByText("100%")).toBeTruthy();
    expect(firstInterval).not.toBeNull();

    const list = screen.getByRole("list");

    fireEvent.click(within(list).getAllByRole("button")[firstInterval!.index]);

    expect(
      screen.getByText(en.examCorrectAnswer + ":").parentElement?.textContent,
    ).toBe(`${en.examCorrectAnswer}: ${firstInterval!.international}`);

    fireEvent.change(screen.getByLabelText(en.language), {
      target: { value: "hr" },
    });

    expect(
      screen.getByText(copy.examCorrectAnswer + ":").parentElement?.textContent,
    ).toBe(`${copy.examCorrectAnswer}: ${firstInterval!.canonical}`);

    expect(screen.getByText("100%")).toBeTruthy();
    expect(localStorage.getItem(STORAGE_KEY)).toBe(saved);
  });

  it("localizes a mixed printable answer key without changing the saved practice", () => {
    const profiles = createDefaultProfiles();
    profiles.mixed.settings.mixedModes = ["notes", "intervals"];

    saveStoredData({ mode: "mixed", profiles, legacyTotal: null });
    mount();

    const en = translations.en;

    fireEvent.change(screen.getByLabelText(copy.language), {
      target: { value: "en" },
    });

    const saved = localStorage.getItem(STORAGE_KEY);
    const question = currentQuestion();

    openView("Exams");
    fireEvent.click(button(en.paperPrepare));

    const questions = screen
      .getAllByTestId("staff")
      .map(
        (staff) =>
          JSON.parse(staff.getAttribute("data-question")!) as PracticeQuestion,
      );

    const expected = questions.map((item) =>
      formatPracticeAnswer(
        item,
        practiceAnswerLabel(
          item,
          profiles[questionSourceMode("mixed", item)].settings,
          loadUiPreferences().octaveNotation,
        ),
        "international",
      ),
    );

    expect(questions.some((item) => item.kind === "interval")).toBe(true);

    fireEvent.click(button(en.paperShowAnswerKey));

    expect(
      within(screen.getByRole("list"))
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual(expected);

    fireEvent.click(button(en.paperClose));

    openView("Practice");
    expect(currentQuestion()).toEqual(question);
    expect(localStorage.getItem(STORAGE_KEY)).toBe(saved);
  });
});
