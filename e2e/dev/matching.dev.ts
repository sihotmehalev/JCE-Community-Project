import { expect, type Locator, type Page } from "@playwright/test";
import { AdminDashboardPage } from "../pages/AdminDashboardPage";
import { dismissAlert, findOnPages, test, type DevRun, type DevUser } from "./fixtures";

// Volunteer cards have no landmark; the unique name paragraph's parent is the card.
function volunteerCard(page: Page, volunteer: DevUser): Locator {
  return page.getByText(volunteer.fullName, { exact: true }).locator("..");
}

// Request cards are anonymous, so find this run's card by its unique reason and action button.
function requestCard(page: Page, requester: DevUser, action: string): Locator {
  return page.locator("div")
    .filter({ has: page.getByText(requester.reason, { exact: true }) })
    .filter({ has: page.getByRole("button", { name: action, exact: true }) })
    .last();
}

async function approvedVolunteer(dev: DevRun, adminPage: Page): Promise<{ volunteer: DevUser; page: Page }> {
  const page = await dev.newPage();
  const volunteer = await dev.register(page, "volunteer");
  await dev.approveVolunteer(adminPage, volunteer);
  await dev.login(page, volunteer);
  return { volunteer, page };
}

async function decideMatch(adminPage: Page, requester: DevUser, volunteer: DevUser, decision: "אשר התאמה" | "דחה התאמה") {
  await new AdminDashboardPage(adminPage).openTab("התאמות", /^התאמות ממתינות לאישור/);
  const card = adminPage.getByRole("group", { name: `${requester.fullName} - ${volunteer.fullName}` });
  await findOnPages(adminPage, card);
  await card.getByRole("button", { name: decision }).click();
}

async function sendChat(page: Page, text: string) {
  await page.getByPlaceholder("כתוב הודעה...").fill(text);
  await page.getByRole("button", { name: "שלח", exact: true }).click();
}

test("a direct request becomes a supervised match with chat, sessions and notifications", async ({ page, dev }) => {
  const requester = await dev.register(page, "requester");
  const adminPage = await dev.newPage();
  await dev.adminDashboard(adminPage);
  const { volunteer, page: volunteerPage } = await approvedVolunteer(dev, adminPage);

  await dev.login(page, requester);
  const card = volunteerCard(page, volunteer);
  await card.getByRole("button", { name: "פנה למתנדב/ת" }).click();
  await dismissAlert(page, "הבקשה נשלחה בהצלחה וממתינה לאישור");
  await card.getByRole("button", { name: "בטל בקשה" }).click();
  await dismissAlert(page, "הבקשה בוטלה בהצלחה");
  await card.getByRole("button", { name: "פנה למתנדב/ת" }).click();
  await dismissAlert(page, "הבקשה נשלחה בהצלחה וממתינה לאישור");

  await volunteerPage.getByRole("button", { name: /^בקשות ישירות/ }).click();
  await requestCard(volunteerPage, requester, "אשר").getByRole("button", { name: "אשר", exact: true }).click();
  await dismissAlert(volunteerPage, "הבקשה התקבלה בהצלחה");
  await page.getByRole("button", { name: "בקשות ממתינות לאישור מנהל (1)" }).click();
  await expect(page.getByText(volunteer.fullName, { exact: true })).toBeVisible();

  await decideMatch(adminPage, requester, volunteer, "אשר התאמה");
  await dismissAlert(adminPage, "הבקשה אושרה והתאמה נוצרה בהצלחה!");
  const match = await dev.match(requester, volunteer);
  expect(await dev.read(requester)).toMatchObject({ activeMatchId: match.id });
  expect(await dev.read(volunteer)).toMatchObject({ activeMatchIds: [match.id] });

  const requesterText = `Requester says hi ${dev.id}`;
  const volunteerText = `Volunteer replies ${dev.id}`;
  await page.getByRole("button", { name: "השיבוץ הנוכחי שלי (1)" }).click();
  await page.getByRole("button", { name: /פתח שיחה/ }).click();
  await sendChat(page, requesterText);
  // The bell's notification opens the match chat once: closing it must not reopen it.
  await volunteerPage.getByRole("navigation").locator("button:has(svg.lucide-bell)").click();
  await volunteerPage.getByText(`הודעה חדשה מ־${requester.fullName}`, { exact: true }).click();
  await expect(volunteerPage.getByText(requesterText, { exact: true })).toBeVisible();
  await expect(volunteerPage).not.toHaveURL(/chatWith/);
  await sendChat(volunteerPage, volunteerText);
  await expect(page.getByText(volunteerText, { exact: true })).toBeVisible();
  const closeVolunteerChat = volunteerPage.getByRole("button", { name: "סגור צ'אט" });
  await closeVolunteerChat.click();
  await volunteerPage.getByRole("button", { name: /^שיבוצים פעילים/ }).click();
  await expect(closeVolunteerChat).toBeHidden();

  const sessionNote = `Dev session ${dev.id}`;
  await volunteerPage.getByRole("button", { name: "קבע מפגש", exact: true }).click();
  await volunteerPage.getByLabel("תאריך ושעה").fill("2099-01-02T10:30");
  await volunteerPage.getByLabel("הערות למפגש").fill(sessionNote);
  await volunteerPage.locator("form").getByRole("button", { name: "קבע מפגש", exact: true }).click();
  await dismissAlert(volunteerPage, "המפגש נקבע בהצלחה!");
  await expect.poll(async () => (await dev.match(requester, volunteer)).get("totalSessions")).toBe(1);

  await page.getByRole("button", { name: "סגור צ'אט" }).click();
  await page.getByRole("button", { name: "מפגשים מתוכננים (1)" }).click();
  await expect(page.getByRole("dialog", { name: "מפגשים מתוכננים" })).toContainText(sessionNote);
  await page.reload();
  await expect(page.getByRole("heading", { name: /שלום/ })).toBeVisible();
  const bell = page.getByRole("navigation").locator("button:has(svg.lucide-bell)");
  await bell.click();
  await expect(page.getByText(/קבע\/ה פגישה חדשה/)).toBeVisible();
  await page.getByText("נקה הכל", { exact: true }).click();
  // The menu shows that it is empty, then closes once the deletion is saved: reopen it if it already closed.
  const empty = page.getByText("אין התראות", { exact: true });
  await expect(async () => {
    if (!(await empty.isVisible())) await bell.click();
    await expect(empty).toBeVisible({ timeout: 1_000 });
  }).toPass();

  const dashboard = new AdminDashboardPage(adminPage);
  await dashboard.openTab("התאמות", /^פיקוח התאמות/);
  await dashboard.matchSearch.fill(requester.fullName);
  const row = adminPage.getByRole("row").filter({ hasText: requester.fullName });
  await expect(row).toContainText(volunteer.fullName);
  await row.getByRole("button", { name: `צפייה בפגישות עבור ${requester.fullName}` }).click();
  await expect(adminPage.getByRole("row").filter({ hasText: sessionNote })).toBeVisible();
  await adminPage.getByRole("button", { name: "חזור לרשימת ההתאמות" }).click();
  await row.getByRole("button", { name: `ביטול התאמה עם ${requester.fullName}` }).click();
  await adminPage.getByRole("button", { name: "אישור ביטול התאמה" }).click();
  await dismissAlert(adminPage, "ההתאמה בוטלה בהצלחה");

  expect(await dev.records("Matches", "requesterId", requester.uid)).toHaveLength(0);
  expect((await dev.records("Requests", "requesterId", requester.uid)).map(request => request.data()))
    .toEqual([expect.objectContaining({ status: "waiting_for_first_approval", volunteerId: null, matchId: null })]);
  expect(await dev.read(requester)).toMatchObject({ activeMatchId: null });
  expect(await dev.read(volunteer)).toMatchObject({ activeMatchIds: [] });
  await expect(page.getByRole("button", { name: "השיבוץ הנוכחי שלי (0)" })).toBeVisible();
});

test("volunteers decline and take requests, and an admin declines, matches and deletes", async ({ page, dev }) => {
  const requester = await dev.register(page, "requester");
  const adminPage = await dev.newPage();
  const dashboard = await dev.adminDashboard(adminPage);
  const decliner = await approvedVolunteer(dev, adminPage);
  const taker = await approvedVolunteer(dev, adminPage);

  await dev.login(page, requester);
  await volunteerCard(page, decliner.volunteer).getByRole("button", { name: "פנה למתנדב/ת" }).click();
  await dismissAlert(page, "הבקשה נשלחה בהצלחה וממתינה לאישור");
  await decliner.page.getByRole("button", { name: /^בקשות ישירות/ }).click();
  await requestCard(decliner.page, requester, "דחה").getByRole("button", { name: "דחה", exact: true }).click();
  await dismissAlert(decliner.page, "הבקשה נדחתה בהצלחה");
  await expect(volunteerCard(page, decliner.volunteer)).toBeHidden();
  // Manual matching only offers volunteers who let the admin assign them.
  await decliner.page.getByRole("button", { name: "בחירה עצמית" }).click();
  await expect.poll(async () => (await dev.read(decliner.volunteer))?.personal).toBe(false);

  await page.getByRole("button", { name: "פנייה ישירה למתנדב" }).click();
  await expect.poll(async () => (await dev.read(requester))?.personal).toBe(false);
  await taker.page.getByRole("button", { name: /^דפדוף בפונים/ }).click();
  await requestCard(taker.page, requester, "קח פונה זה").getByRole("button", { name: "קח פונה זה" }).click();
  await dismissAlert(taker.page, "הבקשה נלקחה בהצלחה");

  await decideMatch(adminPage, requester, taker.volunteer, "דחה התאמה");
  await dismissAlert(adminPage, "הבקשה נדחתה.");
  const [request] = await dev.records("Requests", "requesterId", requester.uid);
  expect(request.data()).toMatchObject({
    status: "waiting_for_first_approval", volunteerId: null, matchId: null,
  });
  expect(request.get("declinedVolunteers")).toEqual(
    expect.arrayContaining([decliner.volunteer.uid, taker.volunteer.uid]),
  );
  // Manual matching only offers requesters in direct mode.
  await page.getByRole("button", { name: "פנייה ישירה למתנדב" }).click();
  await expect.poll(async () => (await dev.read(requester))?.personal).toBe(true);

  await adminPage.reload();
  await expect(adminPage.getByRole("heading", { name: "לוח ניהול" })).toBeVisible();
  await dashboard.openTab("התאמות", /^התאמה כללית/);
  await dashboard.selectPair(requester.fullName, decliner.volunteer.fullName);
  await dashboard.createButton.click();
  await dismissAlert(adminPage, "התאמה נוצרה בהצלחה!");
  const match = await dev.match(requester, decliner.volunteer);
  expect(await dev.read(requester)).toMatchObject({ activeMatchId: match.id });
  await page.reload();
  await expect(page.getByRole("button", { name: "השיבוץ הנוכחי שלי (1)" })).toBeVisible();

  await dashboard.openTab("ניהול משתמשים", /^כל המשתמשים/);
  await adminPage.getByRole("textbox", { name: "חיפוש משתמש לפי שם או אימייל" }).fill(requester.fullName);
  await adminPage.getByRole("button", { name: `מחק את ${requester.fullName}` }).click();
  await adminPage.getByRole("button", { name: "אישור מחיקה" }).click();
  await dismissAlert(adminPage, "המשתמש נמחק בהצלחה");
  expect(await dev.read(requester)).toBeUndefined();
  expect(await dev.records("Matches", "requesterId", requester.uid)).toHaveLength(0);
  expect(await dev.records("Requests", "requesterId", requester.uid)).toHaveLength(0);
  expect(await dev.read(decliner.volunteer)).toMatchObject({ activeMatchIds: [] });
});
