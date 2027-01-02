// @vitest-environment jsdom
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  formatPracticeAnswer,
  type PracticeQuestion,
} from "../src/domain/exercises";
import { localDateKey, recordProgress } from "../src/domain/progress";
import { createDefaultProfiles } from "../src/domain/practice";
import { translations } from "../src/i18n/translations";
import { serializeBackup } from "../src/lib/backup";
import { loadStoredData, saveStoredData } from "../src/lib/storage";
import { loadUiPreferences, saveUiPreferences } from "../src/lib/uiPreferences";
import { createMistake } from "../src/domain/mistakes";
import { DEFAULT_SETTINGS } from "../src/domain/music";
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

describe("Mistake review workflows", () => {
  it("records a valid incorrect answer but not a correct answer", () => {
    mount();

    const question = currentQuestion();
    const correct = currentAnswer();

    submit(correct.toLowerCase() === "c" ? "D" : "C");

    expect(loadStoredData().mistakes?.[0].question).toEqual(question);

    fireEvent.click(button(copy.next));
    submit(currentAnswer());

    expect(loadStoredData().mistakes).toHaveLength(1);
    expect(loadStoredData().profiles.notes.total.correct).toBe(1);
    expect(loadStoredData().profiles.notes.total.incorrect).toBe(1);
  });

  it("persists revealed mistakes and reviews them with the original context without changing regular statistics", () => {
    const profiles = createDefaultProfiles();

    profiles.notes.settings.answerMode = "letter-octave";

    saveStoredData({
      mode: "notes",
      profiles,
      legacyTotal: null,
    });

    const first = mount();

    openView("Progress");
    expect((button(copy.reviewStart) as HTMLButtonElement).disabled).toBe(true);

    openView("Practice");
    const question = currentQuestion();
    const expected = currentAnswer();

    submit("not-a-note");

    expect(loadStoredData().mistakes ?? []).toHaveLength(0);

    fireEvent.click(button(copy.dontKnow));

    expect(loadStoredData().mistakes).toHaveLength(1);
    expect(loadStoredData().profiles.notes.total.incorrect).toBe(1);

    // Reopen the app with another mode and a different octave preference.
    fireEvent.change(modeSelect(), {
      target: { value: "chords" },
    });

    first.unmount();

    saveUiPreferences({
      ...loadUiPreferences(),
      octaveNotation: "scientific",
    });

    mount();

    const original = currentQuestion();
    const totals = loadStoredData().profiles;
    const history = loadStoredData().progressHistory;

    openView("Progress");
    fireEvent.click(button(copy.reviewStart));

    expect(currentQuestion()).toEqual(question);

    expect(input().placeholder).toBe(copy.placeholderOctaveTraditional);

    expect(modeSelect().disabled).toBe(true);

    expect(
      screen.queryByRole("button", {
        name: copy.examStart,
      }),
    ).toBeNull();

    submit("not-a-note");

    expect(loadStoredData().mistakes).toHaveLength(1);

    fireEvent.click(button(copy.dontKnow));

    expect(loadStoredData().mistakes).toHaveLength(1);
    expect(loadStoredData().profiles).toEqual(totals);
    expect(loadStoredData().progressHistory).toEqual(history);

    fireEvent.click(button(copy.next));

    expect(currentQuestion()).toEqual(question);

    submit(expected);

    expect(loadStoredData().mistakes ?? []).toHaveLength(0);
    expect(screen.getByText(copy.reviewComplete)).toBeTruthy();
    expect(loadStoredData().profiles).toEqual(totals);
    expect(loadStoredData().progressHistory).toEqual(history);

    fireEvent.click(button(copy.reviewStop));

    expect(currentQuestion()).toEqual(original);
    expect(modeSelect().disabled).toBe(false);

    openView("Progress");
    expect((button(copy.reviewStart) as HTMLButtonElement).disabled).toBe(true);
  });

  it("does not collect exam answers and keeps review unavailable during exams", () => {
    mount();
    startExam();

    const expected = currentAnswer();

    submit(expected.toLowerCase() === "c" ? "D" : "C", copy.examSubmit);

    expect(loadStoredData().mistakes ?? []).toHaveLength(0);

    expect(
      screen.queryByRole("button", {
        name: copy.reviewStart,
      }),
    ).toBeNull();

    expect(loadStoredData().profiles.notes.total.incorrect).toBe(0);
    expect(loadStoredData().progressHistory).toBeUndefined();
  });

  it("reviews mixed intervals with the current language and preserves the originating mode", () => {
    const profiles = createDefaultProfiles();

    profiles.mixed.settings.mixedModes = ["intervals"];

    saveStoredData({
      mode: "mixed",
      profiles,
      legacyTotal: null,
    });

    mount();

    const question = currentQuestion();
    const answer = currentAnswer();

    fireEvent.click(button(copy.dontKnow));

    expect(loadStoredData().mistakes?.[0].originMode).toBe("mixed");

    expect(loadStoredData().mistakes?.[0].question.sourceMode).toBe(
      "intervals",
    );

    openView("Progress");
    fireEvent.click(button(copy.reviewStart));

    fireEvent.change(screen.getByLabelText(copy.language), {
      target: { value: "en" },
    });

    const en = translations.en;

    expect(currentQuestion()).toEqual(question);

    submit(formatPracticeAnswer(question, answer, "international"), en.check);

    expect(loadStoredData().mistakes ?? []).toHaveLength(0);
    expect(loadStoredData().profiles.mixed.total.incorrect).toBe(1);
    expect(loadStoredData().profiles.mixed.total.correct).toBe(0);
  });

  it("restores mistakes from a backup and clears them when restoring an older backup", async () => {
    const question: PracticeQuestion = {
      kind: "note",
      value: {
        letter: "C",
        octave: 4,
        clef: "treble",
        accidental: "none",
      },
    };

    const mistake = createMistake(
      "notes",
      question,
      DEFAULT_SETTINGS,
      "traditional",
      false,
    );

    const profiles = createDefaultProfiles();

    const progressHistory = recordProgress({}, "notes", false, localDateKey());

    const json = serializeBackup(
      {
        mode: "notes",
        profiles,
        legacyTotal: null,
        mistakes: [mistake],
        progressHistory,
      },
      loadUiPreferences(),
    );

    mount();

    const file = new File([json], "backup.json", {
      type: "application/json",
    });

    Object.defineProperty(file, "text", {
      value: async () => json,
    });

    openView("Settings");
    fireEvent.change(screen.getByLabelText(copy.backupImport), {
      target: { files: [file] },
    });

    await waitFor(() => expect(loadStoredData().mistakes).toEqual([mistake]));
    expect(loadStoredData().progressHistory).toEqual(progressHistory);

    openView("Progress");
    expect((button(copy.reviewStart) as HTMLButtonElement).disabled).toBe(
      false,
    );

    const olderJson = serializeBackup(
      {
        mode: "notes",
        profiles,
        legacyTotal: null,
      },
      loadUiPreferences(),
    );

    const olderFile = new File([olderJson], "old-backup.json", {
      type: "application/json",
    });

    Object.defineProperty(olderFile, "text", {
      value: async () => olderJson,
    });

    openView("Settings");
    fireEvent.change(screen.getByLabelText(copy.backupImport), {
      target: { files: [olderFile] },
    });

    await waitFor(() =>
      expect(loadStoredData().mistakes ?? []).toHaveLength(0),
    );

    expect(loadStoredData().progressHistory).toBeUndefined();

    openView("Progress");
    expect((button(copy.reviewStart) as HTMLButtonElement).disabled).toBe(true);
  });
});
