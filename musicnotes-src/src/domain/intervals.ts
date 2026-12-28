import {
  createNotePool,
  indexToPitch,
  sameQuestion,
  type AccidentalType,
  type Question,
  type Settings,
  diatonicIndex,
} from "./music";

import { midiNumber } from "./audio";
import type { AnswerResult } from "./quiz";

export const INTERVALS = [
  { code: "č1", internationalCode: "P1", degree: 1, semitones: 0 },
  { code: "pov1", internationalCode: "A1", degree: 1, semitones: 1 },

  { code: "sm2", internationalCode: "d2", degree: 2, semitones: 0 },
  { code: "m2", internationalCode: "m2", degree: 2, semitones: 1 },
  { code: "v2", internationalCode: "M2", degree: 2, semitones: 2 },
  { code: "pov2", internationalCode: "A2", degree: 2, semitones: 3 },

  { code: "sm3", internationalCode: "d3", degree: 3, semitones: 2 },
  { code: "m3", internationalCode: "m3", degree: 3, semitones: 3 },
  { code: "v3", internationalCode: "M3", degree: 3, semitones: 4 },
  { code: "pov3", internationalCode: "A3", degree: 3, semitones: 5 },

  { code: "sm4", internationalCode: "d4", degree: 4, semitones: 4 },
  { code: "č4", internationalCode: "P4", degree: 4, semitones: 5 },
  { code: "pov4", internationalCode: "A4", degree: 4, semitones: 6 },

  { code: "sm5", internationalCode: "d5", degree: 5, semitones: 6 },
  { code: "č5", internationalCode: "P5", degree: 5, semitones: 7 },
  { code: "pov5", internationalCode: "A5", degree: 5, semitones: 8 },

  { code: "sm6", internationalCode: "d6", degree: 6, semitones: 7 },
  { code: "m6", internationalCode: "m6", degree: 6, semitones: 8 },
  { code: "v6", internationalCode: "M6", degree: 6, semitones: 9 },
  { code: "pov6", internationalCode: "A6", degree: 6, semitones: 10 },

  { code: "sm7", internationalCode: "d7", degree: 7, semitones: 9 },
  { code: "m7", internationalCode: "m7", degree: 7, semitones: 10 },
  { code: "v7", internationalCode: "M7", degree: 7, semitones: 11 },
  { code: "pov7", internationalCode: "A7", degree: 7, semitones: 12 },

  { code: "sm8", internationalCode: "d8", degree: 8, semitones: 11 },
  { code: "č8", internationalCode: "P8", degree: 8, semitones: 12 },
  { code: "pov8", internationalCode: "A8", degree: 8, semitones: 13 },
] as const;

export type IntervalCode = (typeof INTERVALS)[number]["code"];

export type IntervalNotation = "croatian" | "international";

export function formatIntervalCode(
  code: string,
  notation: IntervalNotation,
): string {
  if (notation === "croatian") return code;

  return (
    INTERVALS.find((interval) => interval.code === code)?.internationalCode ??
    code
  );
}

export interface IntervalQuestion {
  first: Question;
  second: Question;
}

// Most commonly practised intervals, including those requested.
export const COMMON_INTERVALS: ReadonlySet<IntervalCode> = new Set([
  "č1",
  "m2",
  "v2",
  "m3",
  "v3",
  "č4",
  "pov4",
  "sm5",
  "č5",
  "pov5",
  "m6",
  "v6",
  "m7",
  "v7",
  "č8",
]);

// Required alteration of the second note, in semitones.
const OFFSET_TO_ACCIDENTAL = new Map<number, AccidentalType>([
  [-2, "double-flat"],
  [-1, "flat"],
  [0, "none"],
  [1, "sharp"],
  [2, "double-sharp"],
]);

// Identify the written interval using both diatonic and chromatic distance.
export function identifyInterval(
  question: IntervalQuestion,
): IntervalCode | null {
  const degree =
    diatonicIndex(question.second) - diatonicIndex(question.first) + 1;
  const semitones = midiNumber(question.second) - midiNumber(question.first);

  return (
    INTERVALS.find(
      (interval) =>
        interval.degree === degree && interval.semitones === semitones,
    )?.code ?? null
  );
}

function sameInterval(a: IntervalQuestion, b: IntervalQuestion): boolean {
  return sameQuestion(a.first, b.first) && sameQuestion(a.second, b.second);
}

export function generateIntervalQuestion(
  settings: Settings,
  previous?: IntervalQuestion,
): IntervalQuestion {
  // Use natural starting notes in the selected clef and range.
  // Accidentals of the second note are calculated independently.
  const firstNotes = createNotePool({
    ...settings,
    accidentalLevel: "single",
  }).filter((note) => note.accidental !== "natural");

  const availablePositions = new Set(
    firstNotes.map((note) => `${note.clef}:${diatonicIndex(note)}`),
  );

  // Group by interval to avoid favouring smaller intervals,
  // which otherwise have more possible starting positions.
  const groups: IntervalQuestion[][] = [];

  for (const interval of INTERVALS) {
    if (
      settings.intervalLevel === "common" &&
      !COMMON_INTERVALS.has(interval.code)
    ) {
      continue;
    }

    const group: IntervalQuestion[] = [];

    for (const first of firstNotes) {
      const secondIndex = diatonicIndex(first) + interval.degree - 1;

      // Both notes must fit the chosen staff range.
      if (!availablePositions.has(`${first.clef}:${secondIndex}`)) {
        continue;
      }

      const second: Question = {
        ...indexToPitch(secondIndex),
        clef: first.clef,
        accidental: "none",
      };

      const naturalDistance = midiNumber(second) - midiNumber(first);
      const offset = interval.semitones - naturalDistance;
      const accidental = OFFSET_TO_ACCIDENTAL.get(offset);

      if (accidental === undefined) continue;

      const candidate: IntervalQuestion = {
        first,

        second: {
          ...second,
          accidental:
            interval.degree === 1 &&
            first.accidental !== "none" &&
            accidental === "none"
              ? "natural"
              : accidental,
        },
      };

      if (!previous || !sameInterval(candidate, previous)) {
        group.push(candidate);
      }
    }

    if (group.length > 0) {
      groups.push(group);
    }
  }

  if (groups.length === 0) {
    throw new Error("No interval questions available.");
  }

  const group = groups[Math.floor(Math.random() * groups.length)];

  return group[Math.floor(Math.random() * group.length)];
}

function normalizeIntervalAnswer(
  raw: string,
  notation: IntervalNotation,
): IntervalCode | null {
  const input = raw.normalize("NFC").replace(/\s+/g, "");

  if (notation === "international") {
    // M and m are distinct. Other international prefixes are unambiguous.
    const normalized = input
      .replace(/^p/i, "P")
      .replace(/^a/i, "A")
      .replace(/^d/i, "d");

    const interval = INTERVALS.find(
      (item) => item.internationalCode === normalized,
    );

    if (interval) return interval.code;
  }

  // Preserve Croatian notation, including existing ASCII alternatives.
  const lower = input.toLowerCase();
  const answer = /^c([1458])$/.test(lower) ? `č${lower.slice(1)}` : lower;

  return INTERVALS.find((item) => item.code === answer)?.code ?? null;
}

export function checkIntervalAnswer(
  raw: string,
  question: IntervalQuestion,
  notation: IntervalNotation = "croatian",
): AnswerResult {
  const answer = normalizeIntervalAnswer(raw, notation);

  if (answer === null) return "invalid";

  return answer === identifyInterval(question) ? "correct" : "incorrect";
}
