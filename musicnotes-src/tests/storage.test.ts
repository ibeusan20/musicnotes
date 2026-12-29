import { EXERCISE_MODES } from "../src/domain/music";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_SETTINGS } from "../src/domain/music";
import { loadStoredData, saveStoredData } from "../src/lib/storage";
import { createDefaultProfiles } from "../src/domain/practice";
import {
  localDateKey,
  recordProgress,
  shiftDate,
} from "../src/domain/progress";

function createStorage(): Storage {
  const data = new Map<string, string>();

  return {
    get length() {
      return data.size;
    },

    clear() {
      data.clear();
    },

    getItem(key) {
      return data.get(key) ?? null;
    },

    key(index) {
      return [...data.keys()][index] ?? null;
    },

    removeItem(key) {
      data.delete(key);
    },

    setItem(key, value) {
      data.set(key, value);
    },
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Lokalno spremanje", () => {
  it("loads default profiles", () => {
    vi.stubGlobal("localStorage", createStorage());

    const loaded = loadStoredData();

    expect(loaded.mode).toBe("notes");
    expect(loaded.profiles.notes.settings).toEqual(DEFAULT_SETTINGS);
    expect(loaded.profiles.intervals.total.correct).toBe(0);
  });

  it("persists independent profiles", () => {
    vi.stubGlobal("localStorage", createStorage());

    const profiles = createDefaultProfiles();

    profiles.notes.settings.clef = "bass";
    profiles.intervals.settings.clef = "tenor";
    profiles.notes.total.correct = 12;
    profiles.intervals.total.correct = 3;

    const data = {
      mode: "intervals" as const,
      profiles,
      legacyTotal: null,
    };

    saveStoredData(data);

    expect(loadStoredData()).toEqual(data);
  });

  it("archives v1 statistics without misattribution", () => {
    const storage = createStorage();
    vi.stubGlobal("localStorage", storage);

    storage.setItem(
      "musicnotes.v1",
      JSON.stringify({
        version: 1,
        settings: {
          ...DEFAULT_SETTINGS,
          practiceMode: "intervals",
          clef: "bass",
        },
        total: {
          correct: 42,
          incorrect: 8,
          bestStreak: 12,
        },
      }),
    );

    const migrated = loadStoredData();

    expect(migrated.mode).toBe("intervals");
    expect(migrated.profiles.notes.settings.clef).toBe("bass");
    expect(migrated.profiles.intervals.settings.clef).toBe("bass");

    expect(migrated.profiles.notes.total.correct).toBe(0);
    expect(migrated.profiles.intervals.total.correct).toBe(0);

    expect(migrated.legacyTotal).toEqual({
      correct: 42,
      incorrect: 8,
      bestStreak: 12,
    });

    saveStoredData(migrated);

    expect(loadStoredData()).toEqual(migrated);
    expect(storage.getItem("musicnotes.v1")).not.toBeNull();
    expect(migrated.progressHistory).toBeUndefined();
  });

  it("handles invalid JSON", () => {
    const storage = createStorage();
    vi.stubGlobal("localStorage", storage);

    storage.setItem("musicnotes.v2", "{broken");

    expect(loadStoredData().mode).toBe("notes");
  });

  it("continues when storage is blocked", () => {
    vi.stubGlobal("localStorage", {
      getItem() {
        throw new Error("Storage blocked");
      },
      setItem() {
        throw new Error("Storage blocked");
      },
    });

    expect(loadStoredData().mode).toBe("notes");

    expect(() =>
      saveStoredData({
        mode: "notes",
        profiles: createDefaultProfiles(),
        legacyTotal: null,
      }),
    ).not.toThrow();
  });

  it("adds a chord profile without losing existing v2 statistics", () => {
    const storage = createStorage();
    vi.stubGlobal("localStorage", storage);

    const profiles = createDefaultProfiles();

    profiles.notes.total.correct = 25;
    profiles.intervals.total.correct = 12;

    // Simulate saved data from before the chord mode existed.
    storage.setItem(
      "musicnotes.v2",
      JSON.stringify({
        version: 2,
        mode: "notes",
        profiles: {
          notes: profiles.notes,
          intervals: profiles.intervals,
          scales: profiles.scales,
          modes: profiles.modes,
        },
        legacyTotal: null,
      }),
    );

    const loaded = loadStoredData();

    expect(loaded.profiles.notes.total.correct).toBe(25);
    expect(loaded.profiles.intervals.total.correct).toBe(12);
    expect(loaded.profiles.chords.total.correct).toBe(0);
    expect(loaded.profiles.chords.settings.chordLevel).toBe("basic");
  });

  it("persists the seventh chord practice level", () => {
    vi.stubGlobal("localStorage", createStorage());

    const profiles = createDefaultProfiles();
    profiles.chords.settings.chordLevel = "sevenths";

    saveStoredData({
      mode: "chords",
      profiles,
      legacyTotal: null,
    });

    const loaded = loadStoredData();

    expect(loaded.mode).toBe("chords");
    expect(loaded.profiles.chords.settings.chordLevel).toBe("sevenths");
  });

  it("restores invalid settings to their defaults", () => {
    const storage = createStorage();
    vi.stubGlobal("localStorage", storage);

    const profiles = createDefaultProfiles();

    const saved = JSON.parse(
      JSON.stringify({
        version: 2,
        mode: "chords",
        profiles,
        legacyTotal: null,
      }),
    );

    saved.profiles.chords.settings.clef = "invalid-clef";
    saved.profiles.chords.settings.chordLevel = "unknown";
    saved.profiles.chords.total.correct = 17;

    storage.setItem("musicnotes.v2", JSON.stringify(saved));

    const loaded = loadStoredData();

    expect(loaded.mode).toBe("chords");
    expect(loaded.profiles.chords.settings.clef).toBe("treble");
    expect(loaded.profiles.chords.settings.chordLevel).toBe("basic");

    // Invalid settings must not delete valid statistics.
    expect(loaded.profiles.chords.total.correct).toBe(17);
  });

  it("adds a key profile without losing existing statistics", () => {
    const storage = createStorage();
    vi.stubGlobal("localStorage", storage);

    const profiles = createDefaultProfiles();
    profiles.notes.total.correct = 25;
    profiles.chords.total.correct = 12;

    // Saved v2 data before the key recognition mode existed.
    storage.setItem(
      "musicnotes.v2",
      JSON.stringify({
        version: 2,
        mode: "notes",
        profiles: {
          notes: profiles.notes,
          intervals: profiles.intervals,
          scales: profiles.scales,
          modes: profiles.modes,
          chords: profiles.chords,
        },
        legacyTotal: null,
      }),
    );

    const loaded = loadStoredData();

    expect(loaded.profiles.notes.total.correct).toBe(25);
    expect(loaded.profiles.chords.total.correct).toBe(12);
    expect(loaded.profiles.keys.total.correct).toBe(0);
    expect(loaded.profiles.keys.settings.keyLevel).toBe("mixed");
  });

  it("persists key recognition settings and statistics", () => {
    vi.stubGlobal("localStorage", createStorage());

    const profiles = createDefaultProfiles();
    profiles.keys.settings.keyLevel = "minor";
    profiles.keys.settings.clef = "alto";
    profiles.keys.total.correct = 9;

    saveStoredData({
      mode: "keys",
      profiles,
      legacyTotal: null,
    });

    const loaded = loadStoredData();

    expect(loaded.mode).toBe("keys");
    expect(loaded.profiles.keys.settings.keyLevel).toBe("minor");
    expect(loaded.profiles.keys.settings.clef).toBe("alto");
    expect(loaded.profiles.keys.total.correct).toBe(9);
  });

  it("persists ear training independently and supports older settings", () => {
    const storage = createStorage();
    vi.stubGlobal("localStorage", storage);

    const profiles = createDefaultProfiles();

    profiles.chords.settings.earTraining = true;
    profiles.chords.total.correct = 7;

    saveStoredData({
      mode: "chords",
      profiles,
      legacyTotal: null,
    });

    const loaded = loadStoredData();
    expect(loaded.profiles.chords.settings.earTraining).toBe(true);
    expect(loaded.profiles.notes.settings.earTraining).toBe(false);
    expect(loaded.profiles.chords.total.correct).toBe(7);

    // Simulate an older v2 save without this setting.
    const oldData = JSON.parse(storage.getItem("musicnotes.v2")!);
    delete oldData.profiles.chords.settings.earTraining;
    storage.setItem("musicnotes.v2", JSON.stringify(oldData));

    const restored = loadStoredData();

    expect(restored.profiles.chords.settings.earTraining).toBe(false);
    expect(restored.profiles.chords.total.correct).toBe(7);
  });

  it("persists mixed mode selection and statistics", () => {
    vi.stubGlobal("localStorage", createStorage());

    const profiles = createDefaultProfiles();

    profiles.mixed.settings.mixedModes = ["notes", "chords", "keys"];
    profiles.mixed.settings.earTraining = true;
    profiles.mixed.total.correct = 14;

    saveStoredData({
      mode: "mixed",
      profiles,
      legacyTotal: null,
    });

    const loaded = loadStoredData();

    expect(loaded.mode).toBe("mixed");

    expect(loaded.profiles.mixed.settings.mixedModes).toEqual([
      "notes",
      "chords",
      "keys",
    ]);

    expect(loaded.profiles.mixed.settings.earTraining).toBe(true);

    expect(loaded.profiles.mixed.total.correct).toBe(14);
    expect(loaded.profiles.notes.total.correct).toBe(0);
  });

  it("adds mixed practice to older v2 saves", () => {
    const storage = createStorage();
    vi.stubGlobal("localStorage", storage);

    const profiles = createDefaultProfiles();
    profiles.chords.total.correct = 25;

    const oldProfiles = {
      notes: profiles.notes,
      intervals: profiles.intervals,
      scales: profiles.scales,
      modes: profiles.modes,
      chords: profiles.chords,
      keys: profiles.keys,
    };

    storage.setItem(
      "musicnotes.v2",
      JSON.stringify({
        version: 2,
        mode: "chords",
        profiles: oldProfiles,
        legacyTotal: null,
      }),
    );

    const loaded = loadStoredData();

    expect(loaded.mode).toBe("chords");
    expect(loaded.profiles.chords.total.correct).toBe(25);

    expect(loaded.profiles.mixed.settings.mixedModes).toEqual([
      ...EXERCISE_MODES,
    ]);

    expect(loaded.profiles.mixed.total.correct).toBe(0);
  });

  it("sanitizes invalid mixed mode selections", () => {
    const storage = createStorage();
    vi.stubGlobal("localStorage", storage);

    const profiles = createDefaultProfiles();

    const saved = {
      ...profiles,
      mixed: {
        ...profiles.mixed,
        settings: {
          ...profiles.mixed.settings,
          mixedModes: ["chords", "invalid", "chords", "notes", "mixed"],
        },
      },
    };

    storage.setItem(
      "musicnotes.v2",
      JSON.stringify({
        version: 2,
        mode: "mixed",
        profiles: saved,
        legacyTotal: null,
      }),
    );

    const loaded = loadStoredData();

    expect(loaded.profiles.mixed.settings.mixedModes).toEqual([
      "notes",
      "chords",
    ]);
  });

  it("removes the old v1 record after clearing shared statistics", () => {
    const storage = createStorage();
    vi.stubGlobal("localStorage", storage);

    storage.setItem(
      "musicnotes.v1",
      JSON.stringify({
        version: 1,
        settings: DEFAULT_SETTINGS,
        total: { correct: 3, incorrect: 0, bestStreak: 3 },
      }),
    );

    const data = loadStoredData();
    data.profiles.notes.total.correct = 6;

    saveStoredData({ ...data, legacyTotal: null });

    expect(loadStoredData()).toEqual({
      ...data,
      legacyTotal: null,
    });

    expect(storage.getItem("musicnotes.v1")).toBeNull();

    storage.removeItem("musicnotes.v2");

    expect(loadStoredData().legacyTotal).toBeNull();
  });

  it("keeps the v1 record if saving v2 fails", () => {
    const storage = createStorage();
    vi.stubGlobal("localStorage", storage);

    storage.setItem("musicnotes.v1", "previous data");

    vi.spyOn(storage, "setItem").mockImplementation(() => {
      throw new Error("Storage blocked");
    });

    saveStoredData({
      mode: "notes",
      profiles: createDefaultProfiles(),
      legacyTotal: null,
    });

    expect(storage.getItem("musicnotes.v1")).toBe("previous data");
  });

  it("persists progress without inventing history for existing totals", () => {
    vi.stubGlobal("localStorage", createStorage());

    const profiles = createDefaultProfiles();
    profiles.notes.total.correct = 42;

    const data = {
      mode: "notes" as const,
      profiles,
      legacyTotal: null,
    };

    saveStoredData(data);

    expect(loadStoredData()).toEqual(data);

    const today = localDateKey();

    const expired = recordProgress({}, "notes", true, shiftDate(today, -365));

    const progressHistory = recordProgress({}, "mixed", true, today);

    saveStoredData({
      ...data,
      progressHistory: {
        ...expired,
        ...progressHistory,
      },
    });

    expect(loadStoredData()).toEqual({
      ...data,
      progressHistory,
    });

    expect(loadStoredData().profiles.notes.total.correct).toBe(42);

    expect(loadStoredData().progressHistory?.notes).toBeUndefined();
  });
});
