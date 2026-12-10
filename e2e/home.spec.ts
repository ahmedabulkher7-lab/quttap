import { expect, test } from "@playwright/test";

test("home page is Arabic and right-to-left", async ({ page }) => {
  await page.goto("/");

  const html = page.locator("html");
  await expect(html).toHaveAttribute("lang", "ar");
  await expect(html).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

  const direction = await page.locator("main").evaluate((el) => getComputedStyle(el).direction);
  expect(direction).toBe("rtl");
});

test("role placeholder routes respond", async ({ page }) => {
  for (const path of ["/teacher", "/student", "/parent", "/admin"]) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(200);
  }
});
