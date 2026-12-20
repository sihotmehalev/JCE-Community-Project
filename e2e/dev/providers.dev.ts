import { expect, type Page, type Response } from "@playwright/test";
import { collection, doc, setDoc } from "firebase/firestore";
import { LoginPage } from "../pages/LoginPage";
import { dismissAlert, findOnPages, test, type DevRun, type DevUser } from "./fixtures";
import { env } from "./verifyDev";

function qaInbox(key: "DEV_E2E_INBOX" | "DEV_E2E_VOLUNTEER_INBOX" = "DEV_E2E_INBOX"): string {
  const inbox = env[key];
  if (!inbox || !/^[^@\s]+@[^@\s]+$/.test(inbox)) {
    throw new Error(`Set ${key} to a QA mailbox that supports plus addressing.`);
  }
  return inbox;
}

type MailMode = "preview" | "deliver";

async function checkEmails(
  page: Page, requester: DevUser, volunteer: DevUser, template: string, mode: MailMode, createMatch: () => Promise<void>,
) {
  const recipients = new Map([
    [requester.email, { name: requester.fullName, partner: volunteer.fullName }],
    [volunteer.email, { name: volunteer.fullName, partner: requester.fullName }],
  ]);
  const responses: Response[] = [];
  // Only this page may override the default block, once per test recipient and template.
  const endpoint = "https://api.emailjs.com/api/v1.0/email/send";
  await page.route(endpoint, route => {
    const { template_id, template_params } = route.request().postDataJSON();
    const recipient = template_params?.userEmail;
    const expected = recipients.get(recipient);
    if (template_id !== template || !expected || template_params.userName !== expected.name ||
        template_params.matchedUserName !== expected.partner) {
      return route.abort("blockedbyclient");
    }
    recipients.delete(recipient);
    return mode === "deliver" ? route.continue() : route.abort("blockedbyclient");
  });
  const onResponse = (response: Response) => {
    if (response.url() === endpoint && response.request().method() === "POST") responses.push(response);
  };
  page.on("response", onResponse);
  try {
    await createMatch();
    await expect.poll(() => recipients.size, "One correctly addressed request per role").toBe(0);
    if (mode === "preview") {
      expect(responses).toHaveLength(0);
      return;
    }
    await expect.poll(() => responses.length, "EmailJS responses for both QA addresses").toBe(2);
    for (const response of responses) {
      if (response.status() === 412 && (await response.text()).includes("Gmail_API: Invalid grant")) {
        throw new Error("EmailJS HTTP 412: the sender must reconnect Gmail under Email Services in EmailJS.");
      }
    }
    expect(responses.map(response => response.status())).toEqual([200, 200]);
  } finally {
    page.off("response", onResponse);
    await page.unroute(endpoint);
  }
}

test("@interactive @google an unregistered Google account is turned away and its Auth account removed", async ({ page }) => {
  const login = new LoginPage(page);
  await login.goto();
  const deletions: number[] = [];
  page.on("response", response => {
    if (response.request().method() === "POST" &&
        response.url().startsWith("https://identitytoolkit.googleapis.com/v1/accounts:delete?")) {
      deletions.push(response.status());
    }
  });
  const [popup] = await Promise.all([page.waitForEvent("popup"), login.googleButton.click()]);
  console.log("Choose a Google account not registered on Dev. If Google warns, close the popup; do not bypass it.");
  await popup.waitForEvent("close", { timeout: 90_000 });

  await expect(login.alert("לא נמצאו נתוני משתמש במערכת.")).toBeVisible();
  expect(deletions, "Firebase deleted the unregistered Auth account").toEqual([200]);
});

test("@interactive @mail Firebase accepts a password reset for a QA requester", async ({ page, dev }) => {
  const requester = await dev.register(page, "requester", qaInbox());
  const login = new LoginPage(page);
  await login.goto();
  await login.emailInput.fill(requester.email);
  const [reset] = await Promise.all([
    page.waitForResponse(response => response.request().method() === "POST" &&
      response.url().startsWith("https://identitytoolkit.googleapis.com/v1/accounts:sendOobCode?")),
    login.forgotPasswordButton.click(),
  ]);
  expect(reset.ok()).toBe(true);
  const { requestType, email } = reset.request().postDataJSON();
  expect(requestType).toBe("PASSWORD_RESET");
  expect(email === requester.email, "Reset targets only the temporary requester").toBe(true);
  await dismissAlert(page, "נשלח אליך אימייל לאיפוס סיסמה.");
  test.info().annotations.push({ type: "check inbox", description: `Password reset sent to ${requester.email}` });
});

async function verifyMatchMail(page: Page, dev: DevRun, mode: MailMode) {
  const requesterInbox = qaInbox();
  const volunteerInbox = env.DEV_E2E_VOLUNTEER_INBOX ? qaInbox("DEV_E2E_VOLUNTEER_INBOX") : requesterInbox;
  if (requesterInbox.toLowerCase() === volunteerInbox.toLowerCase()) {
    console.info("Both match messages target one QA inbox. Set DEV_E2E_VOLUNTEER_INBOX for a second inbox.");
  }
  const template = env.REACT_APP_EMAILJS_TEMPLATE_ID_MATCH;
  for (const name of ["SERVICE_ID", "PUBLIC_KEY", "TEMPLATE_ID_MATCH"]) {
    const value = env[`REACT_APP_EMAILJS_${name}`];
    if (!value || value.startsWith("your_")) throw new Error(`Configure REACT_APP_EMAILJS_${name} in .env`);
  }
  const requester = await dev.register(page, "requester", requesterInbox);
  const adminPage = await dev.newPage();
  const dashboard = await dev.adminDashboard(adminPage);
  const volunteerPage = await dev.newPage();
  const volunteer = await dev.register(volunteerPage, "volunteer", volunteerInbox);
  await dev.approveVolunteer(adminPage, volunteer);
  await dev.login(volunteerPage, volunteer);
  await volunteerPage.getByRole("button", { name: "בחירה עצמית" }).click();
  await expect.poll(async () => (await dev.read(volunteer))?.personal).toBe(false);

  await dashboard.openTab("התאמות", /^התאמה כללית/);
  await dashboard.selectPair(requester.fullName, volunteer.fullName);
  await checkEmails(adminPage, requester, volunteer, template, mode, async () => {
    await dashboard.createButton.click();
    await dismissAlert(adminPage, "התאמה נוצרה בהצלחה!");
  });
  await dev.match(requester, volunteer);
}

test("@interactive @preview verify match recipients without sending mail", async ({ page, dev }) => {
  await verifyMatchMail(page, dev, "preview");
});

test("@interactive @mail EmailJS accepts both manual match emails", async ({ page, dev }) => {
  await verifyMatchMail(page, dev, "deliver");
});

test("@interactive @mail EmailJS accepts both match decline emails", async ({ page, dev }) => {
  const requesterInbox = qaInbox();
  const volunteerInbox = env.DEV_E2E_VOLUNTEER_INBOX
    ? qaInbox("DEV_E2E_VOLUNTEER_INBOX")
    : requesterInbox;
  const template = env.REACT_APP_EMAILJS_TEMPLATE_ID_DECLINE;
  for (const name of ["SERVICE_ID", "PUBLIC_KEY", "TEMPLATE_ID_DECLINE"]) {
    const value = env[`REACT_APP_EMAILJS_${name}`];
    if (!value || value.startsWith("your_")) {
      throw new Error(`Configure REACT_APP_EMAILJS_${name} in .env`);
    }
  }

  const requester = await dev.register(page, "requester", requesterInbox);
  const adminPage = await dev.newPage();
  const dashboard = await dev.adminDashboard(adminPage);
  const volunteerPage = await dev.newPage();
  const volunteer = await dev.register(volunteerPage, "volunteer", volunteerInbox);
  await dev.approveVolunteer(adminPage, volunteer);

  const request = doc(collection(dev.db, "Requests"));
  await setDoc(request, {
    requesterId: requester.uid,
    volunteerId: volunteer.uid,
    status: "waiting_for_admin_approval",
    personal: true,
    createdAt: new Date(),
  });
  await dashboard.openTab("התאמות", /^התאמות ממתינות לאישור/);
  const requestGroup = adminPage.getByRole("group", {
    name: `${requester.fullName} - ${volunteer.fullName}`,
  });
  await findOnPages(adminPage, requestGroup);

  await checkEmails(adminPage, requester, volunteer, template, "deliver", async () => {
    await requestGroup.getByRole("button", { name: "דחה התאמה" }).click();
    await dismissAlert(adminPage, "הבקשה נדחתה.");
  });
  const [declinedRequest] = await dev.records("Requests", "requesterId", requester.uid);
  expect(declinedRequest.data()).toMatchObject({
    status: "waiting_for_first_approval",
    volunteerId: null,
    matchId: null,
  });
});
