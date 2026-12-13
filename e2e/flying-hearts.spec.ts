import { expect, test } from "@playwright/test";
import { HomePage } from "./pages/HomePage";

test("decorative hearts appear without intercepting page interaction", async ({ page }) => {
  const homePage = new HomePage(page);
  await homePage.goto();

  const heartsContainer = page.locator(".flying-hearts-container");
  await expect(heartsContainer).toBeVisible();
  await expect(heartsContainer.locator("span")).toHaveCount(1);
  await expect(heartsContainer).toHaveCSS("pointer-events", "none");

  await homePage.link("אני רוצה להתנדב").click();
  await expect(page).toHaveURL("/register-volunteer");
});
