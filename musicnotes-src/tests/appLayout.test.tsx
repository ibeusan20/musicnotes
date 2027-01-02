// @vitest-environment jsdom
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { createDefaultProfiles } from "../src/domain/practice";
import { translations } from "../src/i18n/translations";
import { serializeBackup } from "../src/lib/backup";
import { loadStoredData } from "../src/lib/storage";
import { loadUiPreferences } from "../src/lib/uiPreferences";
import { version } from "../package.json";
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
import brandIcon from "../src/assets/branding/icon-192.png";

setupAppTest();

describe("Settings and layout workflows", () => {
  it("persists UI preferences and applies language and theme", () => {
    mount();

    fireEvent.change(screen.getByLabelText(copy.appearance), {
      target: { value: "dark" },
    });

    openView("Settings");
    fireEvent.change(screen.getByLabelText(copy.octaveNotation), {
      target: { value: "scientific" },
    });

    fireEvent.change(screen.getByLabelText(copy.language), {
      target: { value: "en" },
    });

    expect(loadUiPreferences()).toEqual({
      language: "en",
      theme: "dark",
      octaveNotation: "scientific",
      noteNaming: "croatian",
    });

    expect(document.documentElement.lang).toBe("en");
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(document.title).toBe(translations.en.documentTitle);
    openView("Practice");

    expect(
      screen.getByRole("button", {
        name: translations.en.check,
      }),
    ).toBeTruthy();
  });

  it("restores validated backup data and UI preferences", async () => {
    mount();

    const profiles = createDefaultProfiles();

    profiles.intervals.total = {
      correct: 7,
      incorrect: 0,
      bestStreak: 7,
    };

    const json = serializeBackup(
      {
        mode: "intervals",
        profiles,
        legacyTotal: null,
      },
      {
        language: "en",
        theme: "dark",
        octaveNotation: "scientific",
        noteNaming: "croatian",
      },
    );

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

    await waitFor(() => expect(loadStoredData().mode).toBe("intervals"));

    expect(loadStoredData().profiles.intervals.total.correct).toBe(7);

    expect(loadUiPreferences().language).toBe("en");
    openView("Practice");
    expect(currentQuestion().kind).toBe("interval");
  });

  it("renders the MusicNotes brand without duplicating its accessible name", () => {
    mount();

    const heading = screen.getByRole("heading", {
      level: 1,
      name: `MusicNotes v${version}`,
    });

    const logo = heading.querySelector("img");

    expect(logo?.getAttribute("src")).toBe(brandIcon);
    expect(logo?.getAttribute("alt")).toBe("");
    expect(within(heading).queryByRole("img")).toBeNull();
  });

  it("changes and persists independent key signature limits", () => {
    mount();

    expect(screen.queryByLabelText(copy.maxSharps)).toBeNull();

    fireEvent.change(modeSelect(), {
      target: { value: "keys" },
    });

    fireEvent.change(screen.getByLabelText(copy.keyLevel), {
      target: { value: "major" },
    });

    fireEvent.change(screen.getByLabelText(copy.maxSharps), {
      target: { value: "0" },
    });

    fireEvent.change(screen.getByLabelText(copy.maxFlats), {
      target: { value: "0" },
    });

    expect(currentQuestion()).toEqual({
      kind: "key-signature",
      value: {
        keySignature: "C",
        quality: "major",
        clef: "treble",
      },
    });

    submit("C-dur");
    fireEvent.click(button(copy.nextQuestion));

    expect(currentAnswer()).toBe("C-dur");

    fireEvent.change(modeSelect(), {
      target: { value: "scales" },
    });

    expect(
      (screen.getByLabelText(copy.maxSharps) as HTMLSelectElement).value,
    ).toBe("7");

    fireEvent.change(screen.getByLabelText(copy.maxFlats), {
      target: { value: "2" },
    });

    fireEvent.change(modeSelect(), {
      target: { value: "modes" },
    });

    expect(
      (screen.getByLabelText(copy.maxFlats) as HTMLSelectElement).value,
    ).toBe("7");

    fireEvent.change(modeSelect(), {
      target: { value: "keys" },
    });

    expect(
      (screen.getByLabelText(copy.maxFlats) as HTMLSelectElement).value,
    ).toBe("0");

    const { profiles } = loadStoredData();

    expect(profiles.keys.settings.maxSharps).toBe(0);
    expect(profiles.scales.settings.maxFlats).toBe(2);
    expect(profiles.keys.total.correct).toBe(1);
  });

  it("separates views and preserves the question, draft, exam length and import status", async () => {
    mount();
    const question = currentQuestion();
    fireEvent.change(input(), { target: { value: "C" } });
    expect(screen.queryByRole("heading", { name: copy.examTitle })).toBeNull();

    openView("Exams");
    expect(screen.queryByTestId("staff")).toBeNull();
    fireEvent.change(screen.getByLabelText(copy.examLength), {
      target: { value: "50" },
    });

    openView("Progress");
    expect(screen.getByRole("heading", { name: copy.progressTitle })).toBeTruthy();
    expect(screen.queryByRole("heading", { name: copy.examTitle })).toBeNull();

    openView("Settings");
    expect(screen.queryByRole("heading", { name: copy.progressTitle })).toBeNull();
    const file = new File(["invalid"], "backup.json");
    Object.defineProperty(file, "text", { value: async () => "invalid" });
    fireEvent.change(screen.getByLabelText(copy.backupImport), {
      target: { files: [file] },
    });
    expect(await screen.findByText(copy.backupInvalid)).toBeTruthy();

    openView("Practice");
    expect(input().value).toBe("C");
    expect(currentQuestion()).toEqual(question);

    openView("Exams");
    expect((screen.getByLabelText(copy.examLength) as HTMLSelectElement).value).toBe("50");

    openView("Settings");
    expect(screen.getByText(copy.backupInvalid)).toBeTruthy();
    expect(button(copy.navSettings).getAttribute("aria-current")).toBe("page");
  });

  it("ignores an unfinished backup import after leaving settings", async () => {
    mount();
    const before = loadStoredData();
    const profiles = createDefaultProfiles();
    const json = serializeBackup(
      { mode: "intervals", profiles, legacyTotal: null },
      loadUiPreferences(),
    );

    let finish!: (value: string) => void;
    const file = new File([json], "backup.json");
    Object.defineProperty(file, "text", {
      value: () => new Promise<string>((resolve) => { finish = resolve; }),
    });

    openView("Settings");
    fireEvent.change(screen.getByLabelText(copy.backupImport), {
      target: { files: [file] },
    });
    openView("Exams");
    startExam();

    await act(async () => finish(json));

    expect(loadStoredData()).toEqual(before);
    expect(window.confirm).not.toHaveBeenCalled();
    expect(screen.getByText(/1 \/ 10/)).toBeTruthy();
  });

  it("preserves practice feedback and disables navigation during review", () => {
    mount();
    fireEvent.click(button(copy.dontKnow));
    const question = currentQuestion();
    const feedback = screen.getByRole("status").textContent;

    openView("Progress");
    fireEvent.click(button(copy.reviewStart));
    expect((button(copy.navPractice) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(button(copy.reviewStop));

    expect(currentQuestion()).toEqual(question);
    expect(screen.getByRole("status").textContent).toBe(feedback);
    expect((button(copy.navExams) as HTMLButtonElement).disabled).toBe(false);
  });

  it("locks navigation during an exam and restores the practice draft", () => {
    mount();
    fireEvent.change(input(), { target: { value: "C" } });
    const question = currentQuestion();
    startExam();
    submit(currentAnswer(), copy.examSubmit);
    expect(screen.getByText(/2 \/ 10/)).toBeTruthy();

    for (const label of [copy.navPractice, copy.navProgress, copy.navSettings]) {
      expect((button(label) as HTMLButtonElement).disabled).toBe(true);
    }

    expect(screen.queryByRole("heading", { name: copy.exerciseSettings })).toBeNull();
    fireEvent.click(button(copy.examCancel));
    expect((button(copy.navProgress) as HTMLButtonElement).disabled).toBe(false);
    expect(currentQuestion()).toEqual(question);
    expect(input().value).toBe("C");
  });
});
