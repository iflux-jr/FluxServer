import { AxeBuilder } from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const viewports = [
  [320, 568],
  [360, 760],
  [390, 844],
  [430, 932],
  [768, 900],
  [1024, 768],
  [1280, 900],
  [1366, 768],
  [1440, 900],
  [1920, 1080],
];

test.afterEach(async ({ page, baseURL }) => {
  const errors = (await page.consoleMessages())
    .filter((message) => message.type() === "error")
    .map((message) => message.text());
  expect(errors).toEqual([]);
  expect(await page.pageErrors()).toEqual([]);
  for (const request of await page.requests()) {
    expect(new URL(request.url()).origin).toBe(baseURL);
    expect(request.method()).toBe("GET");
  }
});

async function expectTheme(page: Page, theme: "light" | "dark") {
  await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
  await expect(page.locator("html")).toHaveCSS("color-scheme", theme);
  await expect(page.getByRole("button", { name: "Dark mode" })).toHaveAttribute(
    "aria-pressed",
    String(theme === "dark"),
  );
}

for (const [width, height] of viewports) {
  test(`preview at ${width} × ${height}`, async ({
    page,
    browserName,
  }, testInfo) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
    await page.goto("/");
    await expect(page.getByRole("heading")).toHaveCount(1);
    await expect(
      page.getByRole("heading", { name: "Sign in to FluxOS", level: 1 }),
    ).toBeVisible();
    await expect(page.getByRole("form")).toHaveAccessibleDescription(
      "Sign-in is unavailable in this development build.",
    );
    await expect(page.getByLabel("Username")).toBeDisabled();
    await expect(page.getByLabel("Password")).toBeDisabled();
    await expect(page.getByRole("button", { name: "Sign in" })).toBeDisabled();
    await expect(page.locator("header img")).toHaveAttribute("alt", "");
    await expect
      .poll(() =>
        page
          .locator("header img")
          .evaluate((image: HTMLImageElement) => image.naturalWidth),
      )
      .toBeGreaterThan(0);
    await page.evaluate(() => document.fonts.ready);
    expect(
      await page.evaluate(() =>
        [...document.fonts].some(
          (font) => font.family.includes("Inter") && font.status === "loaded",
        ),
      ),
    ).toBe(true);

    const toggle = page.getByRole("button", { name: "Dark mode" });
    await page.keyboard.press("Tab");
    await expect(toggle).toBeFocused();
    for (const theme of ["light", "dark"] as const) {
      await expectTheme(page, theme);
      await expect(toggle).toHaveCSS("outline-style", "solid");
      await expect(toggle).toHaveCSS("outline-width", "2px");
      await expect(page.locator(".wave-panel")).toBeVisible({
        visible: width > 750,
      });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
      expect(await page.evaluate(() => document.getAnimations().length)).toBe(
        0,
      );
      if (browserName === "chromium") {
        await page.screenshot({
          path: testInfo.outputPath(theme + ".png"),
          fullPage: true,
        });
      }
      await page.keyboard.press(theme === "light" ? "Space" : "Enter");
    }
    await expectTheme(page, "light");
  });
}

for (const system of ["light", "dark"] as const) {
  test(`first visit follows ${system} system and the explicit override survives reload`, async ({
    page,
  }) => {
    const choice = system === "light" ? "dark" : "light";
    await page.emulateMedia({ colorScheme: system });
    await page.goto("/");
    await expectTheme(page, system);
    expect(await page.evaluate(() => localStorage.length)).toBe(0);
    await page.getByRole("button", { name: "Dark mode" }).click();
    await expectTheme(page, choice);
    await page.reload();
    await expectTheme(page, choice);
    expect(await page.evaluate(() => Object.entries(localStorage))).toEqual([
      ["fluxos.theme", choice],
    ]);
  });
}

test("denied storage falls back to system and allows an in-memory override", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new DOMException("Storage denied", "SecurityError");
      },
    });
  });
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  await expectTheme(page, "dark");
  await page.getByRole("button", { name: "Dark mode" }).click();
  await expectTheme(page, "light");
  await page.reload();
  await expectTheme(page, "dark");
});

for (const colorScheme of ["light", "dark"] as const) {
  test(`accessibility and text contrast in ${colorScheme} mode`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme });
    await page.goto("/");
    await expectTheme(page, colorScheme);
    const report = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(report.violations).toEqual([]);
    expect(report.passes.some((rule) => rule.id === "color-contrast")).toBe(
      true,
    );
  });
}
