import {
  test,
  expect,
  openApp,
  useEnglish,
  openView,
  header,
  answer,
  staff,
  expectAllTimeAttempts,
} from "./fixtures";

test("renders notation for every practice mode", async ({ page }) => {
  await openApp(page);
  const modes = header(page).getByRole("combobox", { name: "Practice mode" });

  for (const mode of [
    "notes",
    "intervals",
    "scales",
    "modes",
    "chords",
    "keys",
    "solmization",
    "mixed",
  ] as const) {
    await modes.selectOption(mode);
    await expect(modes).toHaveValue(mode);

    const notation = staff(page).locator("svg");
    await expect(notation).toBeVisible();
    await expect(notation.locator("path").first()).toBeAttached();

    // VexFlow emits separate SVG groups for actual noteheads and key signatures.
    if (mode === "keys") {
      await expect(notation.locator(".vf-keysignature")).toBeAttached();
    } else if (mode === "mixed") {
      await expect(
        notation.locator(".vf-notehead, .vf-keysignature").first(),
      ).toBeAttached();
    } else {
      const expected = {
        notes: 1,
        intervals: 2,
        scales: 8,
        modes: 8,
        chords: 3,
        solmization: 1,
      }[mode];
      await expect(notation.locator(".vf-notehead")).toHaveCount(expected);
    }
  }
});

test("validates and scores an answer through Enter, then persists statistics", async ({
  page,
}) => {
  await openApp(page, true);
  await answer(page).fill("?");
  await answer(page).press("Enter");
  await expect(page.getByRole("alert")).toContainText(
    "Enter a valid note name",
  );

  await answer(page).fill("E");
  await answer(page).press("Enter");
  await expect(page.getByRole("status")).toContainText("Correct!");
  await expectAllTimeAttempts(page, "1");

  await page.getByRole("button", { name: "Next note" }).click();
  await expect(answer(page)).toHaveValue("");
  await expect(page.getByRole("button", { name: "Check" })).toBeVisible();

  await page.reload();
  await expectAllTimeAttempts(page, "1");
  await expect(
    page.getByText("Attempts", { exact: true }).locator("..").locator("strong"),
  ).toHaveText("0");
});

test("persists mode, language and theme across a reload", async ({ page }) => {
  await openApp(page);
  await header(page)
    .getByRole("combobox", { name: "Practice mode" })
    .selectOption("intervals");
  await expect(
    page.getByRole("heading", { name: "Which interval is this?" }),
  ).toBeVisible();

  await page
    .getByRole("combobox", { name: "Clef", exact: true })
    .selectOption("bass");
  await header(page)
    .getByRole("combobox", { name: "Theme" })
    .selectOption("dark");
  await header(page)
    .getByRole("combobox", { name: "Language" })
    .selectOption("hr");
  await expect(page.locator("html")).toHaveAttribute("lang", "hr");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(
    page.getByRole("heading", { name: "Koji je ovo interval?" }),
  ).toBeVisible();

  await page.reload();

  await expect(
    header(page).getByRole("combobox", { name: "Jezik" }),
  ).toHaveValue("hr");
  await expect(
    header(page).getByRole("combobox", { name: "Tema" }),
  ).toHaveValue("dark");
  await expect(
    header(page).getByRole("combobox", { name: "Način vježbanja" }),
  ).toHaveValue("intervals");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(
    page.getByRole("combobox", { name: "Glazbeni ključ", exact: true }),
  ).toHaveValue("bass");
});

test("preserves typed P and handles audio playback with Alt+P", async ({
  page,
}) => {
  await openApp(page);

  const audioSupported = await page.evaluate(() => {
    if (typeof window.AudioContext !== "function") {
      return false;
    }

    const original = AudioContext.prototype.createOscillator;

    AudioContext.prototype.createOscillator = function () {
      const oscillator = original.call(this);
      document.documentElement.dataset.testOscillatorCreated = "yes";
      return oscillator;
    };

    return true;
  });

  const audioError = page.getByText("Unable to play the audio.", {
    exact: true,
  });

  await answer(page).click();
  await answer(page).press("p");
  await expect(answer(page)).toHaveValue("p");

  await expect(page.locator("html")).not.toHaveAttribute(
    "data-test-oscillator-created",
    "yes",
  );

  await expect(audioError).toBeHidden();

  await answer(page).press("Alt+p");

  if (audioSupported) {
    await expect(page.locator("html")).toHaveAttribute(
      "data-test-oscillator-created",
      "yes",
    );

    await expect(audioError).toBeHidden();
  } else {
    await expect(audioError).toBeVisible();
  }

  await expect(answer(page)).toHaveValue("p");
});

test("reflows from desktop to tablet and phone without horizontal overflow", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openApp(page);

  const practice = page
    .getByRole("heading", { name: "Which note is this?" })
    .locator("xpath=ancestor::section[1]");
  const statistics = page
    .getByRole("heading", { name: "Statistics" })
    .locator("xpath=ancestor::section[1]");

  await expect
    .poll(async () => {
      const first = await practice.boundingBox();
      const second = await statistics.boundingBox();
      return Boolean(first && second && second.x >= first.x + first.width - 1);
    })
    .toBe(true);

  for (const width of [1024, 390]) {
    await page.setViewportSize({ width, height: 844 });

    await expect
      .poll(async () => {
        const first = await practice.boundingBox();
        const second = await statistics.boundingBox();
        return Boolean(
          first && second && second.y >= first.y + first.height - 1,
        );
      })
      .toBe(true);

    await expect
      .poll(() =>
        page.evaluate(
          () =>
            document.documentElement.scrollWidth <=
            document.documentElement.clientWidth + 1,
        ),
      )
      .toBe(true);

    await expect(staff(page).locator("svg")).toBeVisible();
    await expect(answer(page)).toBeVisible();
  }
});

test.describe("mobile touch viewport", () => {
  test.use({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    hasTouch: true,
  });

  test("reveals an answer with touch and keeps the viewport free of overflow", async ({
    page,
  }) => {
    await openApp(page, true);
    await expect
      .poll(() => page.evaluate(() => matchMedia("(pointer: coarse)").matches))
      .toBe(true);

    await page.getByRole("button", { name: "I don't know" }).tap();
    await expect(page.getByRole("status")).toContainText("Incorrect.");
    await expectAllTimeAttempts(page, "1");
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            document.documentElement.scrollWidth <=
            document.documentElement.clientWidth + 1,
        ),
      )
      .toBe(true);
  });
});

test("keeps Croatian note naming by default and persists the international choice", async ({
  page,
}) => {
  // Fifth note in the beginner treble pool is B natural.
  await page.addInitScript(() => {
    Math.random = () => 4 / 9;
  });
  await page.goto("./");
  await expect(header(page).getByRole("combobox", { name: "Jezik" })).toHaveValue("hr");
  await useEnglish(page);
  await openView(page, "Application settings");

  const naming = page.getByRole("combobox", { name: "Note naming" });
  await expect(naming).toHaveValue("croatian");
  await openView(page, "Practice");
  await expect(answer(page)).toHaveAttribute(
    "placeholder",
    "E.g. C, cis or es",
  );

  await answer(page).fill("H");
  await openView(page, "Application settings");
  await naming.selectOption("international");
  await openView(page, "Practice");
  await expect(answer(page)).toHaveValue("");
  await expect(answer(page)).toHaveAttribute("placeholder", "E.g. B, C# or Eb");
  await expectAllTimeAttempts(page, "0");

  await answer(page).fill("B");
  await answer(page).press("Enter");
  await expect(page.getByRole("status")).toContainText("Correct!");
  await expectAllTimeAttempts(page, "1");

  await page.reload();
  await openView(page, "Application settings");
  await expect(naming).toHaveValue("international");
  await openView(page, "Practice");
  await expectAllTimeAttempts(page, "1");

  await header(page)
    .getByRole("combobox", { name: "Language" })
    .selectOption("hr");
  await openView(page, "Postavke aplikacije");
  await expect(
    page.getByRole("combobox", { name: "Imenovanje nota" }),
  ).toHaveValue("international");
});

test("uses fixed-do solfège in the existing note naming selector", async ({
  page,
}) => {
  await openApp(page, true);
  await openView(page, "Application settings");
  const naming = page.getByRole("combobox", { name: "Note naming" });
  await expect(naming).toHaveValue("croatian");
  await naming.selectOption("solfege");
  await openView(page, "Practice");
  await expect(answer(page)).toHaveAttribute(
    "placeholder",
    "E.g. do, fa# or sib",
  );
  await answer(page).fill("mi");
  await answer(page).press("Enter");
  await expect(page.getByRole("status")).toContainText("Correct!");
  await expectAllTimeAttempts(page, "1");
  await page.reload();
  await openView(page, "Application settings");
  await expect(naming).toHaveValue("solfege");
  await openView(page, "Practice");
  await expectAllTimeAttempts(page, "1");
});

test("localizes key prompts and feedback without changing Croatian note naming", async ({
  page,
}) => {
  await openApp(page, true);
  await header(page)
    .getByRole("combobox", { name: "Practice mode" })
    .selectOption("keys");
  await page.getByRole("combobox", { name: "Key type" }).selectOption("major");
  await page.getByText("Advanced settings", { exact: true }).click();
  await page
    .getByRole("combobox", { name: "Maximum sharps in key signature" })
    .selectOption("0");
  await page
    .getByRole("combobox", { name: "Maximum flats in key signature" })
    .selectOption("0");

  await expect(
    page.getByRole("heading", {
      name: "Which major key matches this key signature?",
    }),
  ).toBeVisible();
  await openView(page, "Application settings");
  await expect(page.getByRole("combobox", { name: "Note naming" })).toHaveValue(
    "croatian",
  );
  await openView(page, "Practice");
  await expect(answer(page)).toHaveAttribute(
    "placeholder",
    "E.g. A major or fis minor",
  );
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    "content",
    /practice identifying/,
  );

  await answer(page).fill("C major");
  await answer(page).press("Enter");
  await expect(page.getByRole("status")).toContainText("C major");
  await expectAllTimeAttempts(page, "1");

  await header(page)
    .getByRole("combobox", { name: "Language" })
    .selectOption("hr");
  await expect(
    page.getByRole("heading", {
      name: "Kojem durskom tonalitetu pripadaju ovi predznaci?",
    }),
  ).toBeVisible();
  await expect(page.getByRole("status")).toContainText("C-dur");
  await openView(page, "Postavke aplikacije");
  await expect(
    page.getByRole("combobox", { name: "Imenovanje nota" }),
  ).toHaveValue("croatian");
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    "content",
    /vježbaj prepoznavanje/,
  );
});

test("practises movable-do with a tonic context, key signature and independent statistics", async ({
  page,
}) => {
  await openApp(page, true);
  const modes = header(page).getByRole("combobox", { name: "Practice mode" });
  await modes.selectOption("solmization");
  await expect(page.getByText("Key: Ces major", { exact: true })).toBeVisible();
  await expect(staff(page).locator(".vf-keysignature")).toBeAttached();
  await page.getByRole("combobox", { name: "Key type" }).selectOption("major");
  await page.getByText("Advanced settings", { exact: true }).click();
  await page
    .getByRole("combobox", { name: "Maximum sharps in key signature" })
    .selectOption("0");
  await page
    .getByRole("combobox", { name: "Maximum flats in key signature" })
    .selectOption("0");
  await expect(page.getByText("Key: C major", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Which solfège syllable is this?" }),
  ).toBeVisible();
  await expect(staff(page).locator(".vf-notehead")).toHaveCount(1);
  await expect(page.getByRole("combobox", { name: "Note naming" })).toHaveCount(
    0,
  );

  await answer(page).fill("C");
  await answer(page).press("Enter");
  await expect(page.getByRole("alert")).toContainText(
    "Enter a valid solfège syllable.",
  );
  await answer(page).fill("DO");
  await answer(page).press("Enter");
  await expect(page.getByRole("status")).toContainText("Correct!");
  await expectAllTimeAttempts(page, "1");
  await modes.selectOption("notes");
  await expectAllTimeAttempts(page, "0");
  await openView(page, "Application settings");
  await expect(page.getByRole("combobox", { name: "Note naming" })).toHaveValue(
    "croatian",
  );
  await openView(page, "Practice");
  await modes.selectOption("solmization");
  await page.reload();
  await expect(modes).toHaveValue("solmization");
  await expectAllTimeAttempts(page, "1");
});

test("separates global preferences and configures a mixed source without switching modes", async ({ page }) => {
  await openApp(page, true);
  const modes = header(page).getByRole("combobox", { name: "Practice mode" });
  await expect(page.getByRole("combobox", { name: "Practice mode" })).toHaveCount(1);
  await expect(page.getByRole("combobox", { name: "Note naming" })).toHaveCount(0);
  await openView(page, "Application settings");
  await page.getByRole("combobox", { name: "Interval notation" }).selectOption("croatian");
  await openView(page, "Practice");

  await modes.selectOption("mixed");
  await page.getByText("Individual exercise settings", { exact: true }).click();
  await page.getByRole("combobox", { name: "Exercise to configure" }).selectOption("intervals");
  await page.getByRole("combobox", { name: "Interval set" }).selectOption("all");
  await expect(modes).toHaveValue("mixed");

  await modes.selectOption("intervals");
  await expect(page.getByRole("combobox", { name: "Interval set" })).toHaveValue("all");
  await expect(answer(page)).toHaveAttribute("placeholder", "E.g. č5, m3 or pov4");
  await page.reload();
  await expect(page.getByRole("combobox", { name: "Interval set" })).toHaveValue("all");
  await openView(page, "Application settings");
  await expect(page.getByRole("combobox", { name: "Interval notation" })).toHaveValue("croatian");
});
