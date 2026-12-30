import { useEffect, useLayoutEffect, useState } from "react";
import { translations, type Translate } from "../i18n/translations";
import {
  loadUiPreferences,
  resolveTheme,
  saveUiPreferences,
} from "../lib/uiPreferences";

export function useUiPreferences() {
  const [ui, setUi] = useState(loadUiPreferences);
  const t: Translate = (key) => translations[ui.language][key];

  // Persist UI settings and update document language.
  useEffect(() => {
    saveUiPreferences(ui);

    document.documentElement.lang = ui.language;
    document.title = translations[ui.language].documentTitle;
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute("content", translations[ui.language].documentDescription);
  }, [ui]);

  // Apply the selected theme and follow OS changes.
  useLayoutEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");

    const applyTheme = () => {
      const theme = resolveTheme(ui.theme, media.matches);

      document.documentElement.dataset.theme = theme;

      document
        .querySelector('meta[name="theme-color"]')
        ?.setAttribute("content", theme === "dark" ? "#0b1220" : "#f5f7fb");
    };

    applyTheme();

    media.addEventListener("change", applyTheme);

    return () => {
      media.removeEventListener("change", applyTheme);
    };
  }, [ui.theme]);

  return { ui, setUi, t };
}
