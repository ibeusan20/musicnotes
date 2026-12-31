export const LETTERS = ["C", "D", "E", "F", "G", "A", "B"] as const;
export type Letter = (typeof LETTERS)[number];
export type Clef = "treble" | "bass" | "alto" | "tenor";
export type ClefSelection = Clef | "random" | "treble-bass";
export type Difficulty = "basic" | "extended" | "advanced";
export type AnswerMode = "letter" | "letter-octave";

export const EXERCISE_MODES = [
  "notes",
  "intervals",
  "scales",
  "modes",
  "chords",
  "keys",
  "solmization",
] as const;

export type ExerciseMode = (typeof EXERCISE_MODES)[number];

export const PRACTICE_MODES = [
  ...EXERCISE_MODES,
  "mixed",
] as const;

export type PracticeMode = (typeof PRACTICE_MODES)[number];

export type IntervalLevel = "common" | "all";
export type AccidentalLevel = "off" | "single" | "double";
export type ScaleLevel = "basic" | "all";
export type ChordLevel = "basic" | "triads" | "sevenths" | "all";
export type KeyLevel = "major" | "minor" | "mixed";
export const KEY_SIGNATURE_LIMITS = [0, 1, 2, 3, 4, 5, 6, 7] as const;
export type KeySignatureLimit =
  (typeof KEY_SIGNATURE_LIMITS)[number];

export const ACCIDENTALS = [
  "none",
  "natural",
  "sharp",
  "flat",
  "double-sharp",
  "double-flat",
] as const;

export type AccidentalType = (typeof ACCIDENTALS)[number];

export interface Settings {
  clef: ClefSelection;
  difficulty: Difficulty;
  answerMode: AnswerMode;
  practiceMode: PracticeMode;
  intervalLevel: IntervalLevel;
  scaleLevel: ScaleLevel;
  accidentalLevel: AccidentalLevel;
  chordLevel: ChordLevel;
  keyLevel: KeyLevel;
  earTraining: boolean;
  mixedModes: readonly ExerciseMode[];
  maxSharps: KeySignatureLimit;
  maxFlats: KeySignatureLimit;
}

export interface Question {
  letter: Letter;
  octave: number;
  clef: Clef;
  accidental: AccidentalType;
}

export const DEFAULT_SETTINGS: Settings = {
  clef: "treble",
  difficulty: "basic",
  answerMode: "letter",
  practiceMode: "notes",
  intervalLevel: "common",
  scaleLevel: "basic",
  accidentalLevel: "off",
  chordLevel: "basic",
  keyLevel: "mixed",
  earTraining: false,
  mixedModes: [...EXERCISE_MODES],
  maxSharps: 7,
  maxFlats: 7,
};

export const CLEF_NAMES: Record<Clef, string> = {
  treble: "Violinski",
  bass: "Basovski",
  alto: "Altovski",
  tenor: "Tenorski",
};

export const CLEFS: readonly Clef[] = ["treble", "bass", "alto", "tenor"];

export function selectedClefs(selection: ClefSelection): readonly Clef[] {
  if (selection === "random") return CLEFS;
  if (selection === "treble-bass") return ["treble", "bass"];
  return [selection];
}

export function diatonicIndex(
  note: Pick<Question, "letter" | "octave">,
): number {
  return note.octave * LETTERS.length + LETTERS.indexOf(note.letter);
}

// Diatonic index: C0 = 0.
// Every octave has seven positions.
const BOTTOM_LINE: Record<Clef, number> = {
  treble: 4 * 7 + 2, // E4
  bass: 2 * 7 + 4, // G2
  alto: 3 * 7 + 3, // F3
  tenor: 3 * 7 + 1, // D3
};

const EXTRA_STEPS: Record<Difficulty, number> = {
  basic: 0,
  extended: 4,
  advanced: 8,
};

const ACCIDENTALS_BY_LEVEL: Record<AccidentalLevel, readonly AccidentalType[]> =
  {
    off: ["none"],
    single: ["none", "natural", "sharp", "flat"],
    double: ACCIDENTALS,
  };

export function indexToPitch(
  index: number,
): Pick<Question, "letter" | "octave"> {
  return {
    letter: LETTERS[index % 7],
    octave: Math.floor(index / 7),
  };
}

export function createNotePool(settings: Settings): Question[] {
  const clefs = selectedClefs(settings.clef);
  const extra = EXTRA_STEPS[settings.difficulty];
  const accidentals: readonly AccidentalType[] =
    ACCIDENTALS_BY_LEVEL[settings.accidentalLevel];

  return clefs.flatMap((clef) => {
    const bottom = BOTTOM_LINE[clef];

    // 9 basic positions + extra positions.
    return Array.from({ length: 9 + extra * 2 }, (_, index) =>
      indexToPitch(bottom - extra + index),
    ).flatMap((pitch) =>
      accidentals.map((accidental) => ({
        ...pitch,
        clef,
        accidental,
      })),
    );
  });
}

export function sameQuestion(a: Question, b: Question): boolean {
  return (
    a.clef === b.clef &&
    a.letter === b.letter &&
    a.octave === b.octave &&
    a.accidental === b.accidental
  );
}

export function generateQuestion(
  settings: Settings,
  previous?: Question,
): Question {
  const pool = createNotePool(settings);

  const candidates = previous
    ? pool.filter((note) => !sameQuestion(note, previous))
    : pool;

  return candidates[Math.floor(Math.random() * candidates.length)];
}

// Musical name does not depend on octave or clef.
export function noteName(
  question: Pick<Question, "letter" | "accidental">,
): string {
  // VexFlow: B. Croatian notation: H.
  const base = question.letter === "B" ? "h" : question.letter.toLowerCase();

  switch (question.accidental) {
    case "none":
    case "natural":
      return base;

    case "sharp":
      return `${base}is`;

    case "flat":
      if (question.letter === "E") return "es";
      if (question.letter === "A") return "as";
      return `${base}es`;

    case "double-sharp":
      return `${base}isis`;

    case "double-flat":
      if (question.letter === "E") return "eses";
      if (question.letter === "A") return "asas";
      return `${base}eses`;
  }
}

// Canonical form for answer comparison.
export function expectedAnswer(question: Question, mode: AnswerMode): string {
  const name = noteName(question);

  return mode === "letter-octave" ? `${name}${question.octave}` : name;
}

// Shape displayed in feedback.
export function noteLabel(question: Question, includeOctave = false): string {
  const name = noteName(question);

  const display =
    question.accidental === "none" || question.accidental === "natural"
      ? name.toUpperCase()
      : name;

  return includeOctave ? `${display}${question.octave}` : display;
}
