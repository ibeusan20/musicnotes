import { afterEach, describe, expect, it, vi } from "vitest";
import { createDefaultProfiles } from "../src/domain/practice";
import { localDateKey, recordProgress } from "../src/domain/progress";

import {
  parseBackupJson,
  persistImportedBackup,
  serializeBackup,
} from "../src/lib/backup";

import type { StoredData } from "../src/lib/storage";

import type { UiPreferences } from "../src/lib/uiPreferences";

function sampleData(): StoredData {
  const profiles = createDefaultProfiles();

  profiles.notes.total.correct = 24;
  profiles.chords.total.correct = 11;
  profiles.mixed.total.incorrect = 4;
  profiles.mixed.settings.mixedModes = ["notes", "chords"];

  return {
    mode: "mixed",
    profiles,
    legacyTotal: {
      correct: 30,
      incorrect: 5,
      bestStreak: 8,
    },
  };
}

const ui: UiPreferences = {
  language: "hr",
  theme: "dark",
  octaveNotation: "traditional",
  noteNaming: "croatian",
};

function sampleJson(): string {
  return serializeBackup(
    sampleData(),
    ui,
    new Date("2026-12-03T12:00:00.000Z"),
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("MusicNotes backup", () => {
  it("exports and imports all profiles and preferences", () => {
    const original = sampleData();
    const parsed = parseBackupJson(serializeBackup(original, ui));

    expect(parsed.stored).toEqual(original);
    expect(parsed.ui).toEqual(ui);
    expect(parsed.stored.legacyTotal?.correct).toBe(30);
  });

  it("round-trips an explicit interval notation without changing backup version", () => {
    const preferences = { ...ui, intervalNotation: "international" } as const;
    const json = serializeBackup(sampleData(), preferences);
    expect(JSON.parse(json).backupVersion).toBe(1);
    expect(parseBackupJson(json).ui).toEqual(preferences);
    const invalid = JSON.parse(json);
    invalid.ui.intervalNotation = "unsupported";
    expect(() => parseBackupJson(JSON.stringify(invalid))).toThrow();
    expect(parseBackupJson(sampleJson()).ui).toEqual(ui);
  });

  it("rejects malformed JSON", () => {
    expect(() => parseBackupJson("{broken")).toThrow();
  });

  it("rejects unsupported backup versions", () => {
    const value = JSON.parse(sampleJson());
    value.backupVersion = 999;

    expect(() => parseBackupJson(JSON.stringify(value))).toThrow();
  });

  it("rejects a missing practice profile", () => {
    const value = JSON.parse(sampleJson());
    delete value.storage.profiles.chords;

    expect(() => parseBackupJson(JSON.stringify(value))).toThrow();
  });

  it("rejects invalid statistics", () => {
    const value = JSON.parse(sampleJson());
    value.storage.profiles.notes.total.correct = -1;

    expect(() => parseBackupJson(JSON.stringify(value))).toThrow();
  });

  it("rejects invalid settings instead of silently resetting them", () => {
    const value = JSON.parse(sampleJson());
    value.storage.profiles.mixed.settings.mixedModes = ["unknown"];

    expect(() => parseBackupJson(JSON.stringify(value))).toThrow();
  });

  it("rejects invalid UI preferences", () => {
    const value = JSON.parse(sampleJson());
    value.ui.theme = "unsupported";

    expect(() => parseBackupJson(JSON.stringify(value))).toThrow();
  });

  it("persists imported data under the existing storage keys", () => {
    const entries = new Map<string, string>();

    vi.stubGlobal("localStorage", {
      getItem: (key: string) => entries.get(key) ?? null,
      setItem: (key: string, value: string) => {
        entries.set(key, value);
      },
      removeItem: (key: string) => {
        entries.delete(key);
      },
    });

    const parsed = parseBackupJson(sampleJson());

    persistImportedBackup(parsed);

    expect(JSON.parse(entries.get("musicnotes.v2")!).version).toBe(2);
    expect(JSON.parse(entries.get("musicnotes.ui.v1")!)).toEqual(ui);
  });

  it.each([false, true])(
    "rolls back both storage records after a failed import (existing data: %s)",
    (existing) => {
      const original = new Map<string, string>(
        existing
          ? [
              ["musicnotes.v2", "previous practice data"],
              ["musicnotes.ui.v1", "previous UI preferences"],
            ]
          : [],
      );
      const entries = new Map(original);
      let failUiWrite = true;

      vi.stubGlobal("localStorage", {
        getItem: (key: string) => entries.get(key) ?? null,
        setItem: (key: string, value: string) => {
          if (key === "musicnotes.ui.v1" && failUiWrite) {
            failUiWrite = false;
            throw new Error("Quota exceeded");
          }
          entries.set(key, value);
        },
        removeItem: (key: string) => entries.delete(key),
      });

      expect(() =>
        persistImportedBackup(parseBackupJson(sampleJson())),
      ).toThrow("Could not save imported backup.");
      expect(entries).toEqual(original);
    },
  );

  it.each(["international", "solfege"] as const)(
    "round-trips %s naming and rejects invalid naming values",
    (noteNaming) => {
      const original = { ...ui, noteNaming } as const;
      const serialized = serializeBackup(sampleData(), original);
      expect(parseBackupJson(serialized).ui).toEqual(original);

      const legacy = JSON.parse(serialized);
      delete legacy.ui.noteNaming;
      expect(parseBackupJson(JSON.stringify(legacy)).ui.noteNaming).toBe(
        "croatian",
      );

      legacy.ui.noteNaming = "unsupported";
      expect(() => parseBackupJson(JSON.stringify(legacy))).toThrow();
    },
  );

  it("imports older backups without octave notation", () => {
    const oldBackup = JSON.parse(sampleJson());

    delete oldBackup.ui.octaveNotation;
    delete oldBackup.ui.noteNaming;

    const restored = parseBackupJson(JSON.stringify(oldBackup));

    expect(restored.ui).toEqual({
      language: "hr",
      theme: "dark",
      octaveNotation: "traditional",
      noteNaming: "croatian",
    });

    expect(restored.stored.profiles.notes.total.correct).toBe(24);
  });

  it("rejects invalid octave notation in backups", () => {
    const backup = JSON.parse(sampleJson());

    backup.ui.octaveNotation = "unsupported";

    expect(() => parseBackupJson(JSON.stringify(backup))).toThrow(
      "Invalid octave notation preference.",
    );
  });

  it("round-trips history and accepts backups made before history existed", () => {
    const data = sampleData();

    const progressHistory = recordProgress({}, "mixed", false, localDateKey());

    const updated = {
      ...data,
      progressHistory,
    };

    expect(parseBackupJson(serializeBackup(updated, ui)).stored).toEqual(
      updated,
    );

    expect(parseBackupJson(serializeBackup(data, ui)).stored).toEqual(data);
  });

  it("rejects invalid or duplicate history in imported backups", () => {
    const day = {
      date: localDateKey(),
      correct: 1,
      incorrect: 0,
      streak: 1,
      bestStreak: 1,
    };

    for (const progressHistory of [
      { notes: [{ ...day, date: "2026-02-30" }] },
      { notes: [day, day] },
      { mixed: [{ ...day, incorrect: -1 }] },
      { unknown: [day] },
    ]) {
      const raw = JSON.parse(sampleJson());

      raw.storage.progressHistory = progressHistory;

      expect(() => parseBackupJson(JSON.stringify(raw))).toThrow(
        "Invalid stored data.",
      );
    }
  });
});
