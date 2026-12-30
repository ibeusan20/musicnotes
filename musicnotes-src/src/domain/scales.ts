import {
  LETTERS,
  indexToPitch,
  selectedClefs,
  type AccidentalType,
  type Clef,
  type Letter,
  type Settings,
  type Question,
} from "./music";

import type { AnswerResult } from "./quiz";
import {
  DEFAULT_NOTE_NAMING,
  namedPitch,
  normalizeNoteSymbols,
  noteNameAliases,
  type NoteNaming,
} from "./noteNaming";

// Circle of fifths: seven flats through seven sharps.
export const MAJOR_KEYS = [
  "Cb",
  "Gb",
  "Db",
  "Ab",
  "Eb",
  "Bb",
  "F",
  "C",
  "G",
  "D",
  "A",
  "E",
  "B",
  "F#",
  "C#",
] as const;

export type MajorKey = (typeof MAJOR_KEYS)[number];

const NATURAL_KEY_INDEX = MAJOR_KEYS.indexOf("C");

/** Select key signatures within the given limits along the circle of fifths. */
export function allowedMajorKeys(
  settings: Pick<Settings, "maxSharps" | "maxFlats">,
): readonly MajorKey[] {
  return MAJOR_KEYS.slice(
    NATURAL_KEY_INDEX - settings.maxFlats,
    NATURAL_KEY_INDEX + settings.maxSharps + 1,
  );
}

export const SCALE_TYPES = [
  "major",
  "minor-natural",
  "minor-harmonic",
  "minor-melodic",
] as const;

export const MODE_TYPES = [
  "ionian",
  "dorian",
  "phrygian",
  "lydian",
  "mixolydian",
  "aeolian",
  "locrian",
] as const;

export type ScaleType =
  | (typeof SCALE_TYPES)[number]
  | (typeof MODE_TYPES)[number];

export interface ScaleNote {
  letter: Letter;
  octave: number;
  // Only explicitly written accidental.
  // The key signature supplies the remaining alterations.
  accidental: AccidentalType;
}

export interface ScaleQuestion {
  type: ScaleType;
  tonic: string;
  keySignature: MajorKey;
  clef: Clef;
  notes: ScaleNote[];
}

const SHARPS: readonly Letter[] = ["F", "C", "G", "D", "A", "E", "B"];

const FLATS: readonly Letter[] = ["B", "E", "A", "D", "G", "C", "F"];

// Relative minor begins on the sixth degree of major.
const MODE_OFFSET: Record<ScaleType, number> = {
  major: 0,
  "minor-natural": 5,
  "minor-harmonic": 5,
  "minor-melodic": 5,
  ionian: 0,
  dorian: 1,
  phrygian: 2,
  lydian: 3,
  mixolydian: 4,
  aeolian: 5,
  locrian: 6,
};

// Bottom line in diatonic indices, C0 = 0.
const BOTTOM: Record<Clef, number> = {
  treble: 30, // E4
  bass: 18, // G2
  alto: 24, // F3
  tenor: 22, // D3
};

function signatureAlteration(key: MajorKey, letter: Letter): number {
  const fifths = MAJOR_KEYS.indexOf(key) - NATURAL_KEY_INDEX;

  const order = fifths >= 0 ? SHARPS : FLATS;
  const position = order.indexOf(letter);

  return position >= 0 && position < Math.abs(fifths) ? Math.sign(fifths) : 0;
}

function tonicPitch(key: MajorKey, type: ScaleType): Letter {
  const first = key[0] as Letter;

  return LETTERS[(LETTERS.indexOf(first) + MODE_OFFSET[type]) % 7];
}

function tonicNote(
  key: MajorKey,
  type: ScaleType,
): Pick<Question, "letter" | "accidental"> {
  const letter = tonicPitch(key, type);
  const change = signatureAlteration(key, letter);

  return {
    letter,
    accidental: change === 1 ? "sharp" : change === -1 ? "flat" : "none",
  };
}

export function tonicName(
  key: MajorKey,
  type: ScaleType,
  naming: NoteNaming = DEFAULT_NOTE_NAMING,
): string {
  const pitch = tonicNote(key, type);
  const name =
    naming === "croatian" && pitch.letter === "B" && pitch.accidental === "flat"
      ? "b"
      : namedPitch(pitch, naming);

  if (naming === "international") return name;

  return type === "major" || MODE_TYPES.some((mode) => mode === type)
    ? name[0].toUpperCase() + name.slice(1)
    : name[0].toLowerCase() + name.slice(1);
}

export function tonicAliases(
  key: MajorKey,
  type: ScaleType,
  naming: NoteNaming,
): string[] {
  return noteNameAliases(tonicNote(key, type), naming);
}

function alteredSign(change: number): AccidentalType {
  switch (change) {
    case 0:
      return "natural";
    case 1:
      return "sharp";
    case 2:
      return "double-sharp";
    default:
      throw new Error("Unsupported scale alteration");
  }
}

export function buildScaleQuestion(
  keySignature: MajorKey,
  type: ScaleType,
  clef: Clef,
): ScaleQuestion {
  const tonicLetter = tonicPitch(keySignature, type);

  const letterIndex = LETTERS.indexOf(tonicLetter);

  // Choose the octave closest to the bottom of the staff,
  // so the entire ascending scale remains reasonably centred.
  const startOctave = Math.round((BOTTOM[clef] - letterIndex) / 7);

  const startIndex = startOctave * 7 + letterIndex;

  const notes = Array.from({ length: 8 }, (_, step): ScaleNote => {
    const pitch = indexToPitch(startIndex + step);

    let accidental: AccidentalType = "none";

    // Harmonic minor: raised seventh.
    // Ascending melodic minor: raised sixth and seventh.
    if (
      (type === "minor-harmonic" && step === 6) ||
      (type === "minor-melodic" && (step === 5 || step === 6))
    ) {
      accidental = alteredSign(
        signatureAlteration(keySignature, pitch.letter) + 1,
      );
    }

    return { ...pitch, accidental };
  });

  return {
    type,
    tonic: tonicName(keySignature, type),
    keySignature,
    clef,
    notes,
  };
}

/**
 * Resolve the actual sounding notes of a written scale.
 * An explicit accidental overrides the key signature.
 */
export function soundingScaleNotes(question: ScaleQuestion): Question[] {
  return question.notes.map((note): Question => {
    const signature = signatureAlteration(question.keySignature, note.letter);

    const accidental =
      note.accidental !== "none"
        ? note.accidental
        : signature === 1
          ? "sharp"
          : signature === -1
            ? "flat"
            : "none";

    return {
      ...note,
      clef: question.clef,
      accidental,
    };
  });
}

function allowedTypes(settings: Settings): readonly ScaleType[] {
  if (settings.practiceMode === "modes") {
    return MODE_TYPES;
  }

  return settings.scaleLevel === "basic"
    ? ["major", "minor-natural"]
    : SCALE_TYPES;
}

export function generateScaleQuestion(
  settings: Settings,
  previous?: ScaleQuestion,
): ScaleQuestion {
  const clefs = selectedClefs(settings.clef);
  const pool = allowedMajorKeys(settings).flatMap((keySignature) =>
    allowedTypes(settings).flatMap((type) =>
      clefs.map((clef) => buildScaleQuestion(keySignature, type, clef)),
    ),
  );

  const choices = previous
    ? pool.filter(
        (question) =>
          question.type !== previous.type ||
          question.keySignature !== previous.keySignature ||
          question.clef !== previous.clef,
      )
    : pool;

  return choices[Math.floor(Math.random() * choices.length)];
}

const NAMES: Record<ScaleType, string> = {
  major: "dur",
  "minor-natural": "prirodni",
  "minor-harmonic": "harmonijski",
  "minor-melodic": "melodijski",
  ionian: "jonski",
  dorian: "dorski",
  phrygian: "frigijski",
  lydian: "lidijski",
  mixolydian: "miksolidijski",
  aeolian: "eolski",
  locrian: "lokrijski",
};

export const ENGLISH_SCALE_NAMES: Record<ScaleType, string> = {
  major: "major",
  "minor-natural": "natural minor",
  "minor-harmonic": "harmonic minor",
  "minor-melodic": "melodic minor",
  ionian: "Ionian",
  dorian: "Dorian",
  phrygian: "Phrygian",
  lydian: "Lydian",
  mixolydian: "Mixolydian",
  aeolian: "Aeolian",
  locrian: "Locrian",
};

export function scaleAnswerLabel(
  question: ScaleQuestion,
  naming: NoteNaming = DEFAULT_NOTE_NAMING,
): string {
  const tonic = tonicName(question.keySignature, question.type, naming);

  if (question.type === "major") {
    return `${tonic}-dur`;
  }

  if (question.type.startsWith("minor-")) {
    return `${tonic}-mol (${NAMES[question.type]})`;
  }

  return `${tonic} ${NAMES[question.type]}`;
}

/** Ignore separators, but preserve accidental symbols in tonic names. */
export function normalizeTonalAnswer(value: string): string {
  return normalizeNoteSymbols(value.normalize("NFC"))
    .toLocaleLowerCase("hr-HR")
    .replace(/[^\p{L}\p{N}#]/gu, "");
}

function aliases(
  question: ScaleQuestion,
  level: Settings["scaleLevel"],
  naming: NoteNaming,
): string[] {
  const tonics = tonicAliases(question.keySignature, question.type, naming);
  const englishName = ENGLISH_SCALE_NAMES[question.type];

  if (question.type === "major") {
    return tonics.flatMap((name) => [`${name}dur`, `${name}${englishName}`]);
  }

  if (question.type.startsWith("minor-")) {
    const kind = NAMES[question.type];
    const english = question.type.slice("minor-".length);
    const plainMinor = question.type === "minor-natural" && level === "basic";

    return tonics.flatMap((name) => [
      `${name}mol${kind}`,
      `${name}${kind}mol`,
      ...(plainMinor ? [`${name}mol`] : []),
      `${name}${englishName}`,
      `${name}minor${english}`,
      ...(plainMinor ? [`${name}minor`] : []),
    ]);
  }

  return tonics.flatMap((name) => [
    `${name}${NAMES[question.type]}`,
    `${name}${englishName}`,
  ]);
}

function matchingAnswers(
  question: ScaleQuestion,
  level: Settings["scaleLevel"],
  naming: NoteNaming,
): string[] {
  return aliases(question, level, naming).map(normalizeTonalAnswer);
}

function createValidAnswers(
  types: readonly ScaleType[],
  level: Settings["scaleLevel"],
  naming: NoteNaming,
): ReadonlySet<string> {
  return new Set(
    MAJOR_KEYS.flatMap((key) =>
      types.flatMap((type) =>
        matchingAnswers(buildScaleQuestion(key, type, "treble"), level, naming),
      ),
    ),
  );
}

function createAnswerSets(naming: NoteNaming) {
  return {
    basic: createValidAnswers(["major", "minor-natural"], "basic", naming),
    all: createValidAnswers(SCALE_TYPES, "all", naming),
    modes: createValidAnswers(MODE_TYPES, "all", naming),
  };
}

const VALID_ANSWERS = {
  croatian: createAnswerSets("croatian"),
  international: createAnswerSets("international"),
  solfege: createAnswerSets("solfege"),
};

export function checkScaleAnswer(
  raw: string,
  question: ScaleQuestion,
  settings: Settings,
  naming: NoteNaming = DEFAULT_NOTE_NAMING,
): AnswerResult {
  const input = normalizeTonalAnswer(raw);
  const valid =
    VALID_ANSWERS[naming][
      settings.practiceMode === "modes" ? "modes" : settings.scaleLevel
    ];

  if (!valid.has(input)) return "invalid";

  return matchingAnswers(question, settings.scaleLevel, naming).includes(input)
    ? "correct"
    : "incorrect";
}
