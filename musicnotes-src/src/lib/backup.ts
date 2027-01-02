import {
  DEFAULT_SETTINGS,
  PRACTICE_MODES,
  type Settings,
} from "../domain/music";

import { decodeStoredDataV2, STORAGE_KEY, type StoredData } from "./storage";
import { DEFAULT_NOTE_NAMING, isNoteNaming } from "../domain/noteNaming";
import { isIntervalNotation, UI_STORAGE_KEY, type UiPreferences } from "./uiPreferences";
import { decodeMistakes } from "./mistakeStorage";
import { decodeProgressHistory } from "./progressStorage";

const BACKUP_FORMAT = "musicnotes-backup";
const BACKUP_VERSION = 1;

export const MAX_BACKUP_SIZE = 1024 * 1024; // 1 MiB

export interface ParsedBackup {
  stored: StoredData;
  ui: UiPreferences;
}

type JsonRecord = Record<string, unknown>;

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

function isValidTotal(value: unknown): boolean {
  return (
    isRecord(value) &&
    isNonNegativeInteger(value.correct) &&
    isNonNegativeInteger(value.incorrect) &&
    isNonNegativeInteger(value.bestStreak) &&
    value.bestStreak <= value.correct
  );
}

/**
 * Compare every known setting with its normalized value.
 * Reject corrupted or unsupported values instead of
 * silently resetting them during import.
 */
function isValidSettings(raw: unknown, normalized: Settings): boolean {
  if (!isRecord(raw)) return false;

  const keys = Object.keys(DEFAULT_SETTINGS) as (keyof Settings)[];

  return keys.every((key) => {
    const value = raw[key];

    // Older backups did not contain these additive settings.
    if (
      (key === "maxSharps" || key === "maxFlats") &&
      !Object.hasOwn(raw, key)
    ) {
      return true;
    }

    if (key === "mixedModes") {
      return (
        Array.isArray(value) &&
        value.length > 0 &&
        value.length === normalized.mixedModes.length &&
        value.every((mode, index) => mode === normalized.mixedModes[index])
      );
    }

    return value === normalized[key];
  });
}

/**
 * Serialize current application data and UI preferences.
 * The backup schema is independent of the app release version.
 */
export function serializeBackup(
  stored: StoredData,
  ui: UiPreferences,
  createdAt = new Date(),
): string {
  return JSON.stringify(
    {
      format: BACKUP_FORMAT,
      backupVersion: BACKUP_VERSION,
      createdAt: createdAt.toISOString(),
      storage: {
        version: 2,
        ...stored,
      },
      ui,
    },
    null,
    2,
  );
}

/**
 * Parse a user-provided backup without modifying the app.
 * Throws when the file is invalid or unsupported.
 */
export function parseBackupJson(text: string): ParsedBackup {
  const raw: unknown = JSON.parse(text);

  if (
    !isRecord(raw) ||
    raw.format !== BACKUP_FORMAT ||
    raw.backupVersion !== BACKUP_VERSION ||
    typeof raw.createdAt !== "string" ||
    !Number.isFinite(Date.parse(raw.createdAt))
  ) {
    throw new Error("Unsupported backup format.");
  }

  const storage = raw.storage;
  const ui = raw.ui;

  if (!isRecord(storage) || !isRecord(storage.profiles) || !isRecord(ui)) {
    throw new Error("Invalid backup structure.");
  }

  const decoded = decodeStoredDataV2(storage);

  if (
    !decoded ||
    decodeMistakes(storage.mistakes, true) === null ||
    decodeProgressHistory(storage.progressHistory, true) === null ||
    storage.mode !== decoded.mode ||
    (storage.legacyTotal !== null && !isValidTotal(storage.legacyTotal))
  ) {
    throw new Error("Invalid stored data.");
  }

  // Backups predating movable-do do not have the new practice profile.
  // Do not silently restore a missing profile when the backup refers to it.
  const legacyWithoutSolmization =
    !Object.hasOwn(storage.profiles, "solmization") &&
    decoded.mode !== "solmization" &&
    !PRACTICE_MODES.some(
      (mode) => mode !== "solmization" &&
        decoded.profiles[mode].settings.mixedModes.includes("solmization"),
    ) &&
    !decoded.progressHistory?.solmization &&
    !decoded.mistakes?.some(
      (mistake) => mistake.question.kind === "solmization",
    );

  for (const mode of PRACTICE_MODES) {
    if (mode === "solmization" && legacyWithoutSolmization) continue;

    const rawProfile = storage.profiles[mode];

    if (
      !isRecord(rawProfile) ||
      !isValidTotal(rawProfile.total) ||
      !isValidSettings(rawProfile.settings, decoded.profiles[mode].settings)
    ) {
      throw new Error(`Invalid profile: ${mode}`);
    }
  }

  if (
    (ui.language !== "hr" && ui.language !== "en") ||
    (ui.theme !== "system" && ui.theme !== "light" && ui.theme !== "dark")
  ) {
    throw new Error("Invalid UI preferences.");
  }

  const octaveNotation =
    ui.octaveNotation === undefined ? "traditional" : ui.octaveNotation;

  if (octaveNotation !== "scientific" && octaveNotation !== "traditional") {
    throw new Error("Invalid octave notation preference.");
  }

  const noteNaming =
    ui.noteNaming === undefined ? DEFAULT_NOTE_NAMING : ui.noteNaming;

  if (!isNoteNaming(noteNaming)) {
    throw new Error("Invalid note naming preference.");
  }

  if (ui.intervalNotation !== undefined && !isIntervalNotation(ui.intervalNotation)) {
    throw new Error("Invalid interval notation preference.");
  }

  return {
    stored: decoded,
    ui: {
      language: ui.language,
      theme: ui.theme,
      octaveNotation,
      noteNaming,
      ...(isIntervalNotation(ui.intervalNotation)
        ? { intervalNotation: ui.intervalNotation }
        : {}),
    },
  };
}

/**
 * Persist both storage records before updating React state.
 * If a write fails, attempt to restore the previous records.
 */
export function persistImportedBackup(backup: ParsedBackup): void {
  const oldStored = localStorage.getItem(STORAGE_KEY);
  const oldUi = localStorage.getItem(UI_STORAGE_KEY);

  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 2,
        ...backup.stored,
      }),
    );

    localStorage.setItem(UI_STORAGE_KEY, JSON.stringify(backup.ui));
  } catch {
    // Browser storage is not transactional; rollback is best-effort.
    try {
      if (oldStored === null) {
        localStorage.removeItem(STORAGE_KEY);
      } else {
        localStorage.setItem(STORAGE_KEY, oldStored);
      }

      if (oldUi === null) {
        localStorage.removeItem(UI_STORAGE_KEY);
      } else {
        localStorage.setItem(UI_STORAGE_KEY, oldUi);
      }
    } catch {
      // Storage may remain unavailable.
    }

    throw new Error("Could not save imported backup.");
  }
}
