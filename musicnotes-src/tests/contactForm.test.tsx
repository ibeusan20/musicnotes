// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ContactForm from "../src/components/ContactForm";
import { translations, type Language } from "../src/i18n/translations";

import { mockDialog } from "./helpers/dialog";

const copy = translations.hr;

function openForm(language: Language = "hr") {
  const t = translations[language];

  render(<ContactForm t={(key) => t[key]} />);
  fireEvent.click(screen.getByRole("button", { name: t.contactTitle }));

  return screen.getByRole("dialog", { name: t.contactTitle });
}

function fillForm() {
  fireEvent.change(screen.getByLabelText(copy.contactEmail), {
    target: { value: "test@example.com" },
  });
  fireEvent.change(screen.getByLabelText(copy.contactMessage), {
    target: { value: "Test message" },
  });
}

function submit() {
  fireEvent.click(screen.getByRole("button", { name: copy.contactSend }));
}

describe("Contact form", () => {
  let restoreDialog: () => void;

  beforeEach(() => {
    restoreDialog = mockDialog();
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    cleanup();
    restoreDialog();
    vi.unstubAllGlobals();
  });

  it("opens and closes the localized dialog without sending a request", () => {
    openForm("en");

    expect(screen.getByLabelText(translations.en.contactEmail)).toBeTruthy();
    fireEvent.click(
      screen.getByRole("button", { name: translations.en.contactClose }),
    );

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("requires an email and message, but not a name", () => {
    openForm();

    expect(
      (screen.getByLabelText(copy.contactName) as HTMLInputElement).required,
    ).toBe(false);
    expect(
      (screen.getByLabelText(copy.contactEmail) as HTMLInputElement).required,
    ).toBe(true);
    expect(
      (screen.getByLabelText(copy.contactMessage) as HTMLTextAreaElement)
        .required,
    ).toBe(true);
  });

  it("does not submit an invalid email address", () => {
    openForm();
    fillForm();
    fireEvent.change(screen.getByLabelText(copy.contactEmail), {
      target: { value: "invalid" },
    });

    submit();

    expect(fetch).not.toHaveBeenCalled();
  });

  it("rejects a whitespace-only message", () => {
    openForm();
    fillForm();
    fireEvent.change(screen.getByLabelText(copy.contactMessage), {
      target: { value: "   " },
    });

    submit();

    expect(screen.getByRole("status").textContent).toBe(copy.contactEmpty);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("sends only contact details, prevents duplicate submission and clears the form on success", async () => {
    let finish!: (response: { ok: boolean }) => void;
    vi.mocked(fetch).mockImplementation(
      () =>
        new Promise((resolve) => {
          finish = (response) => resolve(response as Response);
        }),
    );

    openForm();
    fillForm();
    submit();

    const sendButton = screen.getByRole("button", {
      name: copy.contactSending,
    }) as HTMLButtonElement;
    expect(sendButton.disabled).toBe(true);
    fireEvent.click(sendButton);
    expect(fetch).toHaveBeenCalledTimes(1);

    const [url, options] = vi.mocked(fetch).mock.calls[0];
    expect(url).toBe("https://formspree.io/f/mnjobzrg");
    expect(options?.method).toBe("POST");
    expect(options?.headers).toEqual({ Accept: "application/json" });
    expect(Object.fromEntries(options?.body as FormData)).toEqual({
      name: "",
      email: "test@example.com",
      message: "Test message",
      subject: "MusicNotes – contact",
    });

    finish({ ok: true });

    await waitFor(() => {
      expect(screen.getByRole("status").textContent).toBe(copy.contactSuccess);
      expect(
        (screen.getByLabelText(copy.contactEmail) as HTMLInputElement).value,
      ).toBe("");
      expect(
        (screen.getByLabelText(copy.contactMessage) as HTMLTextAreaElement)
          .value,
      ).toBe("");
    });
  });

  it.each(["http", "network"])(
    "retains the message after a %s error and allows retry",
    async (failure) => {
      if (failure === "http") {
        vi.mocked(fetch).mockResolvedValue({ ok: false } as Response);
      } else {
        vi.mocked(fetch).mockRejectedValue(new Error("Offline"));
      }

      openForm();
      fillForm();
      submit();

      await waitFor(() => {
        expect(screen.getByRole("status").textContent).toBe(copy.contactError);
        expect(
          (
            screen.getByRole("button", {
              name: copy.contactSend,
            }) as HTMLButtonElement
          ).disabled,
        ).toBe(false);
      });

      expect(
        (screen.getByLabelText(copy.contactMessage) as HTMLTextAreaElement)
          .value,
      ).toBe("Test message");
      expect(
        (screen.getByLabelText(copy.contactEmail) as HTMLInputElement).value,
      ).toBe("test@example.com");

      vi.mocked(fetch).mockResolvedValue({ ok: true } as Response);
      submit();

      await waitFor(() => {
        expect(screen.getByRole("status").textContent).toBe(
          copy.contactSuccess,
        );
      });

      expect(fetch).toHaveBeenCalledTimes(2);
    },
  );
});
