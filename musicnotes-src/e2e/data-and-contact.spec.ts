import { test, expect, openApp, expectAllTimeAttempts, openView } from "./fixtures";

test("exports a backup, clears statistics and restores the downloaded file", async ({
  page,
}, testInfo) => {
  await openApp(page, true);
  await page.getByRole("button", { name: "I don't know" }).click();
  await expectAllTimeAttempts(page, "1");

  await openView(page, "Application settings");
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export data" }).click();
  const download = await downloadPromise;
  const file = testInfo.outputPath("backup.json");
  await download.saveAs(file);
  expect(download.suggestedFilename()).toMatch(/^musicnotes-backup-.*\.json$/);

  page.once("dialog", (dialog) => dialog.accept());
  await page
    .getByRole("button", { name: "Clear this mode's statistics and mistakes" })
    .click();
  await expectAllTimeAttempts(page, "0");

  page.once("dialog", (dialog) => dialog.accept());
  await page.getByLabel("Import JSON file").setInputFiles(file);
  await expect(page.getByText("Data imported successfully.")).toBeVisible();
  await expectAllTimeAttempts(page, "1");
});

test("submits a contact form with a mocked response and opens the privacy policy", async ({
  page,
}) => {
  await openApp(page);
  let requests = 0;

  await page.route("https://formspree.io/f/mnjobzrg", async (route) => {
    requests++;
    expect(route.request().method()).toBe("POST");
    expect(route.request().postData()).toContain("E2E test message");

    await route.fulfill({
      status: requests === 1 ? 503 : 200,
      headers: { "Access-Control-Allow-Origin": "*" },
      json: requests === 1 ? { error: "Unavailable" } : { ok: true },
    });
  });

  const feedback = page.getByRole("contentinfo").getByRole("button", {
    name: "Feedback / contact",
  });
  await feedback.focus();
  await feedback.press("Enter");
  const contact = page.getByRole("dialog", { name: "Feedback / contact" });

  await expect(contact).toBeVisible();
  await contact.getByLabel("Email", { exact: true }).fill("test@example.com");
  await contact.getByLabel("Message", { exact: true }).fill("E2E test message");
  await contact.getByRole("button", { name: "Send", exact: true }).click();
  await expect(contact.getByRole("status")).toContainText("Sending failed.");
  await expect(contact.getByLabel("Message", { exact: true })).toHaveValue(
    "E2E test message",
  );

  await contact.getByRole("button", { name: "Send", exact: true }).click();
  await expect(contact.getByRole("status")).toHaveText(
    "Your message has been sent. Thank you!",
  );
  expect(requests).toBe(2);

  await contact.getByRole("link", { name: "Privacy policy" }).click();
  await expect(contact).toBeHidden();
  const privacy = page.getByRole("dialog", { name: "Privacy policy" });
  await expect(privacy).toBeVisible();
  await expect(page).toHaveURL(/#privacy$/);

  await page.keyboard.press("Escape");
  await expect(privacy).toBeHidden();
  await expect(page).not.toHaveURL(/#privacy$/);
});
