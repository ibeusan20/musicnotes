// @vitest-environment jsdom
import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { formatIntervalCode } from "../src/domain/intervals";
import { translations } from "../src/i18n/translations";
import { loadStoredData } from "../src/lib/storage";
import { loadUiPreferences } from "../src/lib/uiPreferences";
import {
  button, copy, currentAnswer, currentQuestion, input, modeSelect, mount,
  openView, setupAppTest, submit,
} from "./helpers/appTest";

setupAppTest();

describe("Separated global and exercise preferences", () => {
  it("has one mode selector and no global notation controls in practice", () => {
    mount();
    expect(screen.getAllByLabelText(copy.practiceMode)).toHaveLength(1);
    expect(screen.queryByLabelText(copy.octaveNotation)).toBeNull();
    expect(screen.queryByLabelText(copy.intervalNotation)).toBeNull();
    openView("Settings");
    expect(screen.getAllByLabelText(copy.noteNaming)).toHaveLength(1);
    expect(screen.getAllByLabelText(copy.octaveNotation)).toHaveLength(1);
    expect(screen.getAllByLabelText(copy.intervalNotation)).toHaveLength(1);
    expect(screen.queryByLabelText(copy.clef)).toBeNull();
  });

  it("changes interval notation without changing question or scores, independently of language", () => {
    const app = mount();
    fireEvent.change(modeSelect(), { target: { value: "intervals" } });
    submit(currentAnswer());
    fireEvent.click(button(copy.nextQuestion));
    const question = currentQuestion();
    const before = loadStoredData();
    const expected = formatIntervalCode(currentAnswer(), "international");
    fireEvent.change(input(), { target: { value: "č5" } });
    openView("Settings");
    fireEvent.change(screen.getByLabelText(copy.intervalNotation), { target: { value: "international" } });
    openView("Practice");
    expect(input().value).toBe("");
    expect(input().placeholder).toBe(copy.placeholderIntervalAlternate);
    expect(currentQuestion()).toEqual(question);
    expect(loadStoredData()).toEqual(before);

    fireEvent.change(input(), { target: { value: expected } });
    fireEvent.change(screen.getByLabelText(copy.language), { target: { value: "en" } });
    expect(input().value).toBe(expected);
    expect(input().placeholder).toBe(translations.en.placeholderInterval);
    submit(expected, translations.en.check);
    expect(loadStoredData().profiles.intervals.total.correct).toBe(2);

    app.unmount();
    mount();
    expect(loadUiPreferences().intervalNotation).toBe("international");
  });

  it("edits enabled sources while retaining mixed mode, profile totals and history", () => {
    const app = mount();
    fireEvent.change(modeSelect(), { target: { value: "mixed" } });
    // Record a result in mixed practice without depending on the random question.
    fireEvent.click(button(copy.dontKnow));
    const before = loadStoredData();
    fireEvent.click(screen.getByText(copy.mixedConfigure, { exact: true }));
    fireEvent.change(screen.getByLabelText(copy.mixedConfigureMode), { target: { value: "intervals" } });
    fireEvent.change(screen.getByLabelText(copy.intervalLevel), { target: { value: "all" } });

    const after = loadStoredData();
    expect(after.mode).toBe("mixed");
    expect(after.profiles.intervals.settings.intervalLevel).toBe("all");
    expect(after.profiles.mixed).toEqual(before.profiles.mixed);
    expect(after.profiles.notes).toEqual(before.profiles.notes);
    expect(after.profiles.intervals.total).toEqual(before.profiles.intervals.total);
    expect(after.progressHistory).toEqual(before.progressHistory);
    expect(after.mistakes).toEqual(before.mistakes);
    expect(input().value).toBe("");
    expect(screen.queryByRole("button", { name: copy.nextQuestion })).toBeNull();

    fireEvent.change(modeSelect(), { target: { value: "intervals" } });
    expect((screen.getByLabelText(copy.intervalLevel) as HTMLSelectElement).value).toBe("all");
    app.unmount();
    mount();
    expect((screen.getByLabelText(copy.intervalLevel) as HTMLSelectElement).value).toBe("all");
  });
});
