import { randomUUID } from "node:crypto";
import { expect } from "@playwright/test";
import { AboutPage } from "../pages/AboutPage";
import { EventsPage, INTEREST } from "../pages/EventsPage";
import { HomePage } from "../pages/HomePage";
import { LoginPage } from "../pages/LoginPage";
import { RequesterRegistrationPage } from "../pages/RequesterRegistrationPage";
import { VolunteerRegistrationPage } from "../pages/VolunteerRegistrationPage";
import { test } from "./fixtures";

// Guest-only checks: nothing in this file writes to Firebase Dev.

const NO_AI = /\bAI\b|בינה מלאכותית/;

test("the home page reads sihotmehalev-dev and shows every section without AI", async ({ page }) => {
  const devFirestore = page.waitForRequest(request => {
    const url = decodeURIComponent(request.url());
    return url.startsWith("https://firestore.googleapis.com/") &&
      url.includes("projects/sihotmehalev-dev/");
  });
  const homePage = new HomePage(page);
  await homePage.goto();
  await devFirestore;

  for (const name of [
    "מתנדבים אמיתיים",
    "חינמי וזמין תמיד",
    "איך זה עובד? פשוט וקל",
    'קצת עלינו ב"שיחות מהלב"',
    "הצטרפו לקהילה שלנו",
  ]) {
    await expect(homePage.sectionHeading(name)).toBeVisible();
  }
  await expect(page.getByRole("main")).not.toContainText(NO_AI);
  await expect(homePage.link("אני צריך עזרה")).toHaveAttribute("href", "/register-requester");
  await expect(homePage.link("אני רוצה להתנדב")).toHaveAttribute("href", "/register-volunteer");
});

test("guests see the Dev events and cannot mark interest", async ({ page }) => {
  const eventsPage = new EventsPage(page);
  await eventsPage.goto();

  // Dev data changes, so accept either real events or the empty message, but never a load error.
  await expect(
    eventsPage.cards(eventsPage.upcoming).first()
      .or(eventsPage.upcoming.getByText("אין אירועים קרובים. בדקו שוב מאוחר יותר!")),
  ).toBeVisible();
  await expect(page.getByText("שגיאה בטעינת האירועים. אנא נסה/י שוב מאוחר יותר.")).toHaveCount(0);
  for (const button of await page.getByRole("button", { name: INTEREST.mark, exact: true }).all()) {
    await expect(button).toBeDisabled();
  }
});

test("guests can read the about page", async ({ page }) => {
  const aboutPage = new AboutPage(page);
  await aboutPage.goto();

  await expect(aboutPage.main.getByText(/הפרויקט פתוח לכולם/)).toBeVisible();
  await expect(aboutPage.supportLink).toBeVisible();
  await expect(aboutPage.volunteerLink).toBeVisible();
});

test("signed-out visitors are sent from every protected page to login", async ({ page }) => {
  for (const path of ["/admin-dashboard", "/requester-dashboard", "/volunteer-dashboard", "/profile"]) {
    await page.goto(path);
    await expect(page, path).toHaveURL("/login");
    await expect(new LoginPage(page).heading).toBeVisible();
  }
});

test("an unknown email gets a friendly login error from Dev Auth", async ({ page }) => {
  const loginPage = new LoginPage(page);
  await loginPage.goto();
  await loginPage.login(`e2e-${randomUUID()}@example.com`, `${randomUUID()}!Aa1`);

  // With email enumeration protection, Firebase reports unknown emails as wrong credentials.
  await expect(
    loginPage.alert("האימייל או הסיסמה שגויים.").or(loginPage.alert("לא נמצא משתמש עם כתובת אימייל זו.")),
  ).toBeVisible();
  await expect(page).toHaveURL("/login");
});

test("registration forms load from Dev and ask for no AI consent", async ({ page }) => {
  await new RequesterRegistrationPage(page).goto();
  const agreements = page.getByRole("group", { name: "אישורים והסכמות" });
  await expect(agreements.getByRole("checkbox")).toHaveCount(3);
  await expect(agreements).not.toContainText(NO_AI);

  await new VolunteerRegistrationPage(page).goto();
  await expect(page.getByRole("main")).not.toContainText(NO_AI);
});
