import { expect, test, type Page } from "@playwright/test";
import { LoginPage } from "./pages/LoginPage";
import { randomUUID } from "node:crypto";
import {
  deleteDocument, getProfileDoc, seedDocument, seedMatchSession, seedProfileUser, seedSupervisedMatch, updateProfileDoc,
} from "./support/emulators";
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

test("volunteer completes a past session and its summary persists", async ({ page }) => {
  const [volunteer, requester] = await Promise.all([
    seedProfileUser(["Volunteers"], {
      fullName: "Vered Volunteer",
      approved: "true",
      personal: false,
    }),
    seedProfileUser(["Requesters"], { fullName: "Rina Requester" }),
  ]);
  const { matchId } = await seedSupervisedMatch(requester.uid, volunteer.uid);
  const sessionId = `e2e-session-${randomUUID()}`;
  await seedDocument(`Sessions/${sessionId}`, {
    matchId,
    requesterId: requester.uid,
    volunteerId: volunteer.uid,
    status: "scheduled",
    scheduledTime: new Date(Date.now() - 24 * 60 * 60 * 1000),
    createdAt: new Date(),
    durationMinutes: 45,
    location: "video",
    notes: "Past session to complete",
  });

  try {
    await login(page, volunteer.email);
    await expect(page.getByRole("heading", { name: "Rina Requester" })).toBeVisible();
    await page.getByRole("button", { name: "מפגשים להשלמה (1)" }).click();
    const sessionsDialog = page.getByRole("dialog", { name: "מפגשים להשלמה" });
    await sessionsDialog.getByRole("button", { name: "סמן כהושלם והוסף סיכום" }).click();
    const completionDialog = page.getByRole("dialog", { name: "סיכום מפגש" });
    await completionDialog.getByLabel("סיכום קצר של המפגש (יוצג למנהל בלבד)")
      .fill("Session completion verified by E2E");
    await completionDialog.getByRole("button", { name: "שמור סיכום וסמן כהושלם" }).click();

    await expect.poll(() => getProfileDoc(`Sessions/${sessionId}`)).toMatchObject({
      status: "completed",
      sessionSummary: "Session completion verified by E2E",
    });
    expect(await getProfileDoc(`Sessions/${sessionId}`)).toHaveProperty("completedAt");
    await sessionsDialog.getByRole("button", { name: "סגור חלון מפגשים" }).click();
    await page.getByRole("button", { name: "מפגשים שהושלמו (1)" }).click();
    await expect(page.getByRole("dialog", { name: "מפגשים שהושלמו" }))
      .toContainText("Session completion verified by E2E");
  } finally {
    await deleteDocument(`Sessions/${sessionId}`);
  }
});

test("the open requests list follows a requester's matching mode without a reload", async ({ page }) => {
  const reason = `Pool request ${randomUUID().slice(0, 8)}`;
  const [volunteer, requester] = await Promise.all([
    seedProfileUser(["Volunteers"], { fullName: "Vered Volunteer", approved: "true", personal: true }),
    seedProfileUser(["Requesters"], { fullName: "Rina Requester", personal: true, reason }),
  ]);
  await seedDocument(`Requests/${randomUUID()}`, {
    requesterId: requester.uid, volunteerId: null, status: "waiting_for_first_approval",
    matchId: null, declinedVolunteers: [],
  });
  await login(page, volunteer.email);
  await page.getByRole("button", { name: /^דפדוף בפונים/ }).click();
  await expect(page.getByRole("heading", { name: "דפדוף בפונים פתוחים" })).toBeVisible();
  await expect(page.getByText(reason, { exact: true })).toBeHidden();

  await updateProfileDoc(requester.profilePath, { personal: false });
  await expect(page.getByText(reason, { exact: true })).toBeVisible();
  await updateProfileDoc(requester.profilePath, { personal: true });
  await expect(page.getByText(reason, { exact: true })).toBeHidden();
});

test("a match cancelled while the volunteer watches leaves no errors behind", async ({ page }) => {
  const suffix = randomUUID().slice(0, 8);
  const requesterName = `Cancelled requester ${suffix}`;
  const [volunteer, requester] = await Promise.all([
    seedProfileUser(["Volunteers"], { fullName: `Watching volunteer ${suffix}`, approved: "true", personal: false }),
    seedProfileUser(["Requesters"], { fullName: requesterName }),
  ]);
  const { matchId } = await seedSupervisedMatch(requester.uid, volunteer.uid);
  await seedMatchSession(matchId);
  const errors: string[] = [];
  page.on("console", message => {
    if (message.type() === "error") errors.push(message.text());
  });

  const loginPage = new LoginPage(page);
  await loginPage.goto();
  await loginPage.login(volunteer.email, TEST_PASSWORD);
  const matchHeading = page.getByRole("heading", { name: requesterName });
  await expect(matchHeading).toBeVisible();

  // The rules revoke the card's session and unread-message listeners with the match.
  await deleteDocument(`Matches/${matchId}`);
  await expect(matchHeading).toBeHidden();
  // Nothing announces that a denial did not happen, so give a late one time to arrive.
  await page.waitForTimeout(2_000);
  await expect(page.getByText("שגיאה בטעינת המפגשים")).toHaveCount(0);
  expect(errors).toEqual([]);
});
