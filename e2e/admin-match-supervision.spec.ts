import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { AdminDashboardPage } from "./pages/AdminDashboardPage";
import { getManualMatchData, seedMatchSession, seedProfileUser, seedSupervisedMatch } from "./support/emulators";

test("admin can inspect sessions and cancel a supervised match", async ({ page }) => {
  const suffix = randomUUID().slice(0, 8);
  const requesterName = `Supervised requester ${suffix}`;
  const volunteerName = `Supervised volunteer ${suffix}`;
  const requester = await seedProfileUser(["Requesters"], {
    fullName: requesterName,
    personal: true,
  });
  const volunteer = await seedProfileUser(["Volunteers"], {
    fullName: volunteerName,
    approved: "true",
    personal: false,
    activeMatchIds: [],
  });
  const { matchId, requestId } = await seedSupervisedMatch(requester.uid, volunteer.uid);
  await seedMatchSession(matchId);

  const dashboard = new AdminDashboardPage(page);
  await dashboard.goto();
  await dashboard.openTab("התאמות", /^פיקוח התאמות/);
  // Parallel specs share the emulator, so this match may not be on the first page of the table.
  await dashboard.matchSearch.fill(requesterName);
  const matchRow = page.getByRole("row").filter({ hasText: requesterName });
  await expect(matchRow).toContainText(volunteerName);
  await matchRow.getByRole("button", { name: `צפייה בפגישות עבור ${requesterName}` }).click();

  await expect(page.getByRole("heading", { name: "פירוט פגישות עבור התאמה" })).toBeVisible();
  await expect(page.getByRole("row", { name: /תאריך ושעה.*סיכום/ })).toBeVisible();
  await expect(page.getByRole("row").filter({ hasText: "הערת בדיקה" })).toBeVisible();
  await page.getByRole("button", { name: "צפייה" }).click();
  await expect(page.getByRole("heading", { name: "סיכום פגישה" })).toBeVisible();
  await expect(page.getByText("סיכום פגישה לבדיקה")).toBeVisible();
  await page.getByRole("button", { name: "סגור" }).click();
  await page.getByRole("button", { name: "חזור לרשימת ההתאמות" }).click();

  const refreshedMatchRow = page.getByRole("row").filter({ hasText: requesterName });
  await refreshedMatchRow.getByRole("button", { name: `ביטול התאמה עם ${requesterName}` }).click();
  await expect(page.getByRole("heading", { name: "ביטול התאמה" })).toBeVisible();
  await page.getByRole("button", { name: "אישור ביטול התאמה" }).click();
  await expect(page.getByText("ההתאמה בוטלה בהצלחה", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "הבנתי" }).click();

  const data = await getManualMatchData(requester.uid, volunteer.uid);
  expect(data.matches).toHaveLength(0);
  expect(data.requests).toEqual([
    expect.objectContaining({
      id: requestId,
      status: "waiting_for_first_approval",
      volunteerId: null,
      matchId: null,
    }),
  ]);
  expect(data.requester?.activeMatchId).toBeNull();
  expect(data.volunteer?.activeMatchIds).toEqual([]);
});
