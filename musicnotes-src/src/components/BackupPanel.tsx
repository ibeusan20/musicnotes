import { useEffect, useId, useRef, type ChangeEvent } from "react";
import type { StoredData } from "../lib/storage";
import type { UiPreferences } from "../lib/uiPreferences";

import {
  MAX_BACKUP_SIZE,
  parseBackupJson,
  serializeBackup,
  type ParsedBackup,
} from "../lib/backup";

import type { Translate, TranslationKey } from "../i18n/translations";

interface Props {
  data: StoredData;
  ui: UiPreferences;
  onImport: (backup: ParsedBackup) => void;
  status: TranslationKey | null;
  onStatusChange: (status: TranslationKey | null) => void;
  t: Translate;
}

export default function BackupPanel({
  data,
  ui,
  onImport,
  status,
  onStatusChange,
  t,
}: Props) {
  const importId = useId();
  const importGeneration = useRef(0);

  // A file read must not complete after leaving this view.
  useEffect(() => {
    return () => {
      importGeneration.current++;
    };
  }, []);

  function handleExport() {
    const json = serializeBackup(data, ui);
    const blob = new Blob([json], {
      type: "application/json;charset=utf-8",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `musicnotes-backup-${new Date().toISOString().slice(0, 10)}.json`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    // Keep the object URL alive until the browser starts downloading.
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
    onStatusChange(null);
  }

  async function handleImport(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    // Allow selecting the same file again.
    event.target.value = "";

    if (!file) return;

    const generation = ++importGeneration.current;
    onStatusChange(null);

    if (file.size > MAX_BACKUP_SIZE) {
      onStatusChange("backupTooLarge");
      return;
    }

    let parsed: ParsedBackup;

    try {
      parsed = parseBackupJson(await file.text());
    } catch {
      if (generation !== importGeneration.current) return;
      onStatusChange("backupInvalid");
      return;
    }

    if (generation !== importGeneration.current) return;

    if (!window.confirm(t("backupReplaceConfirm"))) {
      return;
    }

    try {
      onImport(parsed);
      onStatusChange("backupImported");
    } catch {
      onStatusChange("backupStorageError");
    }
  }

  return (
    <section className="panel backup-panel">
      <div className="section-heading">
        <h2>{t("backupTitle")}</h2>
      </div>

      <p className="settings-help">{t("backupHelp")}</p>

      <div className="backup-actions">
        <button
          type="button"
          className="button secondary"
          onClick={handleExport}>
          {t("backupExport")}
        </button>

        <div className="field">
          <label htmlFor={importId}>{t("backupImport")}</label>

          <div className="backup-file-picker">
            <div className="backup-file-trigger">
              <input
                id={importId}
                type="file"
                accept=".json,application/json"
                onChange={(event) => {
                  void handleImport(event);
                }}
              />
              <span className="button secondary" aria-hidden="true">
                {t("backupChooseFile")}
              </span>
            </div>
            <span className="backup-file-status" aria-hidden="true">
              {t("backupNoFile")}
            </span>
          </div>
        </div>
      </div>

      {status && (
        <p className="backup-status" role="status" aria-live="polite">
          {t(status)}
        </p>
      )}
    </section>
  );
}
