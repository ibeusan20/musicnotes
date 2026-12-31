import {
  KEY_SIGNATURE_LIMITS,
  type KeySignatureLimit,
  type Settings,
} from "../domain/music";

import type { Translate } from "../i18n/translations";
import { usesNoteNaming, type NoteNaming } from "../domain/noteNaming";
import type { OctaveNotation } from "../domain/octaveNotation";
import MixedModeSelector from "./MixedModeSelector";

interface Props {
  settings: Settings;
  onChange: (settings: Settings) => void;
  onToggleEarTraining: (enabled: boolean) => void;
  t: Translate;
  octaveNotation: OctaveNotation;
  noteNaming: NoteNaming;
  onNoteNamingChange: (naming: NoteNaming) => void;
  onOctaveNotationChange: (notation: OctaveNotation) => void;
}

export default function SettingsPanel({
  settings,
  onChange,
  onToggleEarTraining,
  t,
  octaveNotation,
  noteNaming,
  onNoteNamingChange,
  onOctaveNotationChange,
}: Props) {
  const isIntervalMode = settings.practiceMode === "intervals";
  const isScaleMode = settings.practiceMode === "scales";
  const isChordMode = settings.practiceMode === "chords";
  const isKeyMode = settings.practiceMode === "keys";
  const isSolmizationMode = settings.practiceMode === "solmization";
  const isMixedMode = settings.practiceMode === "mixed";
  const usesKeySignatures =
    isKeyMode || isSolmizationMode || isScaleMode || settings.practiceMode === "modes";
  const showNoteNaming =
    settings.practiceMode === "mixed"
      ? settings.mixedModes.some(usesNoteNaming)
      : usesNoteNaming(settings.practiceMode);

  return (
    <section className="panel">
      <div className="section-heading">
        <h2>{t("settings")}</h2>
      </div>

      <div className="settings-grid">
        <label className="field">
          <span>{t("practiceMode")}</span>

          <select
            value={settings.practiceMode}
            onChange={(event) =>
              onChange({
                ...settings,
                practiceMode: event.target.value as Settings["practiceMode"],
              })
            }>
            <option value="mixed">{t("modeMixed")}</option>
            <option value="notes">{t("modeNotes")}</option>
            <option value="intervals">{t("modeIntervals")}</option>
            <option value="scales">{t("modeScales")}</option>
            <option value="modes">{t("modeModes")}</option>
            <option value="chords">{t("modeChords")}</option>
            <option value="keys">{t("modeKeys")}</option>
            <option value="solmization">{t("modeSolmization")}</option>
          </select>
        </label>

        {!isSolmizationMode && (
          <label className="field">
            <span>{t("octaveNotation")}</span>

            <select
              value={octaveNotation}
              onChange={(event) =>
                onOctaveNotationChange(event.target.value as OctaveNotation)
              }>
              <option value="scientific">{t("octaveScientific")}</option>

              <option value="traditional">{t("octaveTraditional")}</option>
            </select>
          </label>
        )}

        {showNoteNaming && (
          <label className="field">
            <span>{t("noteNaming")}</span>
            <select
              value={noteNaming}
              onChange={(event) =>
                onNoteNamingChange(event.target.value as NoteNaming)
              }>
              <option value="croatian">{t("noteNamingCroatian")}</option>
              <option value="international">
                {t("noteNamingInternational")}
              </option>
              <option value="solfege">{t("noteNamingSolfege")}</option>
            </select>
          </label>
        )}

        {!isMixedMode && (
          <label className="field">
            <span>{t("clef")}</span>

            <select
              value={settings.clef}
              onChange={(event) =>
                onChange({
                  ...settings,
                  clef: event.target.value as Settings["clef"],
                })
              }>
              <option value="random">{t("clefRandom")}</option>

              <option value="treble-bass">{t("clefTrebleBass")}</option>

              <option value="treble">{t("clefTreble")}</option>

              <option value="bass">{t("clefBass")}</option>

              <option value="alto">{t("clefAlto")}</option>

              <option value="tenor">{t("clefTenor")}</option>
            </select>
          </label>
        )}

        {settings.practiceMode !== "scales" &&
          settings.practiceMode !== "modes" &&
          settings.practiceMode !== "keys" &&
          !isSolmizationMode &&
          settings.practiceMode !== "mixed" && (
            <label className="field">
              <span>{t("difficulty")}</span>

              <select
                value={settings.difficulty}
                onChange={(event) =>
                  onChange({
                    ...settings,
                    difficulty: event.target.value as Settings["difficulty"],
                  })
                }>
                <option value="basic">{t("difficultyBasic")}</option>
                <option value="extended">{t("difficultyExtended")}</option>
                <option value="advanced">{t("difficultyAdvanced")}</option>
              </select>
            </label>
          )}

        {isIntervalMode && (
          <label className="field">
            <span>{t("intervalLevel")}</span>
            <select
              value={settings.intervalLevel}
              onChange={(event) =>
                onChange({
                  ...settings,
                  intervalLevel: event.target
                    .value as Settings["intervalLevel"],
                })
              }>
              <option value="common">{t("intervalCommon")}</option>
              <option value="all">{t("intervalAll")}</option>
            </select>
          </label>
        )}

        {isChordMode && (
          <label className="field">
            <span>{t("chordLevel")}</span>
            <select
              value={settings.chordLevel}
              onChange={(event) =>
                onChange({
                  ...settings,
                  chordLevel: event.target.value as Settings["chordLevel"],
                })
              }>
              <option value="basic">{t("chordBasic")}</option>
              <option value="triads">{t("chordTriads")}</option>
              <option value="sevenths">{t("chordSevenths")}</option>
              <option value="all">{t("chordAll")}</option>
            </select>
          </label>
        )}

        {(isKeyMode || isSolmizationMode) && (
          <label className="field">
            <span>{t("keyLevel")}</span>
            <select
              value={settings.keyLevel}
              onChange={(event) =>
                onChange({
                  ...settings,
                  keyLevel: event.target.value as Settings["keyLevel"],
                })
              }>
              <option value="major">{t("keyMajor")}</option>
              <option value="minor">{t(isSolmizationMode ? "solmizationMinor" : "keyMinor")}</option>
              <option value="mixed">
                {t(isSolmizationMode ? "scaleBasic" : "keyMixed")}
              </option>
            </select>
          </label>
        )}

        {isMixedMode && (
          <MixedModeSelector
            selected={settings.mixedModes}
            onChange={(mixedModes) =>
              onChange({
                ...settings,
                mixedModes,
              })
            }
            t={t}
          />
        )}

        {isScaleMode && (
          <label className="field">
            <span>{t("scaleLevel")}</span>
            <select
              value={settings.scaleLevel}
              onChange={(event) =>
                onChange({
                  ...settings,
                  scaleLevel: event.target.value as Settings["scaleLevel"],
                })
              }>
              <option value="basic">{t("scaleBasic")}</option>
              <option value="all">{t("scaleAll")}</option>
            </select>
          </label>
        )}

        {usesKeySignatures &&
          (["maxSharps", "maxFlats"] as const).map((field) => (
            <label className="field" key={field}>
              <span>{t(field)}</span>

              <select
                value={settings[field]}
                onChange={(event) =>
                  onChange({
                    ...settings,
                    [field]: Number(event.target.value) as KeySignatureLimit,
                  })
                }>
                {KEY_SIGNATURE_LIMITS.map((limit) => (
                  <option key={limit} value={limit}>
                    {limit}
                  </option>
                ))}
              </select>
            </label>
          ))}

        {settings.practiceMode === "notes" && (
          <>
            <label className="field">
              <span>{t("answerMode")}</span>
              <select
                value={settings.answerMode}
                onChange={(event) =>
                  onChange({
                    ...settings,
                    answerMode: event.target.value as Settings["answerMode"],
                  })
                }>
                <option value="letter">{t("answerLetter")}</option>
                <option value="letter-octave">{t("answerLetterOctave")}</option>
              </select>
            </label>

            <label className="field">
              <span>{t("accidentals")}</span>
              <select
                value={settings.accidentalLevel}
                onChange={(event) =>
                  onChange({
                    ...settings,
                    accidentalLevel: event.target
                      .value as Settings["accidentalLevel"],
                  })
                }>
                <option value="off">{t("accidentalOff")}</option>
                <option value="single">{t("accidentalSingle")}</option>
                <option value="double">{t("accidentalDouble")}</option>
              </select>
            </label>
          </>
        )}

        {!isKeyMode && (
          <label className="ear-training-switch">
            <input
              type="checkbox"
              role="switch"
              checked={settings.earTraining}
              onChange={(event) => onToggleEarTraining(event.target.checked)}
            />

            <span className="ear-training-switch__copy">
              <strong>{t("earTraining")}</strong>
              <small>{t("earTrainingHelp")}</small>
            </span>
          </label>
        )}
      </div>

      <p className="settings-help">{t("settingsHelp")}</p>
    </section>
  );
}
