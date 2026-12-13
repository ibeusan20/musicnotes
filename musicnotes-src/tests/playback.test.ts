import { describe, expect, it } from "vitest";
import { midiNumber } from "../src/domain/audio";
import type { Question } from "../src/domain/music";
import { buildChordQuestion } from "../src/domain/chords";
import { buildScaleQuestion } from "../src/domain/scales";
import {
  practicePlaybackEvents,
  playbackOctaveShift,
  type PlaybackEvent,
} from "../src/domain/playback";

const C4: Question = {
  letter: "C",
  octave: 4,
  clef: "treble",
  accidental: "none",
};

describe("Exercise playback", () => {
  it("plays a single note", () => {
    const events = practicePlaybackEvents({
      kind: "note",
      value: C4,
    });

    expect(events).toHaveLength(1);
    expect(events[0].start).toBe(0);
    expect(events[0].duration).toBe(1.8);
    expect(events[0].notes).toEqual([C4]);
  });

  it("plays interval notes sequentially", () => {
    const events = practicePlaybackEvents({
      kind: "interval",
      value: {
        first: C4,
        second: { ...C4, letter: "G" },
      },
    });

    expect(events).toHaveLength(2);
    expect(events[0].start + events[0].duration).toBeLessThan(events[1].start);

    expect(
      midiNumber(events[1].notes[0]) - midiNumber(events[0].notes[0]),
    ).toBe(7);
  });

  it("plays all chord tones simultaneously", () => {
    const chord = buildChordQuestion("dominant", 1, C4)!;

    const events = practicePlaybackEvents({
      kind: "chord",
      value: chord,
    });

    expect(events).toHaveLength(1);
    expect(events[0].notes).toHaveLength(4);

    expect(events[0].notes.map(midiNumber)).toEqual(
      chord.notes.map(midiNumber),
    );
  });

  it("applies the G major key signature", () => {
    const events = practicePlaybackEvents({
      kind: "scale",
      value: buildScaleQuestion("G", "major", "treble"),
    });

    expect(events).toHaveLength(15);
    expect(events[6].notes[0].letter).toBe("F");
    expect(events[6].notes[0].accidental).toBe("sharp");
  });

  it("respects explicit naturals in harmonic minor", () => {
    const events = practicePlaybackEvents({
      kind: "scale",
      value: buildScaleQuestion("Cb", "minor-harmonic", "treble"),
    });

    expect(events[6].notes[0].accidental).toBe("natural");
  });

  it("respects double sharps", () => {
    const events = practicePlaybackEvents({
      kind: "scale",
      value: buildScaleQuestion("B", "minor-harmonic", "treble"),
    });

    expect(events[6].notes[0].accidental).toBe("double-sharp");
  });

  it("plays a diatonic mode ascending and descending", () => {
    const events = practicePlaybackEvents({
      kind: "scale",
      value: buildScaleQuestion("G", "dorian", "bass"),
    });

    const pitches = events.map((event) => midiNumber(event.notes[0]));

    expect(events).toHaveLength(15);

    for (let i = 1; i < 8; i++) {
      expect(pitches[i]).toBeGreaterThan(pitches[i - 1]);
    }

    for (let i = 8; i < 15; i++) {
      expect(pitches[i]).toBeLessThan(pitches[i - 1]);
    }

    expect(pitches[14]).toBe(pitches[0]);
  });

  it("descends in natural minor after ascending melodic minor", () => {
    const events = practicePlaybackEvents({
      kind: "scale",
      value: buildScaleQuestion("C", "minor-melodic", "treble"),
    });

    expect(events.map((event) => midiNumber(event.notes[0]))).toEqual([
      69,
      71,
      72,
      74,
      76,
      78,
      80,
      81, // A melodic minor up
      79,
      77,
      76,
      74,
      72,
      71,
      69, // Natural minor down
    ]);
  });

  it("retains the raised seventh descending in harmonic minor", () => {
    const events = practicePlaybackEvents({
      kind: "scale",
      value: buildScaleQuestion("C", "minor-harmonic", "treble"),
    });

    expect(events).toHaveLength(15);

    // G-sharp remains G-sharp in both directions.
    expect(midiNumber(events[6].notes[0])).toBe(80);
    expect(midiNumber(events[8].notes[0])).toBe(80);
  });

  it("does not play key signature questions", () => {
    const events = practicePlaybackEvents({
      kind: "key-signature",
      value: {
        keySignature: "D",
        quality: "major",
        clef: "treble",
      },
    });

    expect(events).toEqual([]);
  });
});

describe("Playback pitch normalization", () => {
  function sequence(...notes: Question[]): PlaybackEvent[] {
    return notes.map((note, index) => ({
      notes: [note],
      start: index,
      duration: 0.5,
    }));
  }

  it("returns zero for empty playback", () => {
    expect(playbackOctaveShift([])).toBe(0);
  });

  it("returns zero for events without notes", () => {
    expect(playbackOctaveShift([{ notes: [], start: 0, duration: 1 }])).toBe(0);
  });

  it.each([4, 5])("preserves C%d within the preferred range", (octave) => {
    expect(playbackOctaveShift(sequence({ ...C4, octave }))).toBe(0);
  });

  it.each([
    [1, 3],
    [2, 2],
    [3, 1],
    [6, -1],
    [7, -2],
    [8, -3],
  ])("normalizes C%d by %d octaves", (octave, expectedShift) => {
    expect(playbackOctaveShift(sequence({ ...C4, octave }))).toBe(
      expectedShift,
    );
  });

  it("preserves the original octave when requested", () => {
    const events = sequence({ ...C4, octave: 1 });

    expect(playbackOctaveShift(events, true)).toBe(0);
  });

  it("respects accidentals at octave boundaries", () => {
    const events = sequence({
      ...C4,
      letter: "B",
      octave: 3,
      accidental: "sharp",
    });

    expect(playbackOctaveShift(events)).toBe(0);
  });

  it("preserves melodic intervals", () => {
    const first = { ...C4, octave: 2 };
    const second: Question = {
      ...first,
      letter: "G",
    };

    const events = sequence(first, second);
    const shift = playbackOctaveShift(events);

    expect(shift).toBe(2);

    const pitches = events.flatMap((event) =>
      event.notes.map((note) => midiNumber(note) + shift * 12),
    );

    expect(pitches).toEqual([60, 67]);
    expect(pitches[1] - pitches[0]).toBe(7);
  });

  it("preserves chord voicing", () => {
    const root = { ...C4, octave: 2 };
    const chord = buildChordQuestion("dominant", 1, root)!;

    const events = practicePlaybackEvents({
      kind: "chord",
      value: chord,
    });

    const original = chord.notes.map(midiNumber);
    const shift = playbackOctaveShift(events);

    const normalized = original.map((pitch) => pitch + shift * 12);

    expect(shift).toBeGreaterThan(0);

    expect(Math.min(...normalized)).toBeGreaterThanOrEqual(60);

    expect(Math.max(...normalized)).toBeLessThanOrEqual(83);

    expect(normalized.map((pitch) => pitch - normalized[0])).toEqual(
      original.map((pitch) => pitch - original[0]),
    );
  });

  it("preserves ascending and descending scale pitches", () => {
    const original = practicePlaybackEvents({
      kind: "scale",
      value: buildScaleQuestion("G", "major", "bass"),
    });

    const events = original.map((event) => ({
      ...event,
      notes: event.notes.map((note) => ({
        ...note,
        octave: note.octave - 2,
      })),
    }));

    const shift = playbackOctaveShift(events);

    const before = events.map((event) => midiNumber(event.notes[0]));

    const after = before.map((pitch) => pitch + shift * 12);

    expect(shift).toBeGreaterThan(0);
    expect(Math.min(...after)).toBeGreaterThanOrEqual(60);
    expect(Math.max(...after)).toBeLessThanOrEqual(83);

    for (let i = 1; i < before.length; i++) {
      expect(after[i] - after[i - 1]).toBe(before[i] - before[i - 1]);
    }
  });

  it("centers sequences wider than the preferred range", () => {
    const events = sequence({ ...C4, octave: 1 }, { ...C4, octave: 5 });

    expect(playbackOctaveShift(events)).toBe(2);
  });

  it("does not mutate the original playback events", () => {
    const events = sequence({ ...C4, octave: 2 });
    const snapshot = structuredClone(events);

    playbackOctaveShift(events);

    expect(events).toEqual(snapshot);
  });
});
