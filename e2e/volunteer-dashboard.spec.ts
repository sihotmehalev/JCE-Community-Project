import { expect, test, type Page } from "@playwright/test";
import { LoginPage } from "./pages/LoginPage";
import { getProfileDoc, seedProfileUser, seedSupervisedMatch } from "./support/emulators";
import { TEST_PASSWORD } from "./support/testUsers";

async function login(page: Page, email: string) {
  const loginPage = new LoginPage(page);
  await loginPage.goto();
  await loginPage.login(email, TEST_PASSWORD);
  await expect(page).toHaveURL("/volunteer-dashboard");
  await expect(page.getByRole("heading", { name: /שלום Vered/ })).toBeVisible();
}

test("saves volunteer preferences and restores the matching tab on reload", async ({ page }) => {
  const volunteer = await seedProfileUser(["Volunteers"], {
    fullName: "Vered Volunteer", approved: "true", personal: true, isAvailable: true,
  });
  await login(page, volunteer.email);
  const direct = page.getByRole("button", { name: /בקשות ישירות/ });
  await expect(direct).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "זמין", exact: true }).click();
  await page.getByRole("button", { name: "בחירה עצמית" }).click();
  await expect.poll(() => getProfileDoc(volunteer.profilePath))
    .toMatchObject({ personal: false, isAvailable: false });

  await page.reload();
  await expect(page.getByRole("button", { name: /שיבוצים פעילים/ })).toHaveAttribute("aria-pressed", "true");
  await expect(direct).toBeHidden();
  await expect(page.getByRole("button", { name: "זמין", exact: true })).toHaveAttribute("aria-pressed", "false");
});

test("schedules a session for an active match and shows it after reload", async ({ page }) => {
  const [volunteer, requester] = await Promise.all([
    seedProfileUser(["Volunteers"], { fullName: "Vered Volunteer", approved: "true", personal: false }),
    seedProfileUser(["Requesters"], { fullName: "Rina Requester" }),
  ]);
  const { matchId } = await seedSupervisedMatch(requester.uid, volunteer.uid);
  await login(page, volunteer.email);
  await expect(page.getByRole("heading", { name: "Rina Requester" })).toBeVisible();
  await page.getByRole("button", { name: "קבע מפגש", exact: true }).click();
  await page.getByLabel("תאריך ושעה").fill("2099-01-02T10:30");
  await page.getByLabel("הערות למפגש").fill("Volunteer follow-up");
  await page.locator("form").getByRole("button", { name: "קבע מפגש", exact: true }).click();
  await expect(page.getByText("המפגש נקבע בהצלחה!")).toBeVisible();
  await expect.poll(() => getProfileDoc(`Matches/${matchId}`)).toMatchObject({ totalSessions: 1 });
  await page.reload();
  await page.getByRole("button", { name: "מפגשים מתוכננים (1)" }).click();
  await expect(page.getByRole("dialog", { name: "מפגשים מתוכננים" })).toContainText("Volunteer follow-up");
});
