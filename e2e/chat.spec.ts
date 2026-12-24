import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { LoginPage } from "./pages/LoginPage";
import {
  getConversationMessages,
  getProfileDoc,
  getUserNotifications,
  seedConversationMessages,
  seedProfileUser,
} from "./support/emulators";
import { TEST_PASSWORD } from "./support/testUsers";

test("requester sees unread admin messages and can reply in chat", async ({ page }) => {
  const suffix = randomUUID().slice(0, 8);
  const conversationId = `requester-chat-${suffix}`;
  const requester = await seedProfileUser(["Requesters"], {
    fullName: `Chat requester ${suffix}`,
    conversationsWithAdminId: conversationId,
  });
  await seedConversationMessages(conversationId, [{
    id: `incoming-${suffix}`,
    text: "Unread admin message",
    senderId: "1",
    seenByOther: false,
    timestamp: new Date("2026-01-01T10:00:00.000Z"),
  }]);

  const loginPage = new LoginPage(page);
  await loginPage.goto();
  await loginPage.login(requester.email, TEST_PASSWORD);

  await expect(page).toHaveURL("/requester-dashboard");
  await expect(page.getByRole("heading", { name: /שלום/ })).toBeVisible();
  const openChat = page.getByRole("button", { name: /צאט עם מנהל/ });
  await expect(openChat.getByText("1", { exact: true })).toBeVisible();

  await openChat.click();
  await expect(page.getByText("Unread admin message", { exact: true })).toBeVisible();
  await expect(openChat.getByText("1", { exact: true })).toBeHidden();

  await page.getByPlaceholder("כתוב הודעה...").fill("Requester reply");
  await page.getByRole("button", { name: "שלח", exact: true }).click();
  await expect.poll(async () => {
    const messages = await getConversationMessages(conversationId);
    return messages.some(message => message.text === "Requester reply");
  }).toBe(true);
  // The message is announced in the inbox all admins share.
  await expect.poll(() => getUserNotifications("admins")).toContainEqual(expect.objectContaining({
    message: `הודעה חדשה בצ'אט עם מנהל מ־Chat requester ${suffix}`,
    link: `/admin-dashboard?chatWith=${requester.uid}`,
    read: false,
  }));
});

test("a requester's first admin chat shows new admin messages without a reload", async ({ page }) => {
  const suffix = randomUUID().slice(0, 8);
  const requester = await seedProfileUser(["Requesters"], { fullName: `First chat requester ${suffix}` });

  const loginPage = new LoginPage(page);
  await loginPage.goto();
  await loginPage.login(requester.email, TEST_PASSWORD);
  await expect(page.getByRole("heading", { name: /שלום/ })).toBeVisible();
  const openChat = page.getByRole("button", { name: /צאט עם מנהל/ });
  await openChat.click();
  await page.getByRole("button", { name: "סגור צ'אט" }).click();

  let conversationId = "";
  await expect.poll(async () => {
    conversationId = String((await getProfileDoc(requester.profilePath))?.conversationsWithAdminId ?? "");
    return conversationId;
  }).not.toBe("");
  await seedConversationMessages(conversationId, [{
    id: `admin-${suffix}`,
    text: "New admin message",
    senderId: "1",
    seenByOther: false,
    timestamp: new Date("2026-01-01T10:00:00.000Z"),
  }]);

  await expect(openChat.getByText("1", { exact: true })).toBeVisible();
});
