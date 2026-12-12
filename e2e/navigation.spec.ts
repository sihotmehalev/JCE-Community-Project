import { expect, test, type Page } from "@playwright/test";
import { HomePage } from "./pages/HomePage";

const scrollY = (page: Page) => page.evaluate(() => window.scrollY);

test("every page change starts at the top, also when going back", async ({ page }) => {
  const homePage = new HomePage(page);
  await homePage.goto();

  const aboutLink = homePage.link("למדו עוד על הפרויקט והקהילה שלנו");
  await aboutLink.scrollIntoViewIfNeeded();
  await expect.poll(() => scrollY(page)).toBeGreaterThan(0);

  await aboutLink.click();
  await expect(page).toHaveURL("/about");
  await expect.poll(() => scrollY(page)).toBe(0);

  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect.poll(() => scrollY(page)).toBeGreaterThan(0);

  await page.goBack();
  await expect(homePage.heading).toBeVisible();
  await expect.poll(() => scrollY(page)).toBe(0);
});
