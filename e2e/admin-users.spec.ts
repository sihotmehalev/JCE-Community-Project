import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { AdminDashboardPage } from "./pages/AdminDashboardPage";
import {
  getConversationMessages,
  getManualMatchData,
  getProfileDoc,
  getUserNotifications,
  seedConversationMessages,
  seedProfileUser,
  seedSupervisedMatch,
} from "./support/emulators";

test("admin filters users, re-approves, chats, and deletes a user", async ({ page }) => {
  const suffix = randomUUID().slice(0, 8);
  const conversationId = `admin-chat-${suffix}`;
  const requesterName = `User chat ${suffix}`;
  const volunteerName = `Declined volunteer ${suffix}`;
  const requester = await seedProfileUser(["Requesters"], {
    fullName: requesterName,
    personal: true,
    conversationsWithAdminId: conversationId,
  });
  const volunteer = await seedProfileUser(["Volunteers"], {
    fullName: volunteerName,
    approved: "declined",
    personal: false,
  });
  await seedConversationMessages(conversationId, [{
    id: `incoming-${suffix}`,
    text: "Unread test message",
    senderId: requester.uid,
    seenByOther: false,
    timestamp: new Date("2026-01-01T10:00:00.000Z"),
  }]);

  const dashboard = new AdminDashboardPage(page);
  await dashboard.goto();
  await dashboard.openTab("ניהול משתמשים", /^כל המשתמשים/);
  const search = page.getByRole("textbox", { name: "חיפוש משתמש לפי שם או אימייל" });
  await search.fill(volunteerName);
  await expect(page.getByText(volunteerName, { exact: true })).toBeVisible();
  await expect(
    page.getByRole("table").getByRole("row").filter({ hasText: requesterName }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "אישור ✓" }).click();
  await expect.poll(async () => (await getProfileDoc(volunteer.profilePath))?.approved).toBe("true");
  await page.getByRole("button", { name: "הבנתי" }).click();

  await search.fill(requesterName);
  await page.getByRole("button", { name: `פתח צ'אט עם ${requesterName}` }).click();
  await expect(page.getByText("Unread test message", { exact: true })).toBeVisible();
  await page.getByPlaceholder("כתוב הודעה...").fill("Admin reply");
  await page.getByRole("button", { name: "שלח", exact: true }).click();
  await expect.poll(async () => {
    const messages = await getConversationMessages(conversationId);
    return messages.some(message => message.text === "Admin reply");
  }).toBe(true);
  expect(await getConversationMessages(conversationId)).toEqual(expect.arrayContaining([
    expect.objectContaining({ text: "Unread test message", seenByOther: true }),
    expect.objectContaining({ text: "Admin reply", senderId: "1", seenByOther: false }),
  ]));
  await expect.poll(() => getUserNotifications(requester.uid)).toEqual([
    expect.objectContaining({ message: "הודעה חדשה מהמנהל", link: "/requester-dashboard?chatWith=admin", read: false }),
  ]);

  await page.getByRole("button", { name: `מחק את ${requesterName}` }).click();
  await page.getByRole("button", { name: "אישור מחיקה" }).click();
  await expect(page.getByText("המשתמש נמחק בהצלחה", { exact: true })).toBeVisible();
  expect(await getProfileDoc(requester.profilePath)).toBeUndefined();
});

async function deleteUserFromTable(page: Page, fullName: string): Promise<void> {
  await page.getByRole("textbox", { name: "חיפוש משתמש לפי שם או אימייל" }).fill(fullName);
  await page.getByRole("button", { name: `מחק את ${fullName}` }).click();
  await page.getByRole("button", { name: "אישור מחיקה" }).click();
  await expect(page.getByText("המשתמש נמחק בהצלחה", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "הבנתי" }).click();
}

test("deleting matched users releases the other side of the match", async ({ page }) => {
  const suffix = randomUUID().slice(0, 8);
  const requesterName = `Matched requester ${suffix}`;
  const volunteerName = `Matched volunteer ${suffix}`;
  const requester = await seedProfileUser(["Requesters"], { fullName: requesterName, personal: true });
  const volunteer = await seedProfileUser(["Volunteers"], {
    fullName: volunteerName, approved: "true", personal: true,
  });
  const otherRequester = await seedProfileUser(["Requesters"], {
    fullName: `Other requester ${suffix}`, personal: true,
  });
  const otherVolunteer = await seedProfileUser(["Volunteers"], {
    fullName: `Other volunteer ${suffix}`, approved: "true", personal: true,
  });
  await seedSupervisedMatch(requester.uid, otherVolunteer.uid);
  const volunteerMatch = await seedSupervisedMatch(otherRequester.uid, volunteer.uid);

  const dashboard = new AdminDashboardPage(page);
  await dashboard.goto();
  await dashboard.openTab("ניהול משתמשים", /^כל המשתמשים/);

  await deleteUserFromTable(page, requesterName);
  const afterRequesterDelete = await getManualMatchData(requester.uid, otherVolunteer.uid);
  expect(afterRequesterDelete.requester).toBeUndefined();
  expect(afterRequesterDelete.matches).toEqual([]);
  expect(afterRequesterDelete.requests).toEqual([]);
  expect(afterRequesterDelete.volunteer?.activeMatchIds).toEqual([]);

  await deleteUserFromTable(page, volunteerName);
  const afterVolunteerDelete = await getManualMatchData(otherRequester.uid, volunteer.uid);
  expect(afterVolunteerDelete.volunteer).toBeUndefined();
  expect(afterVolunteerDelete.matches).toEqual([]);
  expect(afterVolunteerDelete.requester?.activeMatchId).toBeNull();
  expect(afterVolunteerDelete.requests).toEqual([expect.objectContaining({
    id: volunteerMatch.requestId,
    status: "waiting_for_first_approval",
    volunteerId: null,
    matchedAt: null,
    matchId: null,
  })]);
});
