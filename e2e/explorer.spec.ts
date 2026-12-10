import { test, expect } from "@playwright/test";
test("globe, search, saved places, settings, and consent", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.getByRole("button", { name: "Dismiss welcome" }).click();
  await expect(page.locator(".globe-loading")).toHaveCount(0, {
    timeout: 30000,
  });
  await expect(page.locator("canvas")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Zoom in", exact: true }),
  ).toBeEnabled();
  await page.getByRole("button", { name: "Zoom in", exact: true }).click();
  await page.getByRole("button", { name: "Atlas", exact: true }).click();
  await page.screenshot({ path: "test-results/desktop.png" });
  await page.getByRole("button", { name: /Swiss Alps Switzerland/ }).click();
  await expect(page.locator(".selected-place h2")).toHaveText("Swiss Alps");
  await page
    .locator(".location-info")
    .getByRole("button", { name: "Save place", exact: true })
    .click();
  await page.getByRole("button", { name: "Saved places", exact: true }).click();
  await expect(page.locator(".saved-row")).toHaveCount(1);
  await page.getByRole("button", { name: "Close saved places" }).click();
  await page.getByRole("button", { name: "Open settings" }).click();
  await expect(
    page.getByRole("switch", { name: "World terrain" }),
  ).toBeDisabled();
  await expect(page.getByText(/Terrain and buildings require/)).toBeVisible();
  await page.getByRole("button", { name: "Close settings" }).click();
  await page.route("**/api/?**", (route) =>
    route.fulfill({
      json: {
        features: [
          {
            geometry: { coordinates: [2.3522, 48.8566] },
            properties: { name: "Paris", country: "France", osm_value: "city" },
          },
        ],
      },
    }),
  );
  await page.getByRole("combobox").fill("Paris");
  await page.getByRole("option", { name: /Paris/ }).click();
  await expect(page.locator(".selected-place h2")).toHaveText("Paris");
  await page.getByRole("button", { name: "Gesture tutorial" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("button", { name: "Continue exploring" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(errors).toEqual([]);
});
test("responsive mobile explorer", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Dismiss welcome" }).click();
  await expect(page.locator(".globe-loading")).toHaveCount(0, {
    timeout: 30000,
  });
  await page.getByRole("button", { name: "Atlas", exact: true }).click();
  await expect(page.locator("canvas")).toBeVisible();
  await expect(page.locator(".destination-list")).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({ path: "test-results/mobile.png" });
});
test("camera failure returns to mouse without losing the globe", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Dismiss welcome" }).click();
  await expect(page.locator(".globe-loading")).toHaveCount(0, {
    timeout: 30000,
  });
  await page.getByRole("button", { name: "Enable gesture mode" }).click();
  await page.getByRole("button", { name: "Enable gesture controls" }).click();
  await expect(page.getByRole("status")).toContainText(
    /Camera permission was denied|No camera was found|Your camera is busy/,
    { timeout: 15000 },
  );
  await expect(page.locator(".mode-picker .selected")).toHaveText("Mouse");
  await expect(page.locator("canvas")).toBeVisible();
  await page.getByRole("button", { name: "Dismiss notification" }).click();
  await expect(page.locator(".notice")).toHaveCount(0);
});
test("globe zoom, keyboard navigation and unavailable search", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Dismiss welcome" }).click();
  await expect(page.locator(".globe-loading")).toHaveCount(0, {
    timeout: 30000,
  });
  const altitude = page.locator(".location-coordinates");
  const before = await altitude.innerText();
  await page.getByRole("button", { name: "Zoom in", exact: true }).click();
  await expect(altitude).not.toHaveText(before, { timeout: 5000 });
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("Home");
  await page.route("**/api/?**", (route) => route.abort());
  const input = page.getByRole("combobox");
  await input.focus();
  await input.fill("Tokyo");
  await input.press("Enter");
  await expect(page.locator(".location-heading b")).toHaveText("Planet Earth");
  await expect(page.getByText(/Showing matching featured places/)).toBeVisible({
    timeout: 10000,
  });
  await input.press("Enter");
  await expect(page.locator(".selected-place h2")).toHaveText("Tokyo");
});
