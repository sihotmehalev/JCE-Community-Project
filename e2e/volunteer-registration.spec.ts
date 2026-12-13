import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { VolunteerRegistrationPage } from "./pages/VolunteerRegistrationPage";
import {
  getAuthUserUid,
  getVolunteerRegistrationData,
  seedVolunteerFormConfig,
} from "./support/emulators";

let registrationPage: VolunteerRegistrationPage;

test.beforeEach(async ({ page }) => {
  await seedVolunteerFormConfig();
  registrationPage = new VolunteerRegistrationPage(page);
  await registrationPage.goto();
});

test("creates a pending volunteer profile and signs out after registration", async ({
  page,
}) => {
  const email = `volunteer-${randomUUID()}@example.com`;
  await registrationPage.fillRequiredFields(email);
  await page.getByLabel("תחום תמיכה").fill("הקשבה");
  await page.getByRole("checkbox", { name: "ראשון" }).check();
  await page
    .getByRole("checkbox", { name: "בוקר (8:00-12:00)" })
    .check();
  await registrationPage.submitButton.click();

  await expect(page).toHaveURL("/");
  await expect(
    page.getByText("נרשמת בהצלחה! בקשתך תיבדק על ידי מנהל המערכת."),
  ).toBeVisible();

  const uid = await getAuthUserUid(email);
  if (!uid) throw new Error("Expected the emulator to create an Auth user.");
  const data = await getVolunteerRegistrationData(uid);

  expect(data.profile).toMatchObject({
    email,
    fullName: "Volunteer Test",
    phone: "0501234567",
    gender: "נקבה",
    maritalStatus: "רווק/ה",
    profession: "עובד/ת סוציאלי/ת",
    experience: "אין ניסיון קודם",
    availableDays: ["ראשון"],
    availableHours: ["בוקר (8:00-12:00)"],
    supportArea: "הקשבה",
    approved: "pending",
    personal: true,
    isAvailable: true,
    role: "volunteer",
  });
  expect(data.profile).not.toHaveProperty("password");
  expect(data.volunteerCount).toBeGreaterThan(0);

  await page.getByRole("button", { name: "הבנתי" }).click();
  await expect(
    page.getByRole("navigation").getByRole("link", { name: "התחברות" }),
  ).toBeVisible();
});
