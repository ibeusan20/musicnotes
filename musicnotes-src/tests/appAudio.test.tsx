// @vitest-environment jsdom
import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { createDefaultProfiles } from "../src/domain/practice";
import { saveStoredData } from "../src/lib/storage";
import {
  copy,
  button,
  input,
  modeSelect,
  currentAnswer,
  submit,
  mount,
  openView,
  setupAppTest,
  playEvents,
  stopPlayback,
} from "./helpers/appTest";

setupAppTest();

describe("Audio workflows", () => {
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

  it("stops playback and disables shortcuts outside question views", () => {
    mount();
    fireEvent.click(button(copy.play));
    vi.mocked(stopPlayback).mockClear();

    for (const view of ["Exams", "Progress", "Settings"] as const) {
      openView(view);
      fireEvent.keyDown(window, { key: "p", altKey: true });
      expect(playEvents).toHaveBeenCalledTimes(1);
    }

    expect(stopPlayback).toHaveBeenCalled();
    openView("Practice");
    fireEvent.keyDown(window, { key: "p", altKey: true });
    expect(playEvents).toHaveBeenCalledTimes(2);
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
});
