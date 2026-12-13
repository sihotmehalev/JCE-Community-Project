import { expect, test } from "@playwright/test";
import { LoginPage } from "./pages/LoginPage";
import { seedProfileUser } from "./support/emulators";
import { TEST_PASSWORD } from "./support/testUsers";

test("requester can use the emergency panel sections", async ({ page }) => {
  const requester = await seedProfileUser(["Requesters"], {
    fullName: "Emergency test requester",
    personal: true,
  });
  const loginPage = new LoginPage(page);
  await loginPage.goto();
  await loginPage.login(requester.email, TEST_PASSWORD);

  await expect(page).toHaveURL("/requester-dashboard");
  await expect(page.getByRole("heading", { name: /שלום/ })).toBeVisible();
  await page.getByRole("button", { name: "כפתור מצוקה" }).click();
  await expect(page.getByText("משפטי חיזוק")).toBeVisible();

  await page.getByRole("button", { name: "אנשי קשר" }).click();
  await expect(page.getByText("אנשי קשר לשעת חירום")).toBeVisible();
  await expect(page.getByRole("link", { name: /1201/ })).toHaveAttribute(
    "href",
    "tel:1201",
  );

  await page.getByRole("button", { name: "שחרר את המחשבות" }).click();
  const journalEntry = page.getByPlaceholder("כתוב כאן...");
  await journalEntry.fill("בדיקת יומן");
  await expect(journalEntry).toHaveValue("בדיקת יומן");

  await page.getByRole("button", { name: "סגור" }).click();
  await expect(journalEntry).toBeHidden();
});
