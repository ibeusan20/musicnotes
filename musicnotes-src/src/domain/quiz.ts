import {
  LETTERS,
  expectedAnswer,
  noteName,
  type AnswerMode,
  type Question,
  ACCIDENTALS,
} from "./music";
import {
  normalizeTraditionalNoteAnswer,
  type OctaveNotation,
} from "./octaveNotation";
import {
  DEFAULT_NOTE_NAMING,
  normalizeNoteSymbols,
  noteNameAliases,
  type NoteNaming,
} from "./noteNaming";

export type AnswerResult = "invalid" | "correct" | "incorrect";

function createAnswerMap(naming: NoteNaming): ReadonlyMap<string, string> {
  const names = new Map<string, string>();

  for (const letter of LETTERS) {
    for (const accidental of ACCIDENTALS) {
      const pitch = { letter, accidental };

      for (const alias of noteNameAliases(pitch, naming)) {
        names.set(alias.toLowerCase(), noteName(pitch));
      }
    }
  }

  return names;
}

const VALID_NAMES = {
  croatian: createAnswerMap("croatian"),
  international: createAnswerMap("international"),
  solfege: createAnswerMap("solfege"),
};

function normalizeAnswer(
  raw: string,
  mode: AnswerMode,
  naming: NoteNaming,
): string | null {
  const input = normalizeNoteSymbols(raw)
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "");

  const match =
    mode === "letter"
      ? /^([a-z#]+)$/.exec(input)
      : /^([a-z#]+)([0-8])$/.exec(input);

  if (!match) return null;

  const name = VALID_NAMES[naming].get(match[1]);

  return name === undefined ? null : name + (match[2] ?? "");
}

export function checkAnswer(
  raw: string,
  question: Question,
  mode: AnswerMode,
  octaveNotation: OctaveNotation = "scientific",
  naming: NoteNaming = DEFAULT_NOTE_NAMING,
): AnswerResult {
  const normalized =
    mode === "letter-octave" && octaveNotation === "traditional"
      ? normalizeTraditionalNoteAnswer(raw, naming)
      : normalizeAnswer(raw, mode, naming);

  if (normalized === null) return "invalid";

  return normalized === expectedAnswer(question, mode)
    ? "correct"
    : "incorrect";
}
