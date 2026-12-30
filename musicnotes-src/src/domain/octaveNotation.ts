import { ACCIDENTALS, LETTERS, noteName, type Question } from "./music";
import {
  DEFAULT_NOTE_NAMING,
  namedPitch,
  normalizeNoteSymbols,
  noteNameAliases,
  type NoteNaming,
} from "./noteNaming";

export type OctaveNotation = "scientific" | "traditional";

type NotePitch = Pick<Question, "letter" | "accidental" | "octave">;

function traditionalName(name: string, octave: number): string {
  const root = name.charAt(0);
  const suffix = name.slice(1);

  if (octave <= 2) {
    const prefix = octave === 0 ? "2" : octave === 1 ? "1" : "";
    return prefix + root.toUpperCase() + suffix;
  }

  return root.toLowerCase() + suffix + (octave === 3 ? "" : octave - 3);
}

/** C0 -> 2C, C1 -> 1C, C2 -> C, C3 -> c, C4 -> c1, ... C8 -> c5. */
export function formatTraditionalNote(
  note: NotePitch,
  naming: NoteNaming = DEFAULT_NOTE_NAMING,
): string {
  if (!Number.isInteger(note.octave) || note.octave < 0 || note.octave > 8) {
    throw new RangeError("Unsupported octave.");
  }

  return traditionalName(namedPitch(note, naming), note.octave);
}

/** Case-sensitive lookup: C and c represent different octaves. */
function createTraditionalAnswers(
  naming: NoteNaming,
): ReadonlyMap<string, string> {
  const answers = new Map<string, string>();

  for (const letter of LETTERS) {
    for (const accidental of ACCIDENTALS) {
      for (let octave = 0; octave <= 8; octave++) {
        const pitch = { letter, accidental, octave };
        const internal = noteName(pitch) + octave;

        for (const alias of noteNameAliases(pitch, naming)) {
          answers.set(traditionalName(alias, octave), internal);
        }
      }
    }
  }

  return answers;
}

const TRADITIONAL_ANSWERS = {
  croatian: createTraditionalAnswers("croatian"),
  international: createTraditionalAnswers("international"),
  solfege: createTraditionalAnswers("solfege"),
};

export function normalizeTraditionalNoteAnswer(
  raw: string,
  naming: NoteNaming = DEFAULT_NOTE_NAMING,
): string | null {
  const input = normalizeNoteSymbols(raw).trim().replace(/\s+/g, "");
  return TRADITIONAL_ANSWERS[naming].get(input) ?? null;
}
