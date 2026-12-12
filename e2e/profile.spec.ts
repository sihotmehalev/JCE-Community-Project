import { expect, test } from "@playwright/test";
import { ProfilePage } from "./pages/ProfilePage";
import {
  getProfileDoc,
  seedProfileUser,
  updateProfileDoc,
  type SeededProfileUser,
} from "./support/emulators";

const SAVED = "הפרטים עודכנו בהצלחה";
const INVALID_PHONE = "מספר הטלפון חייב להכיל 10 ספרות בדיוק.";

const REQUESTER_PROFILE = {
  fullName: "Rina Profile",
  phone: "0501234567",
  gender: "non-binary",
  chatPref: ["טלפון", "וידאו"],
  preferredSupport: "שינה",
  agree4: true,
  declinedVolunteers: [],
};

let profilePage: ProfilePage;

test.beforeEach(({ page }) => {
  profilePage = new ProfilePage(page);
});

test.describe("requester profile", () => {
  let requester: SeededProfileUser;

  test.beforeEach(async () => {
    requester = await seedProfileUser(["Requesters"], REQUESTER_PROFILE);
    await profilePage.signInAndOpen(requester.email, "/requester-dashboard");
  });

  test("shows the requester sections, admin custom fields and stored 'other' values", async ({
    page,
  }) => {
    await expect(profilePage.section("פרטים אישיים")).toContainText("non-binary");
    await expect(profilePage.section("פרטים אישיים")).toContainText(requester.email);
    await expect(profilePage.section("העדפות ופרטי פנייה")).toContainText(
      "טלפון, וידאו",
    );
    await expect(profilePage.section("מידע נוסף")).toContainText(
      "תחום תמיכה נוסף:",
    );
    await expect(profilePage.section("מידע נוסף")).toContainText("שינה");
    await expect(profilePage.section("פרטי התנדבות")).toHaveCount(0);
    await expect(page.getByText("agree4")).toHaveCount(0);

    await profilePage.editButton.click();
    await expect(profilePage.select("מגדר")).toHaveValue("non-binary");
  });

  test("saves only the changed fields without overwriting newer data", async ({
    page,
  }) => {
    await profilePage.editButton.click();
    await profilePage.textbox("שם מלא").fill("Rina Cohen");
    await profilePage.checkbox("העדפות לשיחה", "בהתכתבות").check();
    // An admin updates the same document while the requester is editing.
    await updateProfileDoc(requester.profilePath, { declinedVolunteers: ["v1"] });

    await profilePage.saveButton.click();

    await expect(page.getByText(SAVED)).toBeVisible();
    await expect(profilePage.section("פרטים אישיים")).toContainText("Rina Cohen");
    await expect(profilePage.section("פרטים אישיים")).toContainText(requester.email);
    expect(await getProfileDoc(requester.profilePath)).toMatchObject({
      fullName: "Rina Cohen",
      gender: "non-binary",
      chatPref: ["טלפון", "וידאו", "בהתכתבות"],
      declinedVolunteers: ["v1"],
    });

    await page.reload();
    await expect(profilePage.section("העדפות ופרטי פנייה")).toContainText(
      "טלפון, וידאו, בהתכתבות",
    );
  });

  test("blocks an invalid phone and discards edits on cancel", async ({
    page,
  }) => {
    await profilePage.editButton.click();
    await profilePage.textbox("טלפון").fill("050123");
    await profilePage.textbox("טלפון").press("Enter");

    await expect(page.getByText(INVALID_PHONE)).toBeVisible();
    await profilePage.cancelButton.click();

    await expect(profilePage.section("פרטים אישיים")).toContainText("0501234567");
    expect(await getProfileDoc(requester.profilePath)).toMatchObject({
      phone: "0501234567",
    });
  });
});

test("volunteer edits their available days", async () => {
  const volunteer = await seedProfileUser(["Volunteers"], {
    fullName: "Vered Profile",
    approved: "true",
    profession: "מחנך/ת",
    availableDays: ["ראשון", "שני"],
  });
  await profilePage.signInAndOpen(volunteer.email, "/volunteer-dashboard");
  const volunteerSection = profilePage.section("פרטי התנדבות");
  await expect(volunteerSection).toContainText("מחנך/ת");
  await expect(volunteerSection).toContainText("ראשון, שני");

  await profilePage.editButton.click();
  await profilePage.checkbox("ימים פנויים", "ראשון").uncheck();
  await profilePage.checkbox("ימים פנויים", "שלישי").check();
  await profilePage.saveButton.click();

  await expect(volunteerSection).toContainText("שני, שלישי");
  expect(await getProfileDoc(volunteer.profilePath)).toMatchObject({
    availableDays: ["שני", "שלישי"],
    approved: "true",
  });
});
