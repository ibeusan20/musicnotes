import {
  LEGACY_STORAGE_KEY,
  STORAGE_KEY,
} from "./storage";

import { UI_STORAGE_KEY } from "./uiPreferences";

export function clearSavedMusicNotesData(): boolean {
  let success = true;

  for (const key of [
    LEGACY_STORAGE_KEY,
    STORAGE_KEY,
    UI_STORAGE_KEY,
  ]) {
    try {
      localStorage.removeItem(key);
    } catch {
      success = false;
    }
  }

  return success;
}