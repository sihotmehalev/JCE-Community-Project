import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { HomePage } from "./pages/HomePage";
import { LoginPage } from "./pages/LoginPage";
import { seedProfileUser, seedWaitingRequest } from "./support/emulators";
import { PAST_EVENT, UPCOMING_EVENTS } from "./support/testEvents";
import { TEST_PASSWORD } from "./support/testUsers";

// The seeded event times are in Israel time, so the formatted dates are stable.
test.use({ timezoneId: "Asia/Jerusalem" });

const [FIRST, SECOND, THIRD] = UPCOMING_EVENTS;
const FIRST_DATE = "10 בינואר 2099 בשעה 18:00";
const REGISTERED = "נרשמת בהצלחה! בקשתך תיבדק על ידי מנהל המערכת.";

let homePage: HomePage;

test.beforeEach(({ page }) => {
  homePage = new HomePage(page);
});

test("shows every section and links to registration, login and the about page", async ({
  page,
}) => {
  await homePage.goto();

  for (const name of [
    "מתנדבים אמיתיים",
    "חינמי וזמין תמיד",
    "איך זה עובד? פשוט וקל",
    'קצת עלינו ב"שיחות מהלב"',
    "הצטרפו לקהילה שלנו",
  ]) {
    await expect(homePage.sectionHeading(name)).toBeVisible();
  }
  await expect(homePage.link("אני צריך עזרה")).toHaveAttribute("href", "/register-requester");
  await expect(homePage.link("אני רוצה להתנדב")).toHaveAttribute("href", "/register-volunteer");
  await expect(homePage.link("התחברות")).toHaveAttribute("href", "/login");
  await expect(homePage.link("למדו עוד על הפרויקט והקהילה שלנו")).toHaveAttribute(
    "href",
    "/about",
  );

  await homePage.link("אני רוצה להתנדב").click();
  await expect(page).toHaveURL("/register-volunteer");
});

test("shows the upcoming events with Hebrew details and leaves out past events", async ({
  page,
}) => {
  await homePage.goto();
  await expect(homePage.eventsHeading).toBeVisible();

  const first = homePage.eventCard(FIRST.name);
  for (const text of [FIRST_DATE, FIRST.location, FIRST.mail, FIRST.Contact_info, "מתוכנן"]) {
    await expect(first).toContainText(text);
  }
  await expect(homePage.eventCard(THIRD.name)).toContainText("מבוטל");
  await expect(page.getByText(PAST_EVENT.name)).toHaveCount(0);

  // The seeded events have no image, so the default one has to load.
  await expect
    .poll(() => first.locator("img").evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBeGreaterThan(0);
});

test("moves the slider when a neighbouring event is clicked or chosen with the keyboard", async ({
  page,
}) => {
  await homePage.goto();
  await expect(homePage.slideButton(SECOND.name)).toBeVisible();
  await expect(homePage.slideButton(THIRD.name)).toBeVisible();
  await expect(homePage.slideButton(FIRST.name)).toHaveCount(0);

  await homePage.slideButton(SECOND.name).click();
  await expect(homePage.slideButton(SECOND.name)).toHaveCount(0);
  await expect(homePage.slideButton(FIRST.name)).toBeVisible();

  await homePage.slideButton(THIRD.name).focus();
  await page.keyboard.press("Enter");
  await expect(homePage.slideButton(THIRD.name)).toHaveCount(0);

  await homePage.slideButton(FIRST.name).focus();
  await page.keyboard.press("Space");
  await expect(homePage.slideButton(FIRST.name)).toHaveCount(0);
});

test("keeps slider cards equally tall when an event has no phone number", async ({ page }) => {
  await homePage.goto();
  // THIRD has no phone number, so its card has one detail row fewer than FIRST.
  await expect(homePage.eventCard(THIRD.name)).not.toContainText("📞");

  for (const width of [1280, 820, 390]) {
    await page.setViewportSize({ width, height: 900 });
    // offsetHeight ignores the scale transform applied to the side slides.
    const heights = await Promise.all(
      [FIRST, SECOND, THIRD].map((event) =>
        homePage.eventCard(event.name).evaluate((card: HTMLElement) => card.offsetHeight),
      ),
    );
    expect(
      Math.max(...heights) - Math.min(...heights),
      `slider card heights at ${width}px`,
    ).toBeLessThanOrEqual(1);
  }
});

test("shows a message passed through navigation until it is dismissed", async ({ page }) => {
  await homePage.openWithNavigationState({ message: REGISTERED, type: "success" });
  await expect(homePage.alert(REGISTERED)).toBeVisible();

  await homePage.alertDismissButton.click();
  await expect(homePage.alert(REGISTERED)).toHaveCount(0);

  await page.reload();
  await expect(homePage.heading).toBeVisible();
  await expect(homePage.alertDismissButton).toHaveCount(0);
});

test("the requester dashboard shows the upcoming events", async ({ page }) => {
  const requester = await seedProfileUser(["Requesters"], {
    fullName: "Dana Events",
    agree4: true,
    declinedVolunteers: [],
  });
  const loginPage = new LoginPage(page);
  await loginPage.goto();
  await loginPage.login(requester.email, TEST_PASSWORD);

  await expect(page).toHaveURL("/requester-dashboard");
  await expect(homePage.eventsHeading).toBeVisible();
  await expect(homePage.eventCard(FIRST.name)).toContainText(FIRST_DATE);
});

test("requesters can request and cancel an available volunteer", async ({ page }) => {
  const volunteerName = `Request Flow Volunteer ${randomUUID().slice(0, 8)}`;
  const requester = await seedProfileUser(["Requesters"], {
    fullName: "Request Flow User",
    personal: true,
  });
  await seedProfileUser(["Volunteers"], {
    fullName: volunteerName,
    profession: "מורה",
    experience: "ניסיון",
    approved: "true",
    isAvailable: true,
    personal: true,
  });
  await seedWaitingRequest(requester.uid);

  const loginPage = new LoginPage(page);
  await loginPage.goto();
  await loginPage.login(requester.email, TEST_PASSWORD);
  await expect(page).toHaveURL("/requester-dashboard");
  await page.getByRole("button", { name: /בקשות ממתינות לאישור מנהל/ }).click();
  await expect(page.getByText("אין בקשות הממתינות לאישור")).toBeVisible();
  await page.getByRole("button", { name: /מתנדבים זמינים/ }).click();

  const volunteerNameText = page.getByText(volunteerName, { exact: true });
  const volunteerCard = volunteerNameText.locator("..");
  await expect(volunteerNameText).toBeVisible();
  await volunteerCard.getByRole("button", { name: "פנה למתנדב/ת" }).click();
  await expect(page.getByText("הבקשה נשלחה בהצלחה וממתינה לאישור")).toBeVisible();
  await page.getByRole("button", { name: "הבנתי" }).click();

  await volunteerCard.getByRole("button", { name: "בטל בקשה" }).click();
  await expect(page.getByText("הבקשה בוטלה בהצלחה")).toBeVisible();
  await page.getByRole("button", { name: "הבנתי" }).click();
});

test("requesters can ask for tailored AI advice and continue the conversation", async ({ page }) => {
  const requester = await seedProfileUser(["Requesters"], {
    fullName: "Advice User",
    age: "42",
    gender: "נקבה",
    reason: "תמיכה",
  });
  const sentMessages: Array<Array<{ role: string; content: string }>> = [];
  await page.route("https://api.groq.com/openai/v1/chat/completions", async route => {
    const body = route.request().postDataJSON() as {
      messages: Array<{ role: string; content: string }>;
    };
    sentMessages.push(body.messages);
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ choices: [{ message: { content: "עצה שנוצרה לבדיקה" } }] }),
    });
  });

  const loginPage = new LoginPage(page);
  await loginPage.goto();
  await loginPage.login(requester.email, TEST_PASSWORD);
  await expect(page).toHaveURL("/requester-dashboard");
  await page.getByRole("button", { name: "ייעוץ מהלב AI" }).click();
  await expect(page.getByRole("heading", { name: "ייעוץ מהלב AI" })).toBeVisible();

  await page.getByLabel("בחר/י נושא לייעוץ מהרשימה:").selectOption("stress_reduction");
  await page.getByRole("button", { name: "קבל/י עצה מהרשימה" }).click();
  await expect(page.getByText("עצה שנוצרה לבדיקה").first()).toBeVisible();

  await page.getByLabel("יש לך שאלה נוספת או שאלת המשך?").fill("איך אוכל להמשיך?");
  await page.getByRole("button", { name: "שלח שאלה" }).click();
  await expect.poll(() => sentMessages.length).toBe(2);
  expect(sentMessages[0][1].content).toContain("42");
  expect(sentMessages[0][1].content).not.toContain(requester.email);
  expect(sentMessages[0][1].content).not.toContain("Advice User");
  expect(sentMessages[1][3].content).toBe("איך אוכל להמשיך?");
  await expect(page.getByText("עצה שנוצרה לבדיקה").nth(1)).toBeVisible();
  await page.getByRole("button", { name: "פנייה ישירה למתנדב" }).click();
  await expect(page.getByRole("heading", { name: "ייעוץ מהלב AI" })).toBeVisible();
});
