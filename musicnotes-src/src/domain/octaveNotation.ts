import { ACCIDENTALS, LETTERS, noteName, type Question } from "./music";

export type OctaveNotation = "scientific" | "traditional";

type NotePitch = Pick<Question, "letter" | "accidental" | "octave">;

/**
 * Format a pitch using Croatian note names and
 * the traditional octave notation from issue #16.
 *
 * C0 -> 2C
 * C1 -> 1C
 * C2 -> C
 * C3 -> c
 * C4 -> c1
 * ...
 * C8 -> c5
 */
export function formatTraditionalNote(note: NotePitch): string {
  if (!Number.isInteger(note.octave) || note.octave < 0 || note.octave > 8) {
    throw new RangeError("Unsupported octave.");
  }

  const name = noteName(note);

  if (note.octave <= 2) {
    const upper = name.charAt(0).toUpperCase() + name.slice(1);

    const prefix = note.octave === 0 ? "2" : note.octave === 1 ? "1" : "";

    return `${prefix}${upper}`;
  }

  if (note.octave === 3) {
    return name;
  }

  return `${name}${note.octave - 3}`;
}

/**
 * Map every valid traditional spelling to the existing
 * internal scientific answer representation.
 *
 * The map is deliberately case-sensitive:
 * C and c represent different octaves.
 */
const TRADITIONAL_ANSWERS = new Map<string, string>();

for (const letter of LETTERS) {
  for (const accidental of ACCIDENTALS) {
    for (let octave = 0; octave <= 8; octave++) {
      const pitch = { letter, accidental, octave };

      const traditional = formatTraditionalNote(pitch);
      const internal = `${noteName(pitch)}${octave}`;

      TRADITIONAL_ANSWERS.set(traditional, internal);

      // Croatian/German B is an alias for H-flat.
      // Keep uppercase/lowercase octave distinctions.
      if (letter === "B" && accidental === "flat") {
        const alias = traditional.replace(/Hes|hes/, (name) =>
          name === "Hes" ? "B" : "b",
        );

        TRADITIONAL_ANSWERS.set(alias, internal);
      }
    }
  }
}

/**
 * Returns the canonical internal note name and octave,
 * or null for an invalid traditional spelling.
 */
export function normalizeTraditionalNoteAnswer(raw: string): string | null {
  const input = raw.trim().replace(/\s+/g, "");

  return TRADITIONAL_ANSWERS.get(input) ?? null;
}
