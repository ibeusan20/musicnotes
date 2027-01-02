import {
  DEFAULT_NOTE_NAMING,
  isNoteNaming,
  type NoteNaming,
} from "../domain/noteNaming";
import type { Language } from "../i18n/translations";
import type { OctaveNotation } from "../domain/octaveNotation";

import type { IntervalNotation } from "../domain/intervals";

export type ThemeSetting = "system" | "light" | "dark";
export type ResolvedTheme = "light" | "dark";

export interface UiPreferences {
  language: Language;
  theme: ThemeSetting;
  octaveNotation: OctaveNotation;
  noteNaming: NoteNaming;
  intervalNotation?: IntervalNotation;
}

export const UI_STORAGE_KEY = "musicnotes.ui.v1";

export function defaultUiPreferences(): UiPreferences {
  return {
    language: "hr",
    theme: "system",
    octaveNotation: "traditional",
    noteNaming: DEFAULT_NOTE_NAMING,
  };
}

export function isIntervalNotation(value: unknown): value is IntervalNotation {
  return value === "croatian" || value === "international";
}

export function resolveIntervalNotation(
  preferences: Pick<UiPreferences, "language" | "intervalNotation">,
): IntervalNotation {
  return preferences.intervalNotation ??
    (preferences.language === "en" ? "international" : "croatian");
}

export function loadUiPreferences(): UiPreferences {
  const fallback = defaultUiPreferences();

  try {
    const raw = localStorage.getItem(UI_STORAGE_KEY);
    if (!raw) return fallback;

    const value: unknown = JSON.parse(raw);

    if (typeof value !== "object" || value === null || Array.isArray(value)) {
      return fallback;
    }

    const saved = value as Record<string, unknown>;

    return {
      language:
        saved.language === "hr" || saved.language === "en"
          ? saved.language
          : fallback.language,

      theme:
        saved.theme === "system" ||
        saved.theme === "light" ||
        saved.theme === "dark"
          ? saved.theme
          : fallback.theme,

      octaveNotation:
        saved.octaveNotation === "scientific" ||
        saved.octaveNotation === "traditional"
          ? saved.octaveNotation
          : fallback.octaveNotation,

      noteNaming: isNoteNaming(saved.noteNaming)
        ? saved.noteNaming
        : fallback.noteNaming,
      ...(isIntervalNotation(saved.intervalNotation)
        ? { intervalNotation: saved.intervalNotation }
        : {}),
    };
  } catch {
    return fallback;
  }
}

export function saveUiPreferences(preferences: UiPreferences): void {
  try {
    localStorage.setItem(UI_STORAGE_KEY, JSON.stringify(preferences));
  } catch {
    // Preferences still work for the current session.
  }
}

export function resolveTheme(
  theme: ThemeSetting,
  prefersDark: boolean,
): ResolvedTheme {
  return theme === "system" ? (prefersDark ? "dark" : "light") : theme;
}
