import { test, expect, openApp, answer, expectAllTimeAttempts, openView } from "./fixtures";

test("completes and reviews a ten-question online exam without changing practice totals", async ({
  page,
}) => {
  await openApp(page, true);
  await openView(page, "Exams");

  await page
    .getByRole("combobox", { name: "Number of questions" })
    .selectOption("10");
  await page.getByRole("button", { name: "Start exam" }).click();
  await expect(page.getByRole("button", { name: "I don't know" })).toBeHidden();

  for (let index = 0; index < 10; index++) {
    await expect(
      page.getByText(`Question: ${index + 1} / 10`, { exact: true }),
    ).toBeVisible();
    await answer(page).fill(index % 2 === 0 ? "E" : "F");
    await page.getByRole("button", { name: "Submit answer" }).click();
  }

  await expect(
    page.getByRole("heading", { name: "Exam results" }),
  ).toBeVisible();
  await expect(page.getByText("100%", { exact: true })).toBeVisible();

  const review = page.getByRole("list").getByRole("button");
  await expect(review).toHaveCount(10);
  await review.first().click();
  await expect(review.first()).toHaveAttribute("aria-expanded", "true");
  await expect(
    page.getByText("Correct answer:", { exact: true }).locator(".."),
  ).toContainText("E");
  await expect(
    page.getByRole("img", { name: "Identify the note." }).locator("svg"),
  ).toBeVisible();

  await page.getByRole("button", { name: "Close results" }).click();
  await expectAllTimeAttempts(page, "0");
});

test("prepares ten printable questions and a separate printable answer key", async ({
  page,
}) => {
  await openApp(page, true);
  await openView(page, "Exams");

  await page
    .getByRole("combobox", { name: "Number of questions" })
    .selectOption("10");
  await page.getByRole("button", { name: "Prepare for printing" }).click();

  const worksheet = page.getByRole("article");
  await expect(worksheet.getByRole("listitem")).toHaveCount(10);
  await expect(worksheet.getByRole("img").locator("svg")).toHaveCount(10);
  await expect(worksheet.getByRole("img").first().locator("svg")).toBeVisible();

  await page.emulateMedia({ media: "print" });
  await expect(
    page.getByRole("button", { name: "Close preview" }),
  ).toBeHidden();
  await expect(worksheet).toBeVisible();
  await page.emulateMedia({ media: "screen" });

  await page.getByRole("button", { name: "View answer key" }).click();
  await expect(
    worksheet.getByRole("heading", { name: "MusicNotes — Exam answer key" }),
  ).toBeVisible();
  await expect(worksheet.getByRole("listitem")).toHaveCount(10);
  await expect(worksheet.getByRole("img")).toHaveCount(0);
  await expect(worksheet.getByRole("listitem").first()).toHaveText("E");

  await page.getByRole("button", { name: "View exam", exact: true }).click();
  await expect(worksheet.getByRole("img").locator("svg")).toHaveCount(10);

  await page.getByRole("button", { name: "Close preview" }).click();
  await openView(page, "Practice");
  await expect(
    page.getByRole("heading", { name: "Which note is this?" }),
  ).toBeVisible();
  await expectAllTimeAttempts(page, "0");
});
