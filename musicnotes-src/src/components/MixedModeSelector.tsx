import { EXERCISE_MODES, type ExerciseMode } from "../domain/music";

import type { Translate, TranslationKey } from "../i18n/translations";

interface Props {
  selected: readonly ExerciseMode[];
  onChange: (modes: ExerciseMode[]) => void;
  t: Translate;
}

const MODE_LABELS: Record<ExerciseMode, TranslationKey> = {
  notes: "modeNotesShort",
  intervals: "modeIntervalsShort",
  scales: "modeScalesShort",
  modes: "modeModesShort",
  chords: "modeChordsShort",
  keys: "modeKeysShort",
  solmization: "modeSolmizationShort",
};

export default function MixedModeSelector({ selected, onChange, t }: Props) {
  function toggle(mode: ExerciseMode, enabled: boolean) {
    const next = EXERCISE_MODES.filter((item) =>
      enabled
        ? item === mode || selected.includes(item)
        : item !== mode && selected.includes(item),
    );

    // Mixed practice must always contain at least one mode.
    if (next.length > 0) {
      onChange(next);
    }
  }

  return (
    <fieldset className="mixed-mode-selector">
      <legend>{t("mixedModesLabel")}</legend>

      <div className="mixed-mode-options">
        {EXERCISE_MODES.map((mode) => {
          const checked = selected.includes(mode);

          return (
            <label key={mode} className="mixed-mode-option">
              <input
                type="checkbox"
                checked={checked}
                disabled={checked && selected.length === 1}
                onChange={(event) => toggle(mode, event.target.checked)}
              />

              <span>{t(MODE_LABELS[mode])}</span>
            </label>
          );
        })}
      </div>

      <p className="mixed-mode-help">{t("mixedModesHelp")}</p>
    </fieldset>
  );
}
