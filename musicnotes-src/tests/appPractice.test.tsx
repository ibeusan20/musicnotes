// @vitest-environment jsdom
import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { formatPracticeAnswer } from "../src/domain/exercises";
import { questionSourceMode } from "../src/domain/mixed";
import { createDefaultProfiles } from "../src/domain/practice";
import { translations } from "../src/i18n/translations";
import { loadStoredData, saveStoredData } from "../src/lib/storage";
import { PRACTICE_MODES } from "../src/domain/music";
import {
  copy,
  button,
  input,
  modeSelect,
  currentQuestion,
  currentAnswer,
  submit,
  mount,
  openView,
  setupAppTest,
} from "./helpers/appTest";

setupAppTest();

describe("Practice workflows", () => {
  it("validates, scores once, advances and persists practice", () => {
    mount();

    const question = currentQuestion();

    submit("?");

    expect(screen.getByRole("alert").textContent).toBe(copy.invalidLetter);

    expect(currentQuestion()).toEqual(question);

    expect(loadStoredData().profiles.notes.total.correct).toBe(0);

    submit(currentAnswer());

    expect(screen.getByRole("status").textContent).toContain(
      copy.correctFeedback,
    );

    expect(loadStoredData().profiles.notes.total.correct).toBe(1);

    fireEvent.click(button(copy.next));

    expect(input().value).toBe("");
    expect(currentQuestion()).not.toEqual(question);

    expect(loadStoredData().profiles.notes.total.correct).toBe(1);
  });

  it("keeps settings and totals separate when switching exercise modes", () => {
    mount();
    submit(currentAnswer());

    fireEvent.change(modeSelect(), {
      target: { value: "intervals" },
    });

    expect(currentQuestion().kind).toBe("interval");
    expect(loadStoredData().profiles.intervals.total.correct).toBe(0);
    expect(loadStoredData().profiles.notes.total.correct).toBe(1);

    fireEvent.change(modeSelect(), {
      target: { value: "notes" },
    });

    expect(loadStoredData().profiles.notes.total.correct).toBe(1);
  });

  it("uses the source settings but scores mixed practice independently", () => {
    const profiles = createDefaultProfiles();

    profiles.mixed.settings.mixedModes = ["notes"];
    profiles.notes.settings.answerMode = "letter-octave";

    saveStoredData({
      mode: "mixed",
      profiles,
      legacyTotal: null,
    });

    mount();

    expect(currentQuestion().sourceMode).toBe("notes");

    submit(currentAnswer());

    expect(loadStoredData().profiles.mixed.total.correct).toBe(1);
    expect(loadStoredData().profiles.notes.total.correct).toBe(0);
    expect(loadStoredData().progressHistory?.mixed?.[0].correct).toBe(1);
    expect(loadStoredData().progressHistory?.notes).toBeUndefined();
  });

  it("resets the session without deleting totals and confirms clearing totals", () => {
    mount();
    submit(currentAnswer());

    fireEvent.click(button(copy.resetSession));

    expect(loadStoredData().profiles.notes.total.correct).toBe(1);

    vi.mocked(window.confirm).mockReturnValueOnce(false);

    openView("Settings");
    fireEvent.click(button(copy.resetAll));

    expect(loadStoredData().profiles.notes.total.correct).toBe(1);

    fireEvent.click(button(copy.resetAll));

    expect(loadStoredData().profiles.notes.total.correct).toBe(0);
  });

  it.each(PRACTICE_MODES)(
    "reveals the answer and scores one incorrect attempt in %s",
    (mode) => {
      const profiles = createDefaultProfiles();
      profiles.mixed.settings.mixedModes = ["notes"];

      saveStoredData({ mode, profiles, legacyTotal: null });
      mount();

      const question = currentQuestion();
      const expected = currentAnswer();
      const reveal = button(copy.dontKnow) as HTMLButtonElement;

      fireEvent.click(reveal);

      const feedback = screen.getByRole("status");
      expect(feedback.textContent).toContain(copy.incorrectFeedback);
      expect(feedback.textContent).toContain(expected);
      expect(currentQuestion()).toEqual(question);

      expect(reveal.disabled).toBe(true);
      fireEvent.click(reveal);

      const totals = loadStoredData().profiles;

      expect(totals[mode].total).toMatchObject({
        correct: 0,
        incorrect: 1,
      });

      for (const otherMode of PRACTICE_MODES) {
        if (otherMode !== mode) {
          expect(totals[otherMode].total.incorrect).toBe(0);
        }
      }

      const next = button(
        questionSourceMode(mode, question) === "notes"
          ? copy.next
          : copy.nextQuestion,
      );

      expect(document.activeElement).toBe(next);

      fireEvent.click(next);

      expect(reveal.disabled).toBe(false);
      expect(input().value).toBe("");
      expect(loadStoredData().profiles[mode].total.incorrect).toBe(1);
    },
  );

  it("clears invalid input, resets the streak and reveals ear-training notation", () => {
    const profiles = createDefaultProfiles();
    profiles.notes.settings.earTraining = true;
    profiles.notes.settings.answerMode = "letter-octave";

    saveStoredData({
      mode: "notes",
      profiles,
      legacyTotal: null,
    });

    mount();
    submit(currentAnswer());
    fireEvent.click(button(copy.next));

    expect(screen.getByText(copy.earTrainingPrompt)).toBeTruthy();

    expect(screen.getByText(copy.streak).parentElement?.textContent).toBe(
      `${copy.streak}1`,
    );

    submit("?");

    expect(screen.getByRole("alert")).toBeTruthy();
    expect(loadStoredData().profiles.notes.total.incorrect).toBe(0);

    const expected = currentAnswer();

    fireEvent.click(button(copy.dontKnow));

    expect(input().value).toBe("");
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.queryByText(copy.earTrainingPrompt)).toBeNull();
    expect(screen.getByRole("status").textContent).toContain(expected);

    expect(screen.getByText(copy.streak).parentElement?.textContent).toBe(
      `${copy.streak}0`,
    );

    expect(loadStoredData().profiles.notes.total).toEqual({
      correct: 1,
      incorrect: 1,
      bestStreak: 1,
    });
  });

  it("localizes the reveal action and hides it during exams", () => {
    mount();

    fireEvent.change(screen.getByLabelText(copy.language), {
      target: { value: "en" },
    });

    const en = translations.en;
    expect(button(en.dontKnow)).toBeTruthy();

    openView("Exams");
    fireEvent.click(button(en.examStart));

    expect(screen.queryByRole("button", { name: en.dontKnow })).toBeNull();

    fireEvent.click(button(en.examCancel));

    expect(button(en.dontKnow)).toBeTruthy();
  });

  it.each(["intervals", "mixed"] as const)(
    "uses international interval notation in %s without changing practice state",
    (mode) => {
      const profiles = createDefaultProfiles();
      profiles.mixed.settings.mixedModes = ["intervals"];

      saveStoredData({ mode, profiles, legacyTotal: null });
      mount();

      const question = currentQuestion();
      const canonical = currentAnswer();
      const expected = formatPracticeAnswer(
        question,
        canonical,
        "international",
      );
      const en = translations.en;

      fireEvent.change(input(), { target: { value: "M3" } });

      fireEvent.change(screen.getByLabelText(copy.language), {
        target: { value: "en" },
      });

      expect(input().value).toBe("");
      expect(currentQuestion()).toEqual(question);
      expect(input().placeholder).toBe(en.placeholderInterval);
      expect(screen.getByText(en.intervalHint)).toBeTruthy();

      submit("P3", en.check);

      expect(screen.getByRole("alert").textContent).toBe(en.invalidInterval);

      expect(loadStoredData().profiles[mode].total.incorrect).toBe(0);

      submit(expected, en.check);

      expect(screen.getByRole("status").textContent).toContain(
        `${en.answerIs} ${expected}.`,
      );

      expect(screen.getByRole("status").textContent).toContain(
        en.correctFeedback,
      );

      expect(loadStoredData().profiles[mode].total.correct).toBe(1);

      fireEvent.change(screen.getByLabelText(en.language), {
        target: { value: "hr" },
      });

      expect(screen.getByRole("status").textContent).toContain(
        `${copy.answerIs} ${canonical}.`,
      );

      expect(currentQuestion()).toEqual(question);

      expect(loadStoredData().profiles[mode].total.correct).toBe(1);
    },
  );
});
