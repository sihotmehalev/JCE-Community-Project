import { randomUUID } from "node:crypto";
import { expect, test, type BrowserContext } from "@playwright/test";
import { RequesterRegistrationPage } from "./pages/RequesterRegistrationPage";
import {
  getAuthUserUid,
  getProfileDoc,
  getRequesterRegistrationData,
  seedRequesterFormConfig,
} from "./support/emulators";
import { TEST_PASSWORD, TEST_USERS } from "./support/testUsers";
import { LoginPage } from "./pages/LoginPage";

const EMAIL_ALREADY_REGISTERED = "כתובת אימייל זו כבר רשומה במערכת.";
const INVALID_PHONE = "יש להזין מספר טלפון תקין בעל 10 ספרות.";

let registrationPage: RequesterRegistrationPage;

test.describe.configure({ mode: "serial" });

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
  await expect(page.getByRole("group", { name: "אישורים והסכמות" }).getByRole("checkbox"))
    .toHaveCount(3);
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
  });
  expect(data.profile).not.toHaveProperty("agree4");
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

test("admin customizes the requester form and the registered answer is saved", async ({
  browser,
  page,
}) => {
  const suffix = randomUUID().replace(/-/g, "");
  const fieldName = `e2e_${suffix}`;
  const initialLabel = `E2E support ${suffix}`;
  const updatedLabel = `Updated E2E support ${suffix}`;
  const email = `custom-field-${suffix}@example.com`;
  let requesterContext: BrowserContext | null = null;

  try {
    const login = new LoginPage(page);
    await login.goto();
    await login.login(TEST_USERS.admin.email, TEST_PASSWORD);
    await expect(page.getByRole("heading", { name: "לוח ניהול" })).toBeVisible();
    await page.getByRole("button", { name: "שינוי תנאי הרשמה" }).click();

    const hideNote = page.getByRole("checkbox", {
      name: 'הסתר את שדה "משהו מהלב..."',
    });
    await hideNote.click();
    await expect.poll(async () =>
      (await getProfileDoc("admin_form_configs/requester_config"))?.hideNoteField,
    ).toBe(true);
    await page.getByRole("button", { name: "הבנתי" }).click();

    await page.reload();
    await expect(page.getByRole("heading", { name: "לוח ניהול" })).toBeVisible();
    await page.getByRole("button", { name: "שינוי תנאי הרשמה" }).click();
    const refreshedHideNote = page.getByRole("checkbox", {
      name: 'הסתר את שדה "משהו מהלב..."',
    });
    await expect(refreshedHideNote).toBeChecked();
    await refreshedHideNote.click();
    await expect.poll(async () =>
      (await getProfileDoc("admin_form_configs/requester_config"))?.hideNoteField,
    ).toBe(false);
    await page.getByRole("button", { name: "הבנתי" }).click();

    await page.getByRole("button", { name: "הוסף שדה לפונים" }).click();
    await page.getByLabel("תווית השדה (מה שהמשתמש רואה)").fill(initialLabel);
    await page.getByLabel(/מזהה השדה/).fill(fieldName);
    await page.getByRole("button", { name: "שמור שדה" }).click();
    await expect(page.getByText("שדה מותאם אישית נשמר בהצלחה.", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "הבנתי" }).click();

    let fieldRow = page.getByText(initialLabel, { exact: true }).locator("xpath=../..");
    await fieldRow.getByRole("button", { name: "ערוך" }).click();
    await page.getByLabel("תווית השדה (מה שהמשתמש רואה)").fill(updatedLabel);
    await page.getByLabel("טקסט מציין מקום (Placeholder)").fill("Answer for E2E");
    await page.getByRole("button", { name: "שמור שדה" }).click();
    await expect(page.getByText("שדה מותאם אישית נשמר בהצלחה.", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "הבנתי" }).click();
    await expect.poll(async () =>
      (await getProfileDoc("admin_form_configs/requester_config"))?.customFields,
    ).toEqual(expect.arrayContaining([
      expect.objectContaining({
        name: fieldName,
        label: updatedLabel,
        placeholder: "Answer for E2E",
      }),
    ]));

    await page.getByRole("button", { name: "התנתקות" }).click();
    await expect(page).toHaveURL("/login");
    await expect(page.getByRole("heading", { name: "התחברות" })).toBeVisible();
    await page.close();

    requesterContext = await browser.newContext();
    const requesterPage = await requesterContext.newPage();
    const requesterRegistrationPage = new RequesterRegistrationPage(requesterPage);
    await requesterRegistrationPage.goto();
    await requesterRegistrationPage.fillRequiredFields(email, TEST_PASSWORD, "Custom Field Requester");
    await requesterPage.getByLabel(updatedLabel).fill("Saved E2E answer");
    await requesterPage.getByLabel("סיבת הפנייה").fill("Testing the customized registration flow");
    await requesterRegistrationPage.acceptAgreements();
    await requesterRegistrationPage.submitButton.click();
    await expect(requesterPage.getByText("נרשמת בהצלחה!")).toBeVisible();
    const uid = await getAuthUserUid(email);
    if (!uid) throw new Error("Expected the emulator to create the custom-field requester.");
    expect((await getRequesterRegistrationData(uid)).profile).toMatchObject({
      [fieldName]: "Saved E2E answer",
    });

    const adminLogin = new LoginPage(requesterPage);
    await adminLogin.goto();
    await adminLogin.login(TEST_USERS.admin.email, TEST_PASSWORD);
    await expect(requesterPage.getByRole("heading", { name: "לוח ניהול" })).toBeVisible();
    await requesterPage.getByRole("button", { name: "שינוי תנאי הרשמה" }).click();
    fieldRow = requesterPage.getByText(updatedLabel, { exact: true }).locator("xpath=../..");
    requesterPage.once("dialog", (dialog) => dialog.accept());
    await fieldRow.getByRole("button", { name: "מחק" }).click();
    await expect(requesterPage.getByText("שדה מותאם אישית נמחק.", { exact: true })).toBeVisible();
    await requesterPage.getByRole("button", { name: "הבנתי" }).click();
    await expect.poll(async () =>
      (await getProfileDoc("admin_form_configs/requester_config"))?.customFields,
    ).not.toEqual(expect.arrayContaining([
      expect.objectContaining({ name: fieldName }),
    ]));
  } finally {
    try {
      await requesterContext?.close();
    } finally {
      await seedRequesterFormConfig();
    }
  }
});
