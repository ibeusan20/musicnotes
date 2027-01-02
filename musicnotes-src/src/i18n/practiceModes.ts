import type { PracticeMode } from "../domain/music";
import type { TranslationKey } from "./translations";

export const MODE_LABELS: Record<PracticeMode, TranslationKey> = {
  notes: "modeNotesShort",
  intervals: "modeIntervalsShort",
  scales: "modeScalesShort",
  modes: "modeModesShort",
  chords: "modeChordsShort",
  keys: "modeKeysShort",
  solmization: "modeSolmizationShort",
  mixed: "modeMixedShort",
};
