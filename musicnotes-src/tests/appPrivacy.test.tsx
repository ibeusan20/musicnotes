// @vitest-environment jsdom
import { act, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { loadStoredData } from "../src/lib/storage";
import { loadUiPreferences, saveUiPreferences } from "../src/lib/uiPreferences";
import { privacyCopy } from "../src/i18n/privacy";
import { DEFAULT_SETTINGS } from "../src/domain/music";
import {
  copy,
  button,
  currentQuestion,
  currentAnswer,
  submit,
  mount,
  openView,
  setupAppTest,
  playEvents,
} from "./helpers/appTest";

import { mockDialog } from "./helpers/dialog";

setupAppTest();

describe("Privacy policy", () => {
  const policy = privacyCopy.hr;

  let restoreDialog: () => void;

  beforeEach(() => {
    window.history.replaceState(null, "", "/");
    vi.spyOn(navigator, "language", "get").mockReturnValue("hr-HR");
    restoreDialog = mockDialog();
  });

  afterEach(() => {
    restoreDialog();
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
      noteNaming: "croatian",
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

    openView("Progress");
    expect(screen.getByText(/^Ranija zajednička statistika:/)).toBeTruthy();
    openView("Practice");

    submit(currentAnswer());
    fireEvent.click(button(copy.next));
    fireEvent.click(button(copy.dontKnow));

    const before = loadStoredData();
    const question = currentQuestion();
    const preferences = loadUiPreferences();

    vi.mocked(window.confirm).mockReturnValueOnce(false);

    openView("Settings");
    fireEvent.click(button(copy.clearLegacyStats));

    expect(loadStoredData()).toEqual(before);

    fireEvent.click(button(copy.clearLegacyStats));

    expect(loadStoredData()).toEqual({
      ...before,
      legacyTotal: null,
    });

    expect(loadUiPreferences()).toEqual(preferences);
    openView("Practice");
    expect(currentQuestion()).toEqual(question);

    expect(localStorage.getItem("musicnotes.v1")).toBeNull();
    openView("Progress");
    expect(screen.queryByText(/^Ranija zajednička statistika:/)).toBeNull();
    openView("Settings");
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
