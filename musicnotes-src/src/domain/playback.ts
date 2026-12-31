import type { Question } from "./music";
import type { PracticeQuestion } from "./exercises";
import { buildScaleQuestion, soundingScaleNotes } from "./scales";
import { solmizationScale } from "./solmization";
import { midiNumber } from "./audio";

export interface PlaybackEvent {
  notes: readonly Question[];
  start: number; // Seconds from playback start.
  duration: number; // Seconds.
}
// Preferred playback range: C4 to B5.
const PLAYBACK_MIN_MIDI = 60;
const PLAYBACK_MAX_MIDI = 83;
const SEMITONES_PER_OCTAVE = 12;

/**
 * Find the smallest octave shift that moves the entire
 * playback sequence into the preferred audible range.
 *
 * Preserve all relative pitches and musical relationships.
 */
export function playbackOctaveShift(
  events: readonly PlaybackEvent[],
  preserveOctave = false,
): number {
  if (preserveOctave) return 0;

  const pitches = events.flatMap((event) =>
    event.notes.map(midiNumber),
  );

  if (pitches.length === 0) return 0;

  const lowest = Math.min(...pitches);
  const highest = Math.max(...pitches);

  const minShift = Math.ceil(
    (PLAYBACK_MIN_MIDI - lowest) / SEMITONES_PER_OCTAVE,
  );

  const maxShift = Math.floor(
    (PLAYBACK_MAX_MIDI - highest) / SEMITONES_PER_OCTAVE,
  );

  if (minShift <= maxShift) {
    return Math.min(Math.max(0, minShift), maxShift);
  }

  // If the entire sequence cannot fit, center its range
  // without altering the intervals between notes.
  const targetCenter =
    (PLAYBACK_MIN_MIDI + PLAYBACK_MAX_MIDI) / 2;

  const sequenceCenter = (lowest + highest) / 2;

  return (
    Math.round(
      (targetCenter - sequenceCenter) / SEMITONES_PER_OCTAVE,
    ) || 0
  );
}
export function practicePlaybackEvents(
  question: PracticeQuestion,
): PlaybackEvent[] {
  switch (question.kind) {
    case "note":
      return [
        {
          notes: [question.value],
          start: 0,
          duration: 1.8,
        },
      ];

    case "interval":
      return [
        {
          notes: [question.value.first],
          start: 0,
          duration: 0.65,
        },
        {
          notes: [question.value.second],
          start: 0.75,
          duration: 1.1,
        },
      ];

    case "chord":
      return [
        {
          notes: question.value.notes,
          start: 0,
          duration: 1.8,
        },
      ];

    case "scale": {
      const ascending = soundingScaleNotes(question.value);

      // Melodic minor descends as natural minor.
      // Other scales and modes retain their intervals.
      const descending =
        question.value.type === "minor-melodic"
          ? soundingScaleNotes(
              buildScaleQuestion(
                question.value.keySignature,
                "minor-natural",
                question.value.clef,
              ),
            )
          : ascending;

      // 8 ascending + 7 descending notes.
      // Do not repeat the highest tonic.
      const notes = [...ascending, ...descending.slice(0, -1).reverse()];

      return notes.map((note, index) => ({
        notes: [note],
        start: index * 0.43,
        duration: index === notes.length - 1 ? 0.85 : 0.38,
      }));
    }

    case "solmization": {
      const notes = soundingScaleNotes(solmizationScale(question.value));
      return [
        { notes: [notes[0]], start: 0, duration: 0.65 },
        { notes: [notes[question.value.degree - 1]], start: 0.9, duration: 1.1 },
      ];
    }

    case "key-signature":
      return [];
  }
}
