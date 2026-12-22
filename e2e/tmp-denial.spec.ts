// Temporary investigation spec; not part of the suite.
import { expect, test } from "@playwright/test";
import { deleteApp, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { LoginPage } from "./pages/LoginPage";
import { PROJECT_ID, seedMatchSession, seedProfileUser, seedSupervisedMatch } from "./support/emulators";
import { TEST_PASSWORD } from "./support/testUsers";

test("console errors around a match cancelled while the volunteer watches", async ({ page }) => {
  const [volunteer, requester] = await Promise.all([
    seedProfileUser(["Volunteers"], { fullName: "Vered Volunteer", approved: "true", personal: false }),
    seedProfileUser(["Requesters"], { fullName: "Rina Requester" }),
  ]);
  const { matchId } = await seedSupervisedMatch(requester.uid, volunteer.uid);
  await seedMatchSession(matchId);
  const log: string[] = [];
  let phase = "before-cancel";
  page.on("console", message => {
    if (message.type() === "error") log.push(`[${phase}] ${message.text().slice(0, 160)}`);
  });
  const loginPage = new LoginPage(page);
  await loginPage.goto();
  await loginPage.login(volunteer.email, TEST_PASSWORD);
  await expect(page.getByRole("heading", { name: "Rina Requester" })).toBeVisible();
  await page.waitForTimeout(3000);

  phase = "after-cancel";
  const app = initializeApp({ projectId: PROJECT_ID }, `tmp-${matchId}`);
  await getFirestore(app).doc(`Matches/${matchId}`).delete();
  await deleteApp(app);
  await expect(page.getByRole("heading", { name: "Rina Requester" })).toBeHidden();
  await page.waitForTimeout(3000);
  console.log(`CONSOLE ERRORS:\n${log.join("\n") || "(none)"}`);
});
