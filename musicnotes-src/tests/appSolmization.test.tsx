// @vitest-environment jsdom
import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { createDefaultProfiles } from "../src/domain/practice";
import { saveStoredData, loadStoredData } from "../src/lib/storage";
import { loadUiPreferences } from "../src/lib/uiPreferences";
import { translations } from "../src/i18n/translations";
import { openView, button, copy, currentAnswer, mount, setupAppTest, startExam, submit, playEvents } from "./helpers/appTest";

setupAppTest();

function prepare() {
  const profiles = createDefaultProfiles();
  profiles.solmization.settings.keyLevel = "major";
  profiles.solmization.settings.maxSharps = 0;
  profiles.solmization.settings.maxFlats = 0;
  saveStoredData({ mode: "solmization", profiles, legacyTotal: null });
}

describe("Movable-do app workflows", () => {
  it("shows a key, grades a syllable and replays tonic then target", () => {
    prepare();
    mount();
    expect(screen.getByText("Tonalitet: C-dur")).toBeTruthy();
    expect(screen.getByRole("heading", { name: copy.solmizationQuestion })).toBeTruthy();
    expect(screen.queryByLabelText(copy.noteNaming)).toBeNull();
    fireEvent.click(button(copy.play));
    expect(playEvents).toHaveBeenLastCalledWith(expect.arrayContaining([expect.objectContaining({ start: 0 }), expect.objectContaining({ start: 0.9 })]), expect.anything());
    fireEvent.change(screen.getByLabelText(copy.language), { target: { value: "en" } });
    expect(screen.getByText("Key: C major")).toBeTruthy();
    submit(currentAnswer(), translations.en.check);
    expect(loadStoredData().profiles.solmization.total.correct).toBe(1);
    expect(loadUiPreferences().noteNaming).toBe("croatian");
  });

  it("preserves the key context in online and printable exams", () => {
    prepare();
    mount();
    startExam();
    for (let i = 0; i < 10; i++) submit(currentAnswer(), copy.examSubmit);
    fireEvent.click(screen.getAllByRole("button", { name: /RELATIVNA SOLMIZACIJA/ })[0]);
    expect(screen.getByText("Tonalitet: C-dur")).toBeTruthy();
    fireEvent.click(button(copy.examExit));
    openView("Exams");
    fireEvent.click(button(copy.paperPrepare));
    expect(screen.getAllByText("Tonalitet: C-dur")).not.toHaveLength(0);
    fireEvent.click(button(copy.paperShowAnswerKey));
    expect(screen.getByRole("list")).toBeTruthy();
  });
});
