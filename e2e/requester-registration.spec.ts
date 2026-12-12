import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { RequesterRegistrationPage } from "./pages/RequesterRegistrationPage";
import {
  getAuthUserUid,
  getRequesterRegistrationData,
  seedRequesterFormConfig,
} from "./support/emulators";
import { TEST_USERS } from "./support/testUsers";

const EMAIL_ALREADY_REGISTERED = "כתובת אימייל זו כבר רשומה במערכת.";
const INVALID_PHONE = "יש להזין מספר טלפון תקין בעל 10 ספרות.";

let registrationPage: RequesterRegistrationPage;

test.beforeEach(async ({ page }) => {
  await seedRequesterFormConfig();
  registrationPage = new RequesterRegistrationPage(page);
  await registrationPage.goto();
});

test("validates the required email field before submission", async () => {
  await registrationPage.submitButton.click();

  await expect(registrationPage.email).toBeFocused();
});

test("creates the auth account, requester profile, request and counter", async ({
  page,
}) => {
  const email = `requester-${randomUUID()}@example.com`;
  await registrationPage.fillRequiredFields(email);
  await page.getByLabel("פונה עבור").selectOption("אדם אחר בידיעתו");
  await page.getByPlaceholder("שם האדם שעבורו הפנייה").fill("דנה");
  await registrationPage.preferredTimes.selectOption("אחר");
  await page.getByPlaceholder("פרט/י זמנים מועדפים").fill("אחרי העבודה");
  await page.getByLabel("סיבת הפנייה").fill("זקוקה לתמיכה");
  await page.getByLabel("מה הצורך שלך בתמיכה?").fill("שיחה שבועית");
  await page.getByLabel("תחום תמיכה נוסף").fill("משפחה");
  await page.getByLabel("משהו מהלב... (אופציונלי)").fill("תודה");
  await registrationPage.acceptAgreements();
  await registrationPage.submitButton.click();

  await expect(page.getByText("נרשמת בהצלחה!")).toBeVisible();
  const uid = await getAuthUserUid(email);
  if (!uid) throw new Error("Expected the emulator to create an Auth user.");
  const data = await getRequesterRegistrationData(uid);

  expect(data.profile).toMatchObject({
    email,
    fullName: "Requester Test",
    onBehalfOf: "אדם אחר בידיעתו",
    behalfName: "דנה",
    preferredTimes: "אחרי העבודה",
    phone: "0501234567",
    preferredSupport: "משפחה",
    reason: "זקוקה לתמיכה",
    needs: "שיחה שבועית",
    note: "תודה",
    personal: true,
    activeMatchId: null,
    approved: true,
    role: "requester",
    agree1: true,
    agree2: true,
    agree3: true,
    agree4: true,
  });
  expect(data.profile).not.toHaveProperty("password");
  expect(data.requests).toHaveLength(1);
  expect(data.requests[0]).toMatchObject({
    requesterId: uid,
    volunteerId: null,
    matchId: null,
    reason: "זקוקה לתמיכה",
    needs: "שיחה שבועית",
    status: "waiting_for_first_approval",
  });
  expect(data.requesterCount).toBeGreaterThan(0);

  await page.getByRole("button", { name: "הבנתי" }).click();
  await expect(page).toHaveURL("/login");
});

test("rejects a phone number that is not ten digits", async ({ page }) => {
  const email = `invalid-phone-${randomUUID()}@example.com`;
  await registrationPage.fillRequiredFields(email);
  await registrationPage.phone.fill("123");
  await registrationPage.acceptAgreements();
  await registrationPage.submitButton.click();

  await expect(page.getByText(INVALID_PHONE)).toBeVisible();
  expect(await getAuthUserUid(email)).toBeNull();
});

test("shows a friendly message when the email is already registered", async ({
  page,
}) => {
  await registrationPage.fillRequiredFields(TEST_USERS.requester.email);
  await registrationPage.acceptAgreements();
  await registrationPage.submitButton.click();

  await expect(page.getByText(EMAIL_ALREADY_REGISTERED)).toBeVisible();
});
