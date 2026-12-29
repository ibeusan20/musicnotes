// @vitest-environment jsdom
import { StrictMode } from "react";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  act,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "../src/App";
import {
  formatPracticeAnswer,
  practiceAnswerLabel,
  type PracticeQuestion,
} from "../src/domain/exercises";
import { questionSourceMode } from "../src/domain/mixed";
import {
  localDateKey,
  recordProgress,
  shiftDate,
} from "../src/domain/progress";
import { createDefaultProfiles } from "../src/domain/practice";
import { translations } from "../src/i18n/translations";
import { playEvents, stopPlayback } from "../src/lib/audio";
import { serializeBackup } from "../src/lib/backup";
import {
  loadStoredData,
  saveStoredData,
  STORAGE_KEY,
} from "../src/lib/storage";
import { loadUiPreferences, saveUiPreferences } from "../src/lib/uiPreferences";
import { privacyCopy } from "../src/i18n/privacy";
import brandIcon from "../src/assets/branding/icon-192.png";
import { version } from "../package.json";
import { PRACTICE_MODES } from "../src/domain/music";
import { createMistake } from "../src/domain/mistakes";
import { DEFAULT_SETTINGS } from "../src/domain/music";

vi.mock("../src/components/MusicStaff", () => ({
  default: ({ question }: { question: PracticeQuestion }) => (
    <div data-testid="staff" data-question={JSON.stringify(question)} />
  ),
}));

vi.mock("../src/lib/audio", () => ({
  playEvents: vi.fn(async () => {}),
  stopPlayback: vi.fn(),
}));

const copy = translations.hr;
const button = (name: string) => screen.getByRole("button", { name });
const input = () =>
  screen.getByLabelText(
    translations[loadUiPreferences().language].yourAnswer,
  ) as HTMLInputElement;
const modeSelect = () =>
  screen.getAllByLabelText(copy.practiceMode)[0] as HTMLSelectElement;

const currentQuestion = (): PracticeQuestion =>
  JSON.parse(screen.getByTestId("staff").getAttribute("data-question")!);

function currentAnswer() {
  const { mode, profiles } = loadStoredData();
  const question = currentQuestion();

  return practiceAnswerLabel(
    question,
    profiles[questionSourceMode(mode, question)].settings,
    loadUiPreferences().octaveNotation,
  );
}

function submit(value: string, label: string = copy.check) {
  fireEvent.change(input(), { target: { value } });
  fireEvent.click(button(label));
}

function startExam() {
  fireEvent.change(screen.getByLabelText(copy.examLength), {
    target: { value: "10" },
  });

  fireEvent.click(button(copy.examStart));
}

function mount() {
  return render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

function mockViewport(initialWidth: number) {
  let width = initialWidth;
  const listeners = new Set<() => void>();

  vi.stubGlobal(
    "matchMedia",
    vi.fn((query: string) => {
      const limit =
        query === "(max-width: 760px)"
          ? 760
          : query === "(max-width: 1100px)"
            ? 1100
            : null;

      return {
        get matches() {
          return limit !== null
            ? width <= limit
            : query === "(hover: hover) and (pointer: fine)";
        },
        media: query,
        addEventListener: (_type: string, listener: () => void) => {
          if (limit !== null) listeners.add(listener);
        },
        removeEventListener: (_type: string, listener: () => void) => {
          listeners.delete(listener);
        },
      };
    }),
  );

  return (nextWidth: number) => {
    act(() => {
      width = nextWidth;
      for (const listener of [...listeners]) listener();
    });
  };
}

beforeEach(() => {
  localStorage.clear();

  saveUiPreferences({
    language: "hr",
    theme: "system",
    octaveNotation: "traditional",
  });

  vi.stubGlobal(
    "matchMedia",
    vi.fn((query: string) => ({
      matches: query === "(hover: hover) and (pointer: fine)",
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  );

  vi.spyOn(window, "confirm").mockReturnValue(true);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

describe("App workflows", () => {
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

    fireEvent.click(button(copy.resetAll));

    expect(loadStoredData().profiles.notes.total.correct).toBe(1);

    fireEvent.click(button(copy.resetAll));

    expect(loadStoredData().profiles.notes.total.correct).toBe(0);
  });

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

    fireEvent.change(screen.getByLabelText(copy.examLength), {
      target: { value: "10" },
    });

    fireEvent.click(button(copy.paperPrepare));

    expect(screen.getAllByTestId("staff")).toHaveLength(10);

    fireEvent.click(button(copy.paperClose));

    expect(currentQuestion()).toEqual(question);
    expect(input().value).toBe("C");
    expect(localStorage.getItem(STORAGE_KEY)).toBe(data);
  });

  it("reserves P for answers and plays with Alt+P or after submission", () => {
    mount();

    fireEvent.keyDown(input(), {
      key: "p",
    });

    expect(playEvents).not.toHaveBeenCalled();

    fireEvent.keyDown(input(), {
      key: "p",
      altKey: true,
    });

    expect(playEvents).toHaveBeenCalledTimes(1);

    submit(currentAnswer());

    fireEvent.keyDown(input(), {
      key: "p",
    });

    expect(playEvents).toHaveBeenCalledTimes(2);

    vi.mocked(stopPlayback).mockClear();

    fireEvent.click(button(copy.next));

    expect(stopPlayback).toHaveBeenCalled();
  });

  it("preserves octave during ear training when an octave answer is required", () => {
    const profiles = createDefaultProfiles();

    profiles.notes.settings.earTraining = true;
    profiles.notes.settings.answerMode = "letter-octave";

    saveStoredData({
      mode: "notes",
      profiles,
      legacyTotal: null,
    });

    mount();

    expect(screen.getByText(copy.earTrainingPrompt)).toBeTruthy();

    fireEvent.click(button(copy.play));

    expect(playEvents).toHaveBeenCalledWith(expect.any(Array), {
      preserveOctave: true,
    });

    submit(currentAnswer());

    expect(screen.queryByText(copy.earTrainingPrompt)).toBeNull();
  });

  it("reports audio failure and disables playback for key signatures", async () => {
    vi.mocked(playEvents).mockRejectedValueOnce(new Error("unsupported"));

    mount();

    fireEvent.click(button(copy.play));

    expect((await screen.findByRole("alert")).textContent).toBe(
      copy.audioError,
    );

    fireEvent.change(modeSelect(), {
      target: { value: "keys" },
    });

    expect(screen.queryByRole("alert")).toBeNull();

    expect(
      screen.queryByRole("button", {
        name: copy.play,
      }),
    ).toBeNull();

    vi.mocked(playEvents).mockClear();

    fireEvent.keyDown(input(), {
      key: "p",
      altKey: true,
    });

    expect(playEvents).not.toHaveBeenCalled();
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

  it("removes audio keyboard listeners when unmounted", () => {
    const { unmount } = mount();

    fireEvent.keyDown(input(), {
      key: "p",
      altKey: true,
      ctrlKey: true,
    });

    fireEvent.keyDown(input(), {
      key: "p",
      altKey: true,
      repeat: true,
    });

    expect(playEvents).not.toHaveBeenCalled();

    unmount();

    fireEvent.keyDown(window, {
      key: "p",
      altKey: true,
    });

    expect(playEvents).not.toHaveBeenCalled();
    expect(stopPlayback).toHaveBeenCalled();
  });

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
      name: `MusicNotes ${version}`,
    });

    const logo = heading.querySelector("img");

    expect(logo?.getAttribute("src")).toBe(brandIcon);
    expect(logo?.getAttribute("alt")).toBe("");
    expect(within(heading).queryByRole("img")).toBeNull();
  });

  it("renders settings before the exam panel", () => {
    mount();

    const settings = screen.getByRole("heading", { name: copy.settings });
    const exam = screen.getByRole("heading", { name: copy.examTitle });

    expect(
      settings.compareDocumentPosition(exam) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it("prints a separate answer key for the same worksheet", () => {
    const print = vi.spyOn(window, "print").mockImplementation(() => {});
    mount();

    const practiceQuestion = currentQuestion();
    const stored = localStorage.getItem(STORAGE_KEY);
    const settings = loadStoredData().profiles.notes.settings;
    const octaveNotation = loadUiPreferences().octaveNotation;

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

    expect(currentQuestion()).toEqual(practiceQuestion);
    expect(localStorage.getItem(STORAGE_KEY)).toBe(stored);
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

    expect(headings(".secondary-column")).toEqual([copy.stats, copy.settings]);

    expect(headings(".primary-tools")).toEqual([
      copy.progressTitle,
      copy.reviewTitle,
      copy.examTitle,
      copy.backupTitle,
      copy.reset,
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

    expect(currentQuestion()).toEqual(question);
    expect(localStorage.getItem(STORAGE_KEY)).toBe(saved);
  });
});

describe("Privacy policy", () => {
  const policy = privacyCopy.hr;

  const proto = HTMLDialogElement.prototype;

  const originalShowModal = Object.getOwnPropertyDescriptor(proto, "showModal");

  const originalClose = Object.getOwnPropertyDescriptor(proto, "close");

  beforeEach(() => {
    window.history.replaceState(null, "", "/");

    vi.spyOn(navigator, "language", "get").mockReturnValue("hr-HR");

    Object.defineProperty(proto, "showModal", {
      configurable: true,

      value(this: HTMLDialogElement) {
        this.setAttribute("open", "");
      },
    });

    Object.defineProperty(proto, "close", {
      configurable: true,

      value(this: HTMLDialogElement) {
        this.removeAttribute("open");
        this.dispatchEvent(new Event("close"));
      },
    });
  });

  afterEach(() => {
    if (originalShowModal) {
      Object.defineProperty(proto, "showModal", originalShowModal);
    } else {
      Reflect.deleteProperty(proto, "showModal");
    }

    if (originalClose) {
      Object.defineProperty(proto, "close", originalClose);
    } else {
      Reflect.deleteProperty(proto, "close");
    }

    window.history.replaceState(null, "", "/");
  });

  function openPrivacy() {
    act(() => {
      window.history.replaceState(null, "", "/#privacy");

      window.dispatchEvent(new HashChangeEvent("hashchange"));
    });

    return screen.getByRole("dialog", {
      name: policy.title,
    });
  }

  it("links to a shareable policy and opens it without resetting practice", async () => {
    mount();

    submit(currentAnswer());

    const question = currentQuestion();

    const link = screen.getByRole("link", {
      name: policy.title,
    });

    expect(link.getAttribute("href")).toBe("#privacy");

    expect(link.getAttribute("aria-haspopup")).toBe("dialog");

    fireEvent.click(link);

    const dialog = await screen.findByRole("dialog", {
      name: policy.title,
    });

    expect(dialog.hasAttribute("open")).toBe(true);

    expect(document.activeElement).toBe(
      within(dialog).getByRole("heading", {
        name: policy.title,
      }),
    );

    expect(currentQuestion()).toEqual(question);

    fireEvent.click(
      within(dialog).getAllByRole("button", {
        name: policy.close,
      })[1],
    );

    expect(dialog.hasAttribute("open")).toBe(false);

    expect(window.location.hash).toBe("");

    expect(loadStoredData().profiles.notes.total.correct).toBe(1);
  });

  it("opens a direct link on initial page load", () => {
    window.history.replaceState(null, "", "/#privacy");

    mount();

    expect(
      screen.getByRole("dialog", {
        name: policy.title,
      }),
    ).toBeTruthy();
  });

  it("renders the English policy with the selected language", () => {
    saveUiPreferences({
      language: "en",
      theme: "system",
      octaveNotation: "traditional",
    });

    mount();

    act(() => {
      window.history.replaceState(null, "", "/#privacy");

      window.dispatchEvent(new HashChangeEvent("hashchange"));
    });

    const dialog = screen.getByRole("dialog", {
      name: privacyCopy.en.title,
    });

    expect(dialog.getAttribute("lang")).toBe("en");

    expect(
      within(dialog).getByRole("heading", {
        name: "3. Hosting and technical data",
      }),
    ).toBeTruthy();
  });

  it("does not play notes while reading the privacy policy", () => {
    mount();

    openPrivacy();

    fireEvent.keyDown(window, {
      key: "p",
      altKey: true,
    });

    expect(playEvents).not.toHaveBeenCalled();
  });

  it("preserves data if clearing is cancelled", () => {
    mount();

    submit(currentAnswer());

    const dialog = openPrivacy();

    vi.mocked(window.confirm).mockReturnValueOnce(false);

    fireEvent.click(
      within(dialog).getByRole("button", {
        name: policy.clear,
      }),
    );

    expect(loadStoredData().profiles.notes.total.correct).toBe(1);

    expect(dialog.hasAttribute("open")).toBe(true);
  });

  it("clears only MusicNotes history and resets the running app", () => {
    localStorage.setItem(
      "musicnotes.v1",
      JSON.stringify({
        version: 1,
        settings: DEFAULT_SETTINGS,
        total: { correct: 3, incorrect: 0, bestStreak: 3 },
      }),
    );
    localStorage.setItem("unrelated", "keep");

    mount();

    submit(currentAnswer());
    fireEvent.click(button(copy.next));
    fireEvent.click(button(copy.dontKnow));

    expect(loadStoredData().mistakes).toHaveLength(1);

    fireEvent.change(screen.getByLabelText(copy.appearance), {
      target: { value: "dark" },
    });

    const dialog = openPrivacy();

    fireEvent.click(
      within(dialog).getByRole("button", {
        name: policy.clear,
      }),
    );

    expect(localStorage.getItem("musicnotes.v1")).toBeNull();

    expect(localStorage.getItem("unrelated")).toBe("keep");

    expect(loadStoredData().profiles.notes.total.correct).toBe(0);
    expect(loadStoredData().mistakes ?? []).toHaveLength(0);
    expect(loadStoredData().progressHistory).toBeUndefined();

    expect(loadUiPreferences().theme).toBe("system");

    expect(window.location.hash).toBe("");

    expect(
      screen.queryByRole("dialog", {
        name: policy.title,
      }),
    ).toBeNull();
  });

  it("reports a storage error without resetting the running app", () => {
    mount();

    submit(currentAnswer());

    const dialog = openPrivacy();

    vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => {
      throw new Error("blocked");
    });

    fireEvent.click(
      within(dialog).getByRole("button", {
        name: policy.clear,
      }),
    );

    expect(within(dialog).getByRole("alert").textContent).toBe(
      policy.clearError,
    );

    expect(loadStoredData().profiles.notes.total.correct).toBe(1);
  });

  it("clears shared legacy statistics independently and persists the change", () => {
    const legacyTotal = {
      correct: 3,
      incorrect: 0,
      bestStreak: 3,
    };

    localStorage.setItem(
      "musicnotes.v1",
      JSON.stringify({
        version: 1,
        settings: DEFAULT_SETTINGS,
        total: legacyTotal,
      }),
    );

    const app = mount();

    expect(screen.getByText(/^Ranija zajednička statistika:/)).toBeTruthy();

    submit(currentAnswer());
    fireEvent.click(button(copy.next));
    fireEvent.click(button(copy.dontKnow));

    const before = loadStoredData();
    const question = currentQuestion();
    const preferences = loadUiPreferences();

    vi.mocked(window.confirm).mockReturnValueOnce(false);

    fireEvent.click(button(copy.clearLegacyStats));

    expect(loadStoredData()).toEqual(before);

    fireEvent.click(button(copy.clearLegacyStats));

    expect(loadStoredData()).toEqual({
      ...before,
      legacyTotal: null,
    });

    expect(loadUiPreferences()).toEqual(preferences);
    expect(currentQuestion()).toEqual(question);

    expect(localStorage.getItem("musicnotes.v1")).toBeNull();

    expect(screen.queryByText(/^Ranija zajednička statistika:/)).toBeNull();

    expect(
      screen.queryByRole("button", {
        name: copy.clearLegacyStats,
      }),
    ).toBeNull();

    app.unmount();
    mount();

    expect(loadStoredData()).toEqual({
      ...before,
      legacyTotal: null,
    });

    expect(
      screen.queryByRole("button", {
        name: copy.clearLegacyStats,
      }),
    ).toBeNull();
  });
});

describe("Mistake review workflows", () => {
  beforeEach(() => {
    vi.spyOn(window, "scrollTo").mockImplementation(() => {});
  });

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

    expect((button(copy.reviewStart) as HTMLButtonElement).disabled).toBe(true);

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

    fireEvent.change(screen.getByLabelText(copy.backupImport), {
      target: { files: [file] },
    });

    await waitFor(() => expect(loadStoredData().mistakes).toEqual([mistake]));
    expect(loadStoredData().progressHistory).toEqual(progressHistory);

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

    fireEvent.change(screen.getByLabelText(copy.backupImport), {
      target: { files: [olderFile] },
    });

    await waitFor(() =>
      expect(loadStoredData().mistakes ?? []).toHaveLength(0),
    );

    expect(loadStoredData().progressHistory).toBeUndefined();

    expect((button(copy.reviewStart) as HTMLButtonElement).disabled).toBe(true);
  });
});

describe("Progress history workflows", () => {
  it("records only valid practice attempts, persists them and renders daily results", () => {
    const app = mount();

    expect(screen.getByText(copy.progressEmpty)).toBeTruthy();

    submit("?");

    expect(loadStoredData().progressHistory).toBeUndefined();

    submit(currentAnswer());
    fireEvent.click(button(copy.next));
    fireEvent.click(button(copy.dontKnow));

    const today = localDateKey();

    const history = {
      notes: [
        {
          date: today,
          correct: 1,
          incorrect: 1,
          streak: 0,
          bestStreak: 1,
        },
      ],
    };

    expect(loadStoredData().progressHistory).toEqual(history);

    app.unmount();
    mount();

    expect(loadStoredData().progressHistory).toEqual(history);

    const panel = screen.getByRole("region", {
      name: copy.progressTitle,
    });

    expect(within(panel).queryByText(copy.progressEmpty)).toBeNull();

    expect(
      within(panel.querySelector(".progress-summary")!).getByText("50%"),
    ).toBeTruthy();

    fireEvent.change(within(panel).getByLabelText(copy.progressPeriod), {
      target: { value: "30" },
    });

    fireEvent.click(within(panel).getByText(copy.progressDetails));

    expect(within(panel).getAllByRole("row")).toHaveLength(31);

    fireEvent.change(within(panel).getByLabelText(copy.progressPeriod), {
      target: { value: "90" },
    });

    expect(within(panel).getAllByRole("row")).toHaveLength(91);
  });

  it("filters history independently and resets only the active mode's history", () => {
    const today = localDateKey();

    let progressHistory = recordProgress({}, "notes", true, today);

    progressHistory = recordProgress(
      progressHistory,
      "intervals",
      false,
      shiftDate(today, -10),
    );

    saveStoredData({
      mode: "notes",
      profiles: createDefaultProfiles(),
      legacyTotal: null,
      progressHistory,
    });

    mount();

    fireEvent.change(screen.getByLabelText(copy.progressMode), {
      target: { value: "intervals" },
    });

    expect(modeSelect().value).toBe("notes");
    expect(screen.getByText(copy.progressEmpty)).toBeTruthy();

    fireEvent.change(screen.getByLabelText(copy.progressPeriod), {
      target: { value: "30" },
    });

    expect(screen.queryByText(copy.progressEmpty)).toBeNull();

    fireEvent.click(button(copy.resetSession));

    expect(loadStoredData().progressHistory).toEqual(progressHistory);

    fireEvent.click(button(copy.resetAll));

    expect(loadStoredData().progressHistory).toEqual({
      intervals: progressHistory.intervals,
    });
  });
});
