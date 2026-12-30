import { noteName, type ExerciseMode, type Question } from "./music";

export type NoteNaming = "croatian" | "international";

export const DEFAULT_NOTE_NAMING: NoteNaming = "croatian";

export function isNoteNaming(value: unknown): value is NoteNaming {
  return value === "croatian" || value === "international";
}

/** Only these exercises require a note or tonic name in the answer. */
export function usesNoteNaming(mode: ExerciseMode): boolean {
  return (
    mode === "notes" || mode === "scales" || mode === "modes" || mode === "keys"
  );
}

type NotePitch = Pick<Question, "letter" | "accidental">;

const INTERNATIONAL_SUFFIXES: Record<Question["accidental"], string> = {
  none: "",
  natural: "",
  sharp: "#",
  flat: "b",
  "double-sharp": "##",
  "double-flat": "bb",
};

/** Format the same spelled pitch in either system, without changing its identity. */
export function namedPitch(
  pitch: NotePitch,
  naming: NoteNaming = DEFAULT_NOTE_NAMING,
): string {
  return naming === "croatian"
    ? noteName(pitch)
    : pitch.letter + INTERNATIONAL_SUFFIXES[pitch.accidental];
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
  const name = namedPitch(pitch, naming);

  if (naming === "croatian") {
    return pitch.letter === "B" && pitch.accidental === "flat"
      ? [name, "b"]
      : [name];
  }

  switch (pitch.accidental) {
    case "none":
    case "natural":
      return [name, name + "n"];
    case "double-sharp":
      return [name, pitch.letter + "x", pitch.letter + "X"];
    default:
      return [name];
  }
}
