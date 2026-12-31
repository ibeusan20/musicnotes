// @vitest-environment jsdom
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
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
  mockViewport,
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

    fireEvent.change(screen.getByLabelText(copy.backupImport), {
      target: { files: [file] },
    });

    await waitFor(() => expect(loadStoredData().mode).toBe("intervals"));

    expect(loadStoredData().profiles.intervals.total.correct).toBe(7);

    expect(loadUiPreferences().language).toBe("en");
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

  it("reflows panels without losing practice, exam length or backup status", async () => {
    const resize = mockViewport(1280);
    mount();

    const grid = document.querySelector(".main-grid")!;

    const headings = (selector: string) =>
      Array.from(
        grid.querySelectorAll(`${selector} h2`),
        (element) => element.textContent,
      );

    expect(headings(".secondary-column")).toEqual([
      copy.stats,
      copy.settings,
      copy.backupTitle,
      copy.reset,
    ]);

    expect(headings(".primary-tools")).toEqual([
      copy.progressTitle,
      copy.reviewTitle,
      copy.examTitle,
    ]);

    const question = currentQuestion();
    const answerInput = input();
    const length = screen.getByLabelText(copy.examLength) as HTMLSelectElement;

    fireEvent.change(answerInput, {
      target: { value: "C" },
    });

    fireEvent.change(length, {
      target: { value: "50" },
    });

    const file = new File(["invalid"], "backup.json");

    Object.defineProperty(file, "text", {
      value: async () => "invalid",
    });

    fireEvent.change(screen.getByLabelText(copy.backupImport), {
      target: { files: [file] },
    });

    resize(1100);

    expect(headings(".primary-tools")).toEqual([
      copy.stats,
      copy.progressTitle,
      copy.reviewTitle,
      copy.examTitle,
      copy.reset,
    ]);
    expect(headings(".secondary-column")).toEqual([
      copy.settings,
      copy.backupTitle,
    ]);

    expect(await screen.findByText(copy.backupInvalid)).toBeTruthy();

    resize(760);

    expect(grid.querySelector(".secondary-column")).toBeNull();

    expect(headings(".primary-tools")).toEqual([
      copy.stats,
      copy.settings,
      copy.progressTitle,
      copy.reviewTitle,
      copy.examTitle,
      copy.backupTitle,
      copy.reset,
    ]);

    expect(screen.getByText(copy.backupInvalid)).toBeTruthy();

    resize(1101);

    expect(grid.classList.contains("main-grid--wide")).toBe(true);
    expect(input()).toBe(answerInput);
    expect(input().value).toBe("C");
    expect(currentQuestion()).toEqual(question);
    expect(screen.getByLabelText(copy.examLength)).toBe(length);
    expect(length.value).toBe("50");
    expect(screen.getByText(copy.backupInvalid)).toBeTruthy();
  });

  it("keeps the active exam and hides other panels across layout changes", () => {
    const resize = mockViewport(1280);
    mount();

    startExam();
    submit(currentAnswer(), copy.examSubmit);

    const question = currentQuestion();
    const grid = document.querySelector(".main-grid")!;

    for (const width of [1100, 760, 1280]) {
      resize(width);

      expect(grid.classList.contains("main-grid--focused")).toBe(true);

      expect(grid.querySelectorAll(".panel")).toHaveLength(2);

      expect(
        screen.queryByRole("heading", {
          name: copy.settings,
        }),
      ).toBeNull();

      expect(screen.getByText(/2 \/ 10/)).toBeTruthy();
      expect(currentQuestion()).toEqual(question);
    }
  });

  it.each([1280, 1024, 390])(
    "renders settings before the exam panel at %ipx",
    (width) => {
      mockViewport(width);
      mount();

      const settings = screen.getByRole("heading", {
        name: copy.settings,
      });

      const exam = screen.getByRole("heading", {
        name: copy.examTitle,
      });

      expect(
        settings.compareDocumentPosition(exam) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    },
  );
});
