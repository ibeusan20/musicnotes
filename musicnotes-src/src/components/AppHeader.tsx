import type { Settings } from "../domain/music";
import type { Language, Translate } from "../i18n/translations";
import type { ThemeSetting, UiPreferences } from "../lib/uiPreferences";
import brandIcon from "../assets/branding/icon-192.png";

interface Props {
  settings: Settings;
  examLocked: boolean;
  ui: UiPreferences;
  version: string;
  onSettingsChange: (settings: Settings) => void;
  onLanguageChange: (language: Language) => void;
  onThemeChange: (theme: ThemeSetting) => void;
  t: Translate;
}

export default function AppHeader({
  settings,
  examLocked,
  ui,
  version,
  onSettingsChange,
  onLanguageChange,
  onThemeChange,
  t,
}: Props) {
  return (
    <header className="app-header">
      <div className="header-intro">
        <a className="home-link" href="/">
          {t("back")}
        </a>

        <h1>
          <img
            className="brand-icon"
            src={brandIcon}
            alt=""
            width={40}
            height={40}
          />
          MusicNotes {version}
        </h1>
        {/* <p>{t("subtitle")}</p> */}
      </div>

      <div className="header-controls">
        <label className="header-control mode-control">
          <span>{t("practiceMode")}</span>

          <select
            value={settings.practiceMode}
            disabled={examLocked}
            onChange={(event) =>
              onSettingsChange({
                ...settings,
                practiceMode: event.target.value as Settings["practiceMode"],
              })
            }>
            <option value="notes">{t("modeNotesShort")}</option>
            <option value="intervals">{t("modeIntervalsShort")}</option>
            <option value="scales">{t("modeScalesShort")}</option>
            <option value="modes">{t("modeModesShort")}</option>
            <option value="chords">{t("modeChordsShort")}</option>
            <option value="keys">{t("modeKeysShort")}</option>
            <option value="solmization">{t("modeSolmizationShort")}</option>
            <option value="mixed">{t("modeMixedShort")}</option>
          </select>
        </label>

        <label className="header-control header-control-compact">
          <span>{t("language")}</span>

          <select
            value={ui.language}
            onChange={(event) =>
              onLanguageChange(event.target.value as Language)
            }>
            <option value="hr">Hrvatski</option>
            <option value="en">English</option>
          </select>
        </label>

        <label className="header-control header-control-compact">
          <span>{t("appearance")}</span>

          <select
            value={ui.theme}
            onChange={(event) =>
              onThemeChange(event.target.value as ThemeSetting)
            }>
            <option value="system">{t("themeSystem")}</option>
            <option value="light">{t("themeLight")}</option>
            <option value="dark">{t("themeDark")}</option>
          </select>
        </label>
      </div>
    </header>
  );
}
