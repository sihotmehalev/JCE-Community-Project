import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { AdminDashboardPage } from "./pages/AdminDashboardPage";
import { seedProfileUser } from "./support/emulators";

test("admin can inspect user details and custom fields on hover", async ({ page }) => {
  const suffix = randomUUID().slice(0, 8);
  const fullName = `Hover requester ${suffix}`;
  const requester = await seedProfileUser(["Requesters"], {
    fullName,
    personal: true,
    preferredSupport: `Hover detail ${suffix}`,
  });

  const dashboard = new AdminDashboardPage(page);
  await dashboard.goto();
  await dashboard.openTab("ניהול משתמשים", /^כל המשתמשים/);
  await page.getByRole("textbox", { name: "חיפוש משתמש לפי שם או אימייל" }).fill(fullName);

  const userName = page
    .getByRole("row")
    .filter({ hasText: fullName })
    .getByText(fullName, { exact: true });
  await userName.hover();

  await expect(page.getByText(requester.email, { exact: true })).toBeVisible();
  await expect(page.locator("body")).toContainText(
    `תחום תמיכה נוסף: Hover detail ${suffix}`,
  );
});
