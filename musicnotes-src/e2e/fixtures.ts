import { test as base, expect, type Page } from "@playwright/test";

export const test = base.extend({
  page: async ({ page, baseURL }, use) => {
    if (!baseURL) throw new Error("Missing test baseURL");
    const origin = new URL(baseURL).origin;
    const errors: string[] = [];

    page.on("pageerror", (error) => errors.push(error.message));

    // No requests to the live website or external providers.
    // Individual tests can register a later route with a mocked response.
    await page.route("**/*", (route) =>
      new URL(route.request().url()).origin === origin
        ? route.continue()
        : route.abort(),
    );

    await use(page);

    expect(errors).toEqual([]);
  },
});

export { expect };

/** Known random choices for beginner treble notes (E, F, E, F...). */
export async function openApp(page: Page, fixedNotes = false) {
  await page.addInitScript((fixed) => {
    let state = 0x9e3779b9;
    Math.random = fixed
      ? () => 0
      : () => {
          state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
          return state / 2 ** 32;
        };
  }, fixedNotes);

  await page.goto("./");

  await expect(
    page.getByRole("heading", {
      level: 1,
      name: /^MusicNotes /,
    }),
  ).toBeVisible();
  await useEnglish(page);
}

export async function useEnglish(page: Page) {
  const language = header(page).getByRole("combobox", { name: /^(Jezik|Language)$/ });
  await language.selectOption("en");
}

export function header(page: Page) {
  return page.getByRole("banner");
}

export function answer(page: Page) {
  return page.getByRole("textbox", { name: "Your answer" });
}

export function staff(page: Page) {
  return page.getByRole("img", { name: /^Music staff\. Clef:/ });
}

export async function openView(page: Page, name: string) {
  await page.getByRole("navigation").getByRole("button", { name, exact: true }).click();
}

export async function expectAllTimeAttempts(page: Page, value: string) {
  const active = await page.getByRole("navigation").locator('[aria-current="page"]').innerText();
  await openView(page, "Progress");
  await expect(page
    .getByRole("heading", { name: "All-time statistics" })
    .locator("..")
    .getByText("Total", { exact: true })
    .locator("..")
    .locator("strong")).toHaveText(value);
  await openView(page, active);
}
