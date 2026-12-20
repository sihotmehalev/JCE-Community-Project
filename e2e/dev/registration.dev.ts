import { expect } from "@playwright/test";
import { LoginPage } from "../pages/LoginPage";
import { ProfilePage } from "../pages/ProfilePage";
import { NO_AI, test } from "./fixtures";

const PENDING_APPROVAL = "הבקשה שלך עדיין ממתינה לאישור מנהל.";
const SAVED = "הפרטים עודכנו בהצלחה";

test("a requester registers, edits their profile and signs out", async ({ page, dev }) => {
  const requester = await dev.register(page, "requester");
  expect(await dev.read(requester)).toMatchObject({
    fullName: requester.fullName, email: requester.email, approved: true, personal: true,
  });
  const requests = await dev.records("Requests", "requesterId", requester.uid);
  expect(requests.map(request => request.data())).toEqual([expect.objectContaining({
    status: "waiting_for_first_approval", volunteerId: null, matchId: null, reason: requester.reason,
  })]);

  await dev.login(page, requester);
  await expect(page.getByRole("button", { name: /^מתנדבים זמינים/ })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("button", { name: "כפתור מצוקה" })).toBeVisible();
  await expect(page.locator("main")).not.toContainText(NO_AI);

  const profile = new ProfilePage(page);
  await page.goto("/profile");
  await profile.editButton.click();
  await profile.textbox("טלפון").fill("0507654321");
  await profile.saveButton.click();
  await expect(page.getByText(SAVED)).toBeVisible();
  await expect(profile.section("פרטים אישיים")).toContainText("0507654321");
  expect(await dev.read(requester)).toMatchObject({ phone: "0507654321", approved: true });

  const navigation = page.getByRole("navigation");
  await navigation.getByRole("button", { name: "התנתקות" }).click();
  await expect(navigation.getByRole("link", { name: "התחברות" })).toBeVisible();
  await page.goto("/requester-dashboard");
  await expect(page).toHaveURL("/login");
});

test("a volunteer waits for approval, is approved and sets their availability", async ({ page, dev }) => {
  const volunteer = await dev.register(page, "volunteer");
  expect(await dev.read(volunteer)).toMatchObject({
    fullName: volunteer.fullName, approved: "pending", personal: true, isAvailable: true,
  });

  const loginPage = new LoginPage(page);
  await loginPage.goto();
  await loginPage.login(volunteer.email, volunteer.password);
  await expect(loginPage.alert(PENDING_APPROVAL)).toBeVisible();
  await expect(page).toHaveURL("/login");

  const adminPage = await dev.newPage();
  await dev.adminDashboard(adminPage);
  await dev.approveVolunteer(adminPage, volunteer);
  expect(await dev.read(volunteer)).toMatchObject({ approved: "true" });

  await dev.login(page, volunteer);
  await page.getByRole("button", { name: "זמין", exact: true }).click();
  await expect.poll(async () => (await dev.read(volunteer))?.isAvailable).toBe(false);
  await page.getByRole("button", { name: "זמין", exact: true }).click();
  await expect.poll(async () => (await dev.read(volunteer))?.isAvailable).toBe(true);

  const profile = new ProfilePage(page);
  await page.goto("/profile");
  await profile.editButton.click();
  await profile.checkbox("ימים פנויים", "שלישי").check();
  await profile.saveButton.click();
  await expect(page.getByText(SAVED)).toBeVisible();
  expect(await dev.read(volunteer)).toMatchObject({
    availableDays: ["ראשון", "שלישי"], approved: "true",
  });
});

test("an admin declines a volunteer, who then cannot sign in", async ({ page, dev }) => {
  const volunteer = await dev.register(page, "volunteer");
  const adminPage = await dev.newPage();
  await dev.adminDashboard(adminPage);
  await dev.declineVolunteer(adminPage, volunteer);
  expect(await dev.read(volunteer)).toMatchObject({ approved: "declined" });

  const loginPage = new LoginPage(page);
  await loginPage.goto();
  await loginPage.login(volunteer.email, volunteer.password);
  await expect(loginPage.alert(PENDING_APPROVAL)).toBeVisible();
  await expect(page).toHaveURL("/login");
});
