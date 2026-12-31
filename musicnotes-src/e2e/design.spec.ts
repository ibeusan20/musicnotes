import { test, expect, openApp, header } from "./fixtures";
import { translations } from "../src/i18n/translations";
import { privacyCopy } from "../src/i18n/privacy";

for (const language of ["hr", "en"] as const) {
  for (const theme of ["light", "dark"] as const) {
    test(`keeps controls and feedback accessible in ${language}/${theme}`, async ({
      page,
    }) => {
      await openApp(page);
      const copy = translations[language];

      await header(page).getByRole("combobox", {
        name: translations.en.language,
        exact: true,
      }).selectOption(language);
      await header(page).getByRole("combobox", {
        name: copy.appearance,
        exact: true,
      }).selectOption(theme);
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);

      for (const width of [1440, 1024, 390, 320]) {
        await page.setViewportSize({ width, height: 900 });

        const feedback = page.getByRole("contentinfo").getByRole("button", {
          name: copy.contactTitle,
        });
        const privacy = page.getByRole("contentinfo").getByRole("link", {
          name: privacyCopy[language].title,
        });

        await expect(feedback).toBeVisible();
        await expect(privacy).toBeVisible();

        const buttonBox = (await feedback.boundingBox())!;
        const privacyBox = (await privacy.boundingBox())!;
        expect(buttonBox.height).toBeGreaterThanOrEqual(44);
        expect(buttonBox.y + buttonBox.height).toBeLessThan(privacyBox.y);

        const dimensions = await page.evaluate(() => ({
          content: document.documentElement.scrollWidth,
          viewport: document.documentElement.clientWidth,
        }));
        expect(dimensions.content).toBeLessThanOrEqual(dimensions.viewport);

        const select = header(page).getByRole("combobox", {
          name: copy.practiceMode,
          exact: true,
        });
        const labelFont = await select.locator("..").locator("span").evaluate(
          (element) => getComputedStyle(element).fontSize,
        );
        const fieldFont = await page.locator(".settings-grid .field > span").first()
          .evaluate((element) => getComputedStyle(element).fontSize);
        expect(labelFont).toBe(fieldFont);
        expect((await select.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      }
    });
  }
}
