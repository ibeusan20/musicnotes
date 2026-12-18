import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import type { Language } from "../i18n/translations";

import { privacyCopy, PRIVACY_UPDATED } from "../i18n/privacy";

import { clearSavedMusicNotesData } from "../lib/localData";

interface Props {
  language: Language;
  onReset: () => void;
}

const PRIVACY_HASH = "#privacy";

function clearPrivacyHash() {
  if (window.location.hash === PRIVACY_HASH) {
    window.history.replaceState(
      window.history.state,
      "",
      window.location.pathname + window.location.search,
    );
  }
}

export default function PrivacyPolicy({ language, onReset }: Props) {
  const copy = privacyCopy[language];

  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  const [clearError, setClearError] = useState(false);

  useEffect(() => {
    function syncHash() {
      const dialog = dialogRef.current;

      if (!dialog) return;

      if (window.location.hash === PRIVACY_HASH) {
        if (!dialog.open) {
          dialog.showModal();

          if (contentRef.current) {
            contentRef.current.scrollTop = 0;
          }

          titleRef.current?.focus({
            preventScroll: true,
          });
        }
      } else if (dialog.open) {
        dialog.close();
      }
    }

    syncHash();

    window.addEventListener("hashchange", syncHash);

    return () => window.removeEventListener("hashchange", syncHash);
  }, []);

  function handleClose() {
    if (!dialogRef.current?.open) {
      clearPrivacyHash();
      setClearError(false);
    }
  }

  function handleClear() {
    if (!window.confirm(copy.clearConfirm)) return;

    if (!clearSavedMusicNotesData()) {
      setClearError(true);
      return;
    }

    clearPrivacyHash();

    dialogRef.current?.close();

    onReset();
  }

  return (
    <>
      <a className="privacy-link" href={PRIVACY_HASH} aria-haspopup="dialog">
        {copy.title}
      </a>

      {createPortal(
        <dialog
          ref={dialogRef}
          className="privacy-dialog"
          aria-labelledby="privacy-title"
          onClose={handleClose}
          lang={language}>
          <header className="privacy-header">
            <h2 id="privacy-title" ref={titleRef} tabIndex={-1}>
              {copy.title}
            </h2>

            <button
              type="button"
              className="privacy-close"
              aria-label={copy.close}
              onClick={() => dialogRef.current?.close()}>
              <span aria-hidden="true">×</span>
            </button>
          </header>

          <div ref={contentRef} className="privacy-content">
            <p className="privacy-date">
              <time dateTime={PRIVACY_UPDATED}>{copy.updated}</time>
            </p>

            {copy.sections.map((section) => (
              <section key={section.title}>
                <h3>{section.title}</h3>

                {section.paragraphs.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}

                {section.links && (
                  <ul>
                    {section.links.map((link) => (
                      <li key={link.href}>
                        <a
                          href={link.href}
                          target="_blank"
                          rel="noopener noreferrer">
                          {link.label}
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>

          <footer className="privacy-actions">
            {clearError && <p role="alert">{copy.clearError}</p>}

            <button
              type="button"
              className="button danger"
              onClick={handleClear}>
              {copy.clear}
            </button>

            <button
              type="button"
              className="button secondary"
              onClick={() => dialogRef.current?.close()}>
              {copy.close}
            </button>
          </footer>
        </dialog>,

        document.body,
      )}
    </>
  );
}
