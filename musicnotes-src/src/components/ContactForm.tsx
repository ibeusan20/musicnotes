import { useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";

import type { Translate } from "../i18n/translations";

const CONTACT_ENDPOINT = "https://formspree.io/f/mnjobzrg";

type ContactStatus =
  | "contactSending"
  | "contactSuccess"
  | "contactError"
  | "contactEmpty"
  | null;

export default function ContactForm({ t }: { t: Translate }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [status, setStatus] = useState<ContactStatus>(null);

  const sending = status === "contactSending";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (sending) return;

    const form = event.currentTarget;
    const data = new FormData(form);

    const message = String(data.get("message") ?? "").trim();

    if (!message) {
      setStatus("contactEmpty");
      return;
    }

    data.set("message", message);

    setStatus("contactSending");

    try {
      const response = await fetch(form.action, {
        method: "POST",
        body: data,
        headers: { Accept: "application/json" },
      });

      if (!response.ok) {
        setStatus("contactError");
        return;
      }

      form.reset();
      setStatus("contactSuccess");
    } catch {
      setStatus("contactError");
    }
  }

  return (
    <>
      <button
        type="button"
        className="button primary"
        aria-haspopup="dialog"
        onClick={() => dialogRef.current?.showModal()}>
        {t("contactTitle")}
      </button>

      {createPortal(
        <dialog
          ref={dialogRef}
          className="contact-dialog"
          aria-labelledby="contact-title">
          <h2 id="contact-title">{t("contactTitle")}</h2>

          <form
            className="contact-form"
            action={CONTACT_ENDPOINT}
            method="POST"
            aria-busy={sending}
            onChange={() => !sending && setStatus(null)}
            onSubmit={handleSubmit}>
            <fieldset disabled={sending}>
              <label className="field">
                <span>{t("contactName")}</span>
                <input name="name" autoComplete="name" maxLength={100} />
              </label>

              <label className="field">
                <span>{t("contactEmail")}</span>
                <input
                  name="email"
                  type="email"
                  autoComplete="email"
                  maxLength={254}
                  required
                />
              </label>

              <label className="field">
                <span>{t("contactMessage")}</span>
                <textarea name="message" rows={5} maxLength={4000} required />
              </label>
            </fieldset>

            <input type="hidden" name="subject" value="MusicNotes – contact" />

            <p className="contact-notice">
              {t("contactNotice")}{" "}
              <a href="#privacy" onClick={() => dialogRef.current?.close()}>
                {t("contactPrivacy")}
              </a>
            </p>

            <p
              className={`contact-status ${status ?? ""}`}
              role="status">
              {status ? t(status) : ""}
            </p>

            <div className="contact-actions">
              <button
                type="button"
                className="button secondary"
                onClick={() => dialogRef.current?.close()}>
                {t("contactClose")}
              </button>

              <button type="submit" className="button primary" disabled={sending}>
                {t(sending ? "contactSending" : "contactSend")}
              </button>
            </div>
          </form>
        </dialog>,
        document.body,
      )}
    </>
  );
}
