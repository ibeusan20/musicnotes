// @vitest-environment jsdom
import { fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  localDateKey,
  recordProgress,
  shiftDate,
} from "../src/domain/progress";
import { createDefaultProfiles } from "../src/domain/practice";
import { loadStoredData, saveStoredData } from "../src/lib/storage";
import {
  copy,
  button,
  modeSelect,
  currentAnswer,
  submit,
  mount,
  openView,
  setupAppTest,
} from "./helpers/appTest";

setupAppTest();

describe("Progress history workflows", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 29, 12));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("records only valid practice attempts, persists them and renders daily results", () => {
    const app = mount();

    openView("Progress");
    expect(screen.getByText(copy.progressEmpty)).toBeTruthy();
    openView("Practice");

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

    openView("Progress");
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

    openView("Progress");
    fireEvent.change(screen.getByLabelText(copy.progressMode), {
      target: { value: "intervals" },
    });

    expect(modeSelect().value).toBe("notes");
    expect(screen.getByText(copy.progressEmpty)).toBeTruthy();

    fireEvent.change(screen.getByLabelText(copy.progressPeriod), {
      target: { value: "30" },
    });

    expect(screen.queryByText(copy.progressEmpty)).toBeNull();

    openView("Practice");
    fireEvent.click(button(copy.resetSession));

    expect(loadStoredData().progressHistory).toEqual(progressHistory);

    openView("Settings");
    fireEvent.click(button(copy.resetAll));

    expect(loadStoredData().progressHistory).toEqual({
      intervals: progressHistory.intervals,
    });
  });
});
