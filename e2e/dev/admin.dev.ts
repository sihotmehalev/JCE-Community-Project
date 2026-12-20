import { expect, type Page } from "@playwright/test";
import { EventsPage, INTEREST } from "../pages/EventsPage";
import { test, type DevUser } from "./fixtures";

async function messageAdmin(page: Page, text: string) {
  await page.getByRole("button", { name: /צאט עם מנהל/ }).click();
  await page.getByPlaceholder("כתוב הודעה...").fill(text);
  await page.getByRole("button", { name: "שלח", exact: true }).click();
  await expect(page.getByText(text, { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "סגור צ'אט" }).click();
}

async function replyAsAdmin(adminPage: Page, user: DevUser, incoming: string, reply: string) {
  await adminPage.getByRole("textbox", { name: "חיפוש משתמש לפי שם או אימייל" }).fill(user.fullName);
  await adminPage.getByRole("button", { name: `פתח צ'אט עם ${user.fullName}` }).click();
  await expect(adminPage.getByText(incoming, { exact: true })).toBeVisible();
  await adminPage.getByPlaceholder("כתוב הודעה...").fill(reply);
  await adminPage.getByRole("button", { name: "שלח", exact: true }).click();
  await expect(adminPage.getByText(reply, { exact: true })).toBeVisible();
  await adminPage.getByRole("button", { name: "סגור צ'אט" }).click();
}

// The requester and volunteer admin chats load once when opened, so reload to read the reply.
async function readAdminReply(page: Page, reply: string) {
  await page.reload();
  await expect(page.getByRole("heading", { name: /שלום/ })).toBeVisible();
  const openChat = page.getByRole("button", { name: /צאט עם מנהל/ });
  await expect(openChat.getByText("1", { exact: true })).toBeVisible();
  await openChat.click();
  await expect(page.getByText(reply, { exact: true })).toBeVisible();
}

test("requesters and volunteers chat with the admin", async ({ page, dev }) => {
  const requester = await dev.register(page, "requester");
  const adminPage = await dev.newPage();
  const dashboard = await dev.adminDashboard(adminPage);
  const volunteerPage = await dev.newPage();
  const volunteer = await dev.register(volunteerPage, "volunteer");
  await dev.approveVolunteer(adminPage, volunteer);
  await dev.login(page, requester);
  await dev.login(volunteerPage, volunteer);

  const fromRequester = `Requester to admin ${dev.id}`;
  const fromVolunteer = `Volunteer to admin ${dev.id}`;
  await messageAdmin(page, fromRequester);
  await messageAdmin(volunteerPage, fromVolunteer);

  await adminPage.reload();
  await expect(adminPage.getByRole("heading", { name: "לוח ניהול" })).toBeVisible();
  await dashboard.openTab("ניהול משתמשים", /^כל המשתמשים/);
  await replyAsAdmin(adminPage, requester, fromRequester, `Admin to requester ${dev.id}`);
  await replyAsAdmin(adminPage, volunteer, fromVolunteer, `Admin to volunteer ${dev.id}`);

  await readAdminReply(page, `Admin to requester ${dev.id}`);
  await readAdminReply(volunteerPage, `Admin to volunteer ${dev.id}`);
});

test("a signed-in requester marks and removes interest in an event", async ({ page, dev }) => {
  const requester = await dev.register(page, "requester");
  const event = await dev.createEvent();
  await dev.login(page, requester);

  const events = new EventsPage(page);
  await events.goto();
  await events.interestButton(event.name, INTEREST.mark).click();
  await expect(events.interestButton(event.name, INTEREST.unmark)).toBeVisible();
  await expect.poll(async () => (await dev.records("Events", "name", event.name))[0]?.get("interestedUsers"))
    .toEqual([requester.uid]);

  await events.interestButton(event.name, INTEREST.unmark).click();
  await expect(events.interestButton(event.name, INTEREST.mark)).toBeVisible();
  await expect.poll(async () => (await dev.records("Events", "name", event.name))[0]?.get("interestedUsers"))
    .toEqual([]);
});
