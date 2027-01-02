import { useState } from "react";
import {
  KEY_SIGNATURE_LIMITS,
  type ExerciseMode,
  type KeySignatureLimit,
  type Settings,
} from "../domain/music";
import { enabledMixedModes } from "../domain/mixed";
import type { ModeProfiles } from "../domain/practice";
import type { Translate, TranslationKey } from "../i18n/translations";
import { MODE_LABELS } from "../i18n/practiceModes";
import MixedModeSelector from "./MixedModeSelector";

interface Props {
  settings: Settings;
  profiles: ModeProfiles;
  onChange: (settings: Settings) => void;
  onSourceChange: (settings: Settings) => void;
  onToggleEarTraining: (enabled: boolean) => void;
  t: Translate;
}

type FieldsProps = Pick<Props, "settings" | "onChange" | "t">;

const CLEF_LABELS: Record<Settings["clef"], TranslationKey> = {
  random: "clefRandom",
  "treble-bass": "clefTrebleBass",
  treble: "clefTreble",
  bass: "clefBass",
  alto: "clefAlto",
  tenor: "clefTenor",
};

const DIFFICULTY_LABELS: Record<Settings["difficulty"], TranslationKey> = {
  basic: "difficultyBasic",
  extended: "difficultyExtended",
  advanced: "difficultyAdvanced",
};

function usesDifficulty(mode: Settings["practiceMode"]) {
  return mode === "notes" || mode === "intervals" || mode === "chords";
}

function settingsSummary(settings: Settings, t: Translate): string {
  const mode = settings.practiceMode;
  const labels = mode === "mixed"
    ? enabledMixedModes(settings).map((source) => t(MODE_LABELS[source]))
    : [t(MODE_LABELS[mode]), t(CLEF_LABELS[settings.clef])];

  if (usesDifficulty(mode)) labels.push(t(DIFFICULTY_LABELS[settings.difficulty]));
  if (mode !== "keys" && settings.earTraining) labels.push(t("earTraining"));
  return labels.join(" · ");
}

function ExerciseFields({ settings, onChange, t }: FieldsProps) {
  const isIntervalMode = settings.practiceMode === "intervals";
  const isScaleMode = settings.practiceMode === "scales";
  const isChordMode = settings.practiceMode === "chords";
  const isKeyMode = settings.practiceMode === "keys";
  const isSolmizationMode = settings.practiceMode === "solmization";
  const usesKeySignatures =
    isKeyMode || isSolmizationMode || isScaleMode || settings.practiceMode === "modes";

  return (
    <>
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
          {Object.entries(CLEF_LABELS).map(([value, label]) => (
            <option key={value} value={value}>{t(label)}</option>
          ))}
        </select>
      </label>

      {usesDifficulty(settings.practiceMode) && (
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
            {Object.entries(DIFFICULTY_LABELS).map(([value, label]) => (
              <option key={value} value={value}>{t(label)}</option>
            ))}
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

      {usesKeySignatures && (
        <details className="advanced-settings">
          <summary>{t("advancedSettings")}</summary>
          <div className="settings-grid">
            {(["maxSharps", "maxFlats"] as const).map((field) => (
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
          </div>
        </details>
      )}
    </>
  );
}

function MixedSourceSettings({
  settings,
  profiles,
  onSourceChange,
  t,
}: Pick<Props, "settings" | "profiles" | "onSourceChange" | "t">) {
  const modes = enabledMixedModes(settings);
  const [selected, setSelected] = useState<ExerciseMode>(modes[0]);
  const source = modes.includes(selected) ? selected : modes[0];

  return (
    <details className="advanced-settings">
      <summary>{t("mixedConfigure")}</summary>
      <div className="settings-grid">
        <p className="settings-help">{t("mixedConfigureHelp")}</p>
        <label className="field">
          <span>{t("mixedConfigureMode")}</span>
          <select
            value={source}
            onChange={(event) => setSelected(event.target.value as ExerciseMode)}>
            {modes.map((mode) => (
              <option key={mode} value={mode}>{t(MODE_LABELS[mode])}</option>
            ))}
          </select>
        </label>
        <ExerciseFields
          key={source}
          settings={profiles[source].settings}
          onChange={onSourceChange}
          t={t}
        />
      </div>
    </details>
  );
}

export default function SettingsPanel({
  settings,
  profiles,
  onChange,
  onSourceChange,
  onToggleEarTraining,
  t,
}: Props) {
  const isMixed = settings.practiceMode === "mixed";

  return (
    <section className="panel">
      <div className="section-heading">
        <h2>{t("exerciseSettings")}</h2>
      </div>
      <p className="settings-summary">
        {settingsSummary(settings, t)}
      </p>
      <div className="settings-grid">
        {isMixed ? (
          <>
            <MixedModeSelector
              selected={settings.mixedModes}
              onChange={(mixedModes) => onChange({ ...settings, mixedModes })}
              t={t}
            />
            <MixedSourceSettings
              settings={settings}
              profiles={profiles}
              onSourceChange={onSourceChange}
              t={t}
            />
          </>
        ) : (
          <ExerciseFields key={settings.practiceMode} settings={settings} onChange={onChange} t={t} />
        )}

        {settings.practiceMode !== "keys" && (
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
