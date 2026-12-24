import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { AdminDashboardPage } from "./pages/AdminDashboardPage";
import {
  deleteTestAdminEvent,
  getAdminEventByName,
  getAdminEventNotifications,
  getManualMatchData,
  deleteDocument,
  seedProfileUser,
  seedDocument,
  seedWaitingRequest,
} from "./support/emulators";
import { PAST_EVENT, UPCOMING_EVENTS } from "./support/testEvents";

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
    isAvailable: true,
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
    await dashboard.matchSearch.fill(pair.requesterName);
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
  await page.getByRole("button", { name: "צור אירוע" }).click();
  await expect(page.getByText("יש למלא את כל השדות הנדרשים בצורה תקינה")).toBeVisible();
  await page.getByRole("button", { name: "הבנתי" }).click();
  const eventName = `E2E event ${randomUUID().slice(0, 8)}`;
  let createdEventId: string | undefined;
  try {
    await page.getByLabel(/שם האירוע/).fill(eventName);
    await page.getByLabel("מיקום *").fill("ירושלים");
    await page.getByLabel("פרטי התקשרות *").fill("0501234567");
    await page.getByLabel('דוא"ל *').fill("event@example.com");
    await page.getByLabel("תאריך ושעה *").fill("2099-12-30T12:00");
    await page.getByLabel("תיאור *").fill("תיאור אירוע לבדיקה");
    await page.getByRole("button", { name: "צור אירוע" }).click();
    await expect(page.getByText("אירוע נוצר בהצלחה!", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "הבנתי" }).click();

    const createdEvent = await getAdminEventByName(eventName);
    expect(createdEvent).toMatchObject({
      name: eventName,
      description: "תיאור אירוע לבדיקה",
      status: "scheduled",
    });
    if (!createdEvent) throw new Error("Created event was not found in Firestore");
    createdEventId = createdEvent.id;
    const originalScheduledAt = createdEvent.scheduledAt;
    expect(originalScheduledAt).toBeDefined();
    const notifications = await getAdminEventNotifications(createdEvent.id);
    expect(notifications).toEqual(expect.arrayContaining([
      expect.objectContaining({
        userId: pair.requester.uid,
        message: `אירוע חדש: ${eventName}`,
        link: `/events?eventId=${createdEvent.id}`,
        read: false,
      }),
      expect.objectContaining({
        userId: pair.volunteer.uid,
        message: `אירוע חדש: ${eventName}`,
        link: `/events?eventId=${createdEvent.id}`,
        read: false,
      }),
    ]));

    await dashboard.openTab("ניהול אירועים", "רשימת אירועים");
    const eventRow = page.getByRole("row").filter({ hasText: eventName });
    await expect(eventRow).toBeVisible();
    await page.getByPlaceholder("חיפוש אירועים...").fill(eventName);
    await eventRow.getByRole("button", { name: `ערוך את ${eventName}` }).click();
    await page.getByLabel("תיאור *").fill("תיאור אירוע שעודכן");
    await page.getByLabel("סטטוס", { exact: true }).selectOption("cancelled");
    await page.getByRole("button", { name: "שמור שינויים" }).click();
    await expect(page.getByText("האירוע עודכן בהצלחה!", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "הבנתי" }).click();

    await expect.poll(async () => {
      const updatedEvent = await getAdminEventByName(eventName);
      return {
        status: updatedEvent?.status,
        scheduledAt: updatedEvent?.scheduledAt,
      };
    }).toEqual({ status: "cancelled", scheduledAt: originalScheduledAt });
    await expect.poll(async () => {
      const currentNotifications = await getAdminEventNotifications(createdEvent.id);
      return currentNotifications.some(notification =>
        notification.message === `האירוע '${eventName}' בוטל.`);
    }).toBe(true);

    await page.getByRole("button", { name: `מחק את ${eventName}` }).click();
    await expect(page.getByText("האירוע נמחק בהצלחה", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "הבנתי" }).click();
    await expect.poll(() => getAdminEventByName(eventName)).toBeUndefined();
  } finally {
    await deleteTestAdminEvent(eventName, createdEventId);
  }
  await expect(page.getByRole("heading", { name: "רשימת אירועים", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "סטטיסטיקה", exact: true }).click();
  await expect(page.getByRole("heading", { name: "סטטיסטיקה", exact: true })).toBeVisible();
  const analyticsRegion = page.getByRole("region", { name: "סטטיסטיקה" });
  await expect(analyticsRegion.getByRole("button", { name: "ימים (שבוע אחרון)" })).toBeVisible();
  await expect(analyticsRegion.getByRole("button", { name: "התאמות", exact: true }))
    .toHaveAttribute("aria-pressed", "true");
  await dashboard.openTab("התאמות", /^התאמה כללית/);

  await expect(dashboard.requesters.getByRole("textbox")).toHaveValue(pair.requesterName);
  await expect(dashboard.volunteers.getByRole("combobox", { name: "כל הגילאים" })).toHaveValue("51+");
  await expect(dashboard.volunteers.getByRole("button", { name: pair.volunteerName })).toHaveAttribute("aria-pressed", "true");
  await expect(dashboard.createButton).toBeEnabled();
});

test.describe("in Israel time", () => {
  test.use({ timezoneId: "Asia/Jerusalem" });

  test("event edit modal shows local time, keeps invalid edits unsaved and discards them on cancel", async ({ page }) => {
    const [event] = UPCOMING_EVENTS;
    const dashboard = new AdminDashboardPage(page);
    await dashboard.goto();
    await dashboard.openTab("ניהול אירועים", "רשימת אירועים");
    await page.getByPlaceholder("חיפוש אירועים...").fill(event.name);
    const editButton = page.getByRole("button", { name: `ערוך את ${event.name}` });
    const dialog = page.getByRole("dialog", { name: "ערוך אירוע" });
    const nameInput = dialog.getByLabel("שם האירוע *");
    const timeInput = dialog.getByLabel("זמן האירוע *");

    await editButton.click();
    await expect(nameInput).toHaveValue(event.name);
    // Seeded with +02:00, which is Israel's offset in January.
    await expect(timeInput).toHaveValue(event.scheduledAt.slice(0, 16));
    await expect(dialog.getByLabel("מיקום האירוע *")).toHaveValue(event.location);
    await expect(dialog.getByLabel("סטטוס", { exact: true })).toHaveValue(event.status);

    await nameInput.fill("");
    await timeInput.fill("");
    await dialog.getByRole("button", { name: "שמור שינויים" }).click();
    await expect(dialog.getByText("שם האירוע הוא שדה חובה", { exact: true })).toBeVisible();
    await expect(dialog.getByText("זמן האירוע הוא שדה חובה", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "הבנתי" }).click();
    await dialog.getByRole("button", { name: "ביטול" }).click();
    await expect(dialog).toBeHidden();

    await editButton.click();
    await expect(nameInput).toHaveValue(event.name);
    await expect(timeInput).toHaveValue(event.scheduledAt.slice(0, 16));
    await dialog.getByRole("button", { name: "סגור" }).click();
    await expect(dialog).toBeHidden();
    expect(await getAdminEventByName(event.name)).toMatchObject({ id: event.id });
  });
});

test("finished-events filter lists only past events", async ({ page }) => {
  const dashboard = new AdminDashboardPage(page);
  await dashboard.goto();
  await dashboard.openTab("ניהול אירועים", "רשימת אירועים");
  await page.getByRole("combobox", { name: "סינון אירועים" }).selectOption("אירועים שהסתיימו");

  await expect(page.getByRole("row").filter({ hasText: PAST_EVENT.name })).toBeVisible();
  await expect(page.getByRole("row").filter({ hasText: UPCOMING_EVENTS[0].name })).toHaveCount(0);
});

test("selecting a requester offers manual matching only", async ({ page }) => {
  const pair = await seedPair();
  const dashboard = new AdminDashboardPage(page);
  await dashboard.goto();
  await dashboard.requesters.getByRole("button", { name: pair.requesterName }).click();
  await expect(page.getByRole("button", { name: "הצעות AI" })).toHaveCount(0);
  await expect(dashboard.createButton).toBeDisabled();
  await dashboard.volunteers.getByRole("button", { name: pair.volunteerName }).click();
  await expect(dashboard.createButton).toBeEnabled();
  const data = await getManualMatchData(pair.requester.uid, pair.volunteer.uid);
  expect(data.matches).toHaveLength(0);
  expect(data.requests).toHaveLength(0);
});

test("admin analytics chart shows the expected match count", async ({ page }) => {
  const matchId = `e2e-analytics-${randomUUID()}`;
  await seedDocument(`Matches/${matchId}`, {
    status: "active",
    startDate: new Date("2001-01-02T00:00:00.000Z"),
  });

  try {
    const dashboard = new AdminDashboardPage(page);
    await dashboard.goto();
    await page.getByRole("button", { name: "סטטיסטיקה", exact: true }).click();
    const region = page.getByRole("region", { name: "סטטיסטיקה" });
    await expect(region.getByRole("button", { name: "שנים (כל השנים)" })).toBeVisible();
    await region.getByRole("button", { name: "שנים (כל השנים)" }).click();
    await region.getByRole("button", { name: "התאמות", exact: true }).click();
    // Bars animate in and other tests' matches add years, so hover again until the
    // tooltip is the seeded year's. Parallel runs of this test may add to its count.
    await expect(async () => {
      await region.locator(".recharts-bar-rectangle").first().hover();
      await expect(region.locator(".recharts-tooltip-wrapper")).toContainText(/2001כמות : [1-9]/, { timeout: 1_000 });
    }).toPass();
  } finally {
    await deleteDocument(`Matches/${matchId}`);
  }
});
