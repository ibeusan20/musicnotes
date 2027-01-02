import type { IntervalNotation } from "../domain/intervals";
import type { NoteNaming } from "../domain/noteNaming";
import type { OctaveNotation } from "../domain/octaveNotation";
import type { Translate } from "../i18n/translations";
import type { UiPreferences } from "../lib/uiPreferences";

interface Props {
  ui: UiPreferences;
  onNoteNamingChange: (value: NoteNaming) => void;
  onOctaveNotationChange: (value: OctaveNotation) => void;
  onIntervalNotationChange: (value: IntervalNotation | undefined) => void;
  t: Translate;
}

export default function GlobalPreferencesPanel({
  ui,
  onNoteNamingChange,
  onOctaveNotationChange,
  onIntervalNotationChange,
  t,
}: Props) {
  return (
    <section className="panel">
      <div className="section-heading">
        <h2>{t("globalPreferences")}</h2>
      </div>
      <div className="settings-grid">
        <label className="field">
          <span>{t("noteNaming")}</span>
          <select
            value={ui.noteNaming}
            onChange={(event) => onNoteNamingChange(event.target.value as NoteNaming)}>
            <option value="croatian">{t("noteNamingCroatian")}</option>
            <option value="international">{t("noteNamingInternational")}</option>
            <option value="solfege">{t("noteNamingSolfege")}</option>
          </select>
        </label>
        <label className="field">
          <span>{t("octaveNotation")}</span>
          <select
            value={ui.octaveNotation}
            onChange={(event) => onOctaveNotationChange(event.target.value as OctaveNotation)}>
            <option value="traditional">{t("octaveTraditional")}</option>
            <option value="scientific">{t("octaveScientific")}</option>
          </select>
        </label>
        <label className="field">
          <span>{t("intervalNotation")}</span>
          <select
            value={ui.intervalNotation ?? "language"}
            onChange={(event) => onIntervalNotationChange(
              event.target.value === "language"
                ? undefined
                : event.target.value as IntervalNotation,
            )}>
            <option value="language">{t("intervalNotationLanguage")}</option>
            <option value="croatian">{t("intervalNotationCroatian")}</option>
            <option value="international">{t("intervalNotationInternational")}</option>
          </select>
        </label>
      </div>
      <p className="settings-help">{t("globalPreferencesHelp")}</p>
    </section>
  );
}
