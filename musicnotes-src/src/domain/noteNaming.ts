import {
  noteName,
  type ExerciseMode,
  type Letter,
  type Question,
} from "./music";

export type NoteNaming = "croatian" | "international" | "solfege";

export const DEFAULT_NOTE_NAMING: NoteNaming = "croatian";

export function isNoteNaming(value: unknown): value is NoteNaming {
  return (
    value === "croatian" || value === "international" || value === "solfege"
  );
}

/** Only these exercises require a note or tonic name in the answer. */
export function usesNoteNaming(mode: ExerciseMode): boolean {
  return (
    mode === "notes" || mode === "scales" || mode === "modes" || mode === "keys"
  );
}

type NotePitch = Pick<Question, "letter" | "accidental">;

const SYMBOL_SUFFIXES: Record<Question["accidental"], string> = {
  none: "",
  natural: "",
  sharp: "#",
  flat: "b",
  "double-sharp": "##",
  "double-flat": "bb",
};

// Fixed-do: each syllable always represents the same letter, regardless of key.
const SOLFEGE_NAMES: Record<Letter, readonly string[]> = {
  C: ["do"],
  D: ["re"],
  E: ["mi"],
  F: ["fa"],
  G: ["sol", "so"],
  A: ["la"],
  B: ["si", "ti"],
};

/** Format the same spelled pitch in any system, without changing its identity. */
export function namedPitch(
  pitch: NotePitch,
  naming: NoteNaming = DEFAULT_NOTE_NAMING,
): string {
  if (naming === "croatian") return noteName(pitch);

  const root =
    naming === "solfege" ? SOLFEGE_NAMES[pitch.letter][0] : pitch.letter;

  return root + SYMBOL_SUFFIXES[pitch.accidental];
}

/** Normalize symbols before lookup; never discard an accidental. */
export function normalizeNoteSymbols(value: string): string {
  return value
    .replaceAll("♯", "#")
    .replaceAll("♭", "b")
    .replaceAll("♮", "n")
    .replaceAll("𝄪", "##")
    .replaceAll("𝄫", "bb");
}

/** All accepted names for a spelling. The first is its standard name. */
export function noteNameAliases(
  pitch: NotePitch,
  naming: NoteNaming,
): string[] {
  if (naming === "croatian") {
    const name = noteName(pitch);
    return pitch.letter === "B" && pitch.accidental === "flat"
      ? [name, "b"]
      : [name];
  }

  const roots =
    naming === "solfege" ? SOLFEGE_NAMES[pitch.letter] : [pitch.letter];

  return roots.flatMap((root) => {
    const name = root + SYMBOL_SUFFIXES[pitch.accidental];

    switch (pitch.accidental) {
      case "none":
      case "natural":
        return [name, root + "n"];
      case "double-sharp":
        return [name, root + "x", root + "X"];
      default:
        return [name];
    }
  });
}
