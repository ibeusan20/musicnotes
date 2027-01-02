import { StrictMode } from "react";
import {
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, beforeEach, vi } from "vitest";
import App from "../../src/App";
import {
  practiceAnswerLabel,
  type PracticeQuestion,
} from "../../src/domain/exercises";
import { questionSourceMode } from "../../src/domain/mixed";
import { translations } from "../../src/i18n/translations";
import { loadStoredData } from "../../src/lib/storage";
import {
  loadUiPreferences,
  saveUiPreferences,
} from "../../src/lib/uiPreferences";

vi.mock("../../src/components/MusicStaff", () => ({
  default: ({ question }: { question: PracticeQuestion }) => (
    <div data-testid="staff" data-question={JSON.stringify(question)} />
  ),
}));

const audioMocks = vi.hoisted(() => ({
  playEvents: vi.fn(async () => {}),
  stopPlayback: vi.fn(),
}));

vi.mock("../../src/lib/audio", () => audioMocks);

export const { playEvents, stopPlayback } = audioMocks;

export const copy = translations.hr;
export const button = (name: string) => screen.getByRole("button", { name });
export const input = () =>
  screen.getByLabelText(
    translations[loadUiPreferences().language].yourAnswer,
  ) as HTMLInputElement;
export const modeSelect = () =>
  screen.getAllByLabelText(copy.practiceMode)[0] as HTMLSelectElement;

export const currentQuestion = (): PracticeQuestion =>
  JSON.parse(screen.getByTestId("staff").getAttribute("data-question")!);

export function currentAnswer() {
  const { mode, profiles } = loadStoredData();
  const question = currentQuestion();
  const ui = loadUiPreferences();

  return practiceAnswerLabel(
    question,
    profiles[questionSourceMode(mode, question)].settings,
    ui.octaveNotation,
    ui.noteNaming,
  );
}

export function submit(value: string, label: string = copy.check) {
  fireEvent.change(input(), { target: { value } });
  fireEvent.click(button(label));
}

export function openView(view: "Practice" | "Exams" | "Progress" | "Settings") {
  const language = loadUiPreferences().language;
  fireEvent.click(button(translations[language][`nav${view}`]));
}

export function startExam() {
  openView("Exams");
  fireEvent.change(screen.getByLabelText(copy.examLength), {
    target: { value: "10" },
  });

  fireEvent.click(button(copy.examStart));
}

export function mount() {
  return render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

export function setupAppTest() {
  beforeEach(() => {
    localStorage.clear();

    saveUiPreferences({
      language: "hr",
      theme: "system",
      octaveNotation: "traditional",
      noteNaming: "croatian",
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
    vi.spyOn(window, "scrollTo").mockImplementation(() => {});
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.clearAllMocks();
    vi.unstubAllGlobals();
  });
}
