import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { AdminDashboardPage } from "./pages/AdminDashboardPage";
import { getManualMatchData, getProfileDoc, seedApprovalRequest, seedProfileUser } from "./support/emulators";

test("admin can approve and decline volunteer and match requests", async ({ page, context }) => {
  const suffix = randomUUID().slice(0, 8);
  const volunteerToApproveName = `Approve volunteer ${suffix}`;
  const volunteerToDeclineName = `Decline volunteer ${suffix}`;
  const emails: string[] = [];
  await context.route("https://api.emailjs.com/**", route => {
    emails.push(route.request().postData() ?? "");
    return route.fulfill({ contentType: "text/plain", body: "OK" });
  });

  const volunteerToApprove = await seedProfileUser(["Volunteers"], {
    fullName: volunteerToApproveName, approved: "pending", personal: false,
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
  });
  const volunteerToDecline = await seedProfileUser(["Volunteers"], {
    fullName: volunteerToDeclineName, approved: "pending", personal: false,
    createdAt: new Date("2026-01-02T00:00:00.000Z"),
  });
  const approvedPair = await Promise.all([
    seedProfileUser(["Requesters"], { fullName: `Approve requester ${suffix}`, personal: true }),
    seedProfileUser(["Volunteers"], {
      fullName: `Approve match volunteer ${suffix}`, approved: "true", personal: false, activeMatchIds: [],
    }),
  ]);
  const declinedPair = await Promise.all([
    seedProfileUser(["Requesters"], { fullName: `Decline requester ${suffix}`, personal: true }),
    seedProfileUser(["Volunteers"], {
      fullName: `Decline match volunteer ${suffix}`, approved: "true", personal: false, activeMatchIds: [],
    }),
  ]);
  const approvedRequestId = await seedApprovalRequest(
    approvedPair[0].uid, approvedPair[1].uid, new Date("2026-01-01T00:00:00.000Z"),
  );
  const declinedRequestId = await seedApprovalRequest(
    declinedPair[0].uid, declinedPair[1].uid, new Date("2026-01-02T00:00:00.000Z"),
  );

  const dashboard = new AdminDashboardPage(page);
  await dashboard.goto();
  await dashboard.openTab("ניהול משתמשים", /^מתנדבים לאישור/);
  await page.getByRole("group", { name: volunteerToApproveName }).getByRole("button", { name: "אשר מתנדב" }).click();
  await expect(page.getByText("מתנדב אושר בהצלחה!", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "הבנתי" }).click();
  await page.getByRole("group", { name: volunteerToDeclineName }).getByRole("button", { name: "דחה מתנדב" }).click();
  await expect(page.getByText("מתנדב נדחה בהצלחה.", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "הבנתי" }).click();

  await dashboard.openTab("התאמות", /^התאמות ממתינות לאישור/);
  const matchToApprove = page.getByRole("group", {
    name: `Approve requester ${suffix} - Approve match volunteer ${suffix}`,
  });
  await expect(matchToApprove.getByText(approvedPair[0].email)).toBeVisible();
  await expect(matchToApprove.getByText(approvedPair[1].email)).toBeVisible();
  await matchToApprove.getByRole("button", { name: "אשר התאמה" }).click();
  await expect(page.getByText("הבקשה אושרה והתאמה נוצרה בהצלחה!", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "הבנתי" }).click();
  await page.getByRole("group", { name: new RegExp(`Decline requester ${suffix}`) }).getByRole("button", { name: "דחה התאמה" }).click();
  await expect(page.getByText("הבקשה נדחתה.", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "הבנתי" }).click();

  expect((await getProfileDoc(volunteerToApprove.profilePath))?.approved).toBe("true");
  expect((await getProfileDoc(volunteerToDecline.profilePath))?.approved).toBe("declined");
  const approvedData = await getManualMatchData(approvedPair[0].uid, approvedPair[1].uid);
  const declinedData = await getManualMatchData(declinedPair[0].uid, declinedPair[1].uid);
  expect(approvedData.requests).toEqual([
    expect.objectContaining({ id: approvedRequestId, status: "matched" }),
  ]);
  expect(approvedData.matches).toHaveLength(1);
  expect(approvedData.requester?.activeMatchId).toBe(approvedData.matches[0].id);
  expect(approvedData.volunteer?.activeMatchIds).toContain(approvedData.matches[0].id);
  expect(declinedData.requests).toEqual([
    expect.objectContaining({
      id: declinedRequestId,
      status: "waiting_for_first_approval",
      volunteerId: null,
      matchId: null,
      declinedVolunteers: [declinedPair[1].uid],
    }),
  ]);
  expect(declinedData.matches).toHaveLength(0);
  await expect.poll(() => emails.length).toBe(4);
});
