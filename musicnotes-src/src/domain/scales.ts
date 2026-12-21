import {
  LETTERS,
  indexToPitch,
  noteName,
  selectedClefs,
  type AccidentalType,
  type Clef,
  type Letter,
  type Settings,
  type Question,
} from "./music";

import type { AnswerResult } from "./quiz";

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
  (typeof SCALE_TYPES)[number] | (typeof MODE_TYPES)[number];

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

function tonicName(key: MajorKey, type: ScaleType): string {
  const letter = tonicPitch(key, type);
  const change = signatureAlteration(key, letter);

  const accidental: AccidentalType =
    change === 1 ? "sharp" : change === -1 ? "flat" : "none";

  // Croatian B = B-flat, H = B-natural.
  const name =
    letter === "B" && change === -1 ? "b" : noteName({ letter, accidental });

  return type === "major" || MODE_TYPES.some((mode) => mode === type)
    ? name[0].toUpperCase() + name.slice(1)
    : name;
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

export function scaleAnswerLabel(question: ScaleQuestion): string {
  if (question.type === "major") {
    return `${question.tonic}-dur`;
  }

  if (question.type.startsWith("minor-")) {
    return `${question.tonic}-mol (${NAMES[question.type]})`;
  }

  return `${question.tonic} ${NAMES[question.type]}`;
}

const normalize = (value: string): string =>
  value
    .normalize("NFC")
    .toLocaleLowerCase("hr-HR")
    .replace(/[^\p{L}\p{N}]/gu, "");

function aliases(
  question: ScaleQuestion,
  level: Settings["scaleLevel"],
): string[] {
  const tonic = normalize(question.tonic);
  const tonics = tonic === "b" ? ["b", "hes"] : [tonic];

  if (question.type === "major") {
    return tonics.map((name) => `${name}dur`);
  }

  if (question.type.startsWith("minor-")) {
    const kind = NAMES[question.type];

    return tonics.flatMap((name) => [
      `${name}mol${kind}`,
      `${name}${kind}mol`,
      ...(question.type === "minor-natural" && level === "basic"
        ? [`${name}mol`]
        : []),
    ]);
  }

  return tonics.map((name) => `${name}${NAMES[question.type]}`);
}

function createValidAnswers(
  types: readonly ScaleType[],
  level: Settings["scaleLevel"],
): ReadonlySet<string> {
  return new Set(
    MAJOR_KEYS.flatMap((key) =>
      types.flatMap((type) =>
        aliases(buildScaleQuestion(key, type, "treble"), level),
      ),
    ),
  );
}

const VALID_ANSWERS = {
  basic: createValidAnswers(["major", "minor-natural"], "basic"),

  all: createValidAnswers(SCALE_TYPES, "all"),

  modes: createValidAnswers(MODE_TYPES, "all"),
};

export function checkScaleAnswer(
  raw: string,
  question: ScaleQuestion,
  settings: Settings,
): AnswerResult {
  const input = normalize(raw);

  const valid =
    settings.practiceMode === "modes"
      ? VALID_ANSWERS.modes
      : VALID_ANSWERS[settings.scaleLevel];

  if (!valid.has(input)) {
    return "invalid";
  }

  return aliases(question, settings.scaleLevel).includes(input)
    ? "correct"
    : "incorrect";
}
