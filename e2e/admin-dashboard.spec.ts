import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { AdminDashboardPage } from "./pages/AdminDashboardPage";
import { getManualMatchData, seedProfileUser, seedWaitingRequest } from "./support/emulators";

async function seedPair() {
  const suffix = randomUUID().slice(0, 8);
  const requesterName = `Requester ${suffix}`;
  const volunteerName = `Volunteer ${suffix}`;
  const requester = await seedProfileUser(["Requesters"], {
    fullName: requesterName, personal: true, age: "60", gender: "נקבה", maritalStatus: "נשוי/אה",
  });
  const volunteer = await seedProfileUser(["Volunteers"], {
    fullName: volunteerName, personal: false, approved: "true", age: "65",
    gender: "נקבה", profession: "מורה", maritalStatus: "נשוי/אה", activeMatchIds: [],
  });
  return { requester, volunteer, requesterName, volunteerName };
}

for (const withRequest of [false, true]) {
  test(`manual matching ${withRequest ? "reuses a waiting request" : "creates a request"} and persists all links`, async ({
    page, context,
  }) => {
    const emails: string[] = [];
    await context.route("https://api.emailjs.com/**", route => {
      emails.push(route.request().postData() ?? "");
      return route.fulfill({ contentType: "text/plain", body: "OK" });
    });
    const pair = await seedPair();
    const waitingId = withRequest ? await seedWaitingRequest(pair.requester.uid) : undefined;
    const dashboard = new AdminDashboardPage(page);
    await dashboard.goto();
    await dashboard.selectPair(pair.requesterName, pair.volunteerName);
    await dashboard.createButton.click();
    await expect(page.getByText("התאמה נוצרה בהצלחה!", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "הבנתי" }).click();
    await expect(dashboard.createButton).toBeDisabled();
    await expect(dashboard.requesters.getByRole("button", { name: pair.requesterName })).toHaveCount(0);

    const data = await getManualMatchData(pair.requester.uid, pair.volunteer.uid);
    expect(data.matches).toHaveLength(1);
    expect(data.requests).toHaveLength(1);
    const [match] = data.matches;
    const [request] = data.requests;
    expect(match).toMatchObject({
      requesterId: pair.requester.uid, volunteerId: pair.volunteer.uid,
      requestId: request.id, status: "active", totalSessions: 0,
    });
    expect(request).toMatchObject({
      requesterId: pair.requester.uid, volunteerId: pair.volunteer.uid, matchId: match.id, status: "matched",
    });
    if (waitingId) expect(request.id).toBe(waitingId);
    expect(data.requester?.activeMatchId).toBe(match.id);
    expect(data.volunteer?.activeMatchIds).toEqual([match.id]);
    expect(data.notifications).toEqual(expect.arrayContaining([
      expect.objectContaining({ userId: pair.requester.uid, link: "/requester-dashboard", read: false }),
      expect.objectContaining({ userId: pair.volunteer.uid, link: "/volunteer-dashboard", read: false }),
    ]));
    await expect.poll(() => emails.length).toBe(2);
    await page.reload();
    await dashboard.openTab("התאמות", /^פיקוח התאמות/);
    const row = page.getByRole("row").filter({ hasText: pair.requesterName });
    await expect(row).toContainText(pair.volunteerName);
  });
}

test("matching filters and selections survive tab changes while other admin tabs remain accessible", async ({ page }) => {
  const pair = await seedPair();
  const dashboard = new AdminDashboardPage(page);
  await dashboard.goto();
  await dashboard.selectPair(pair.requesterName, pair.volunteerName);
  await dashboard.volunteers.getByRole("combobox", { name: "כל הגילאים" }).selectOption("51+");

  await dashboard.openTab("ניהול משתמשים", /^כל המשתמשים/);
  await expect(page.getByRole("heading", { name: "כל המשתמשים במערכת" })).toBeVisible();
  await dashboard.openTab("ניהול משתמשים", /^מתנדבים לאישור/);
  await expect(page.getByRole("heading", { name: "מתנדבים ממתינים לאישור" })).toBeVisible();
  await dashboard.openTab("התאמות", /^התאמות ממתינות לאישור/);
  await expect(page.getByRole("heading", { name: "התאמות ממתינות לאישור", exact: true })).toBeVisible();
  await dashboard.navigation.getByRole("button", { name: "שינוי תנאי הרשמה" }).click();
  await expect(page.getByRole("heading", { name: "טופס פונים", exact: true })).toBeVisible();
  await dashboard.openTab("ניהול אירועים", "יצירת אירוע");
  await expect(page.getByRole("heading", { name: "יצירת אירוע חדש" })).toBeVisible();
  await dashboard.openTab("ניהול אירועים", "רשימת אירועים");
  await expect(page.getByRole("heading", { name: "רשימת אירועים", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "סטטיסטיקה", exact: true }).click();
  await expect(page.getByRole("heading", { name: "סטטיסטיקה", exact: true })).toBeVisible();
  await dashboard.openTab("התאמות", /^התאמה כללית/);

  await expect(dashboard.requesters.getByRole("textbox")).toHaveValue(pair.requesterName);
  await expect(dashboard.volunteers.getByRole("combobox", { name: "כל הגילאים" })).toHaveValue("51+");
  await expect(dashboard.volunteers.getByRole("button", { name: pair.volunteerName })).toHaveAttribute("aria-pressed", "true");
  await expect(dashboard.createButton).toBeEnabled();
});
