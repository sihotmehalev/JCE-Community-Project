import { expect, test, type Locator } from "@playwright/test";
import { EventsPage, INTEREST } from "./pages/EventsPage";
import { LoginPage } from "./pages/LoginPage";
import { seedProfileUser } from "./support/emulators";
import { PAST_EVENT, UPCOMING_EVENTS, type TestEvent } from "./support/testEvents";
import { TEST_PASSWORD } from "./support/testUsers";

// The seeded event times are in Israel time, so the formatted dates are stable.
test.use({ timezoneId: "Asia/Jerusalem" });

const [FIRST, SECOND, THIRD] = UPCOMING_EVENTS;
const FIRST_DATE = "10 בינואר 2099 בשעה 18:00";
const MISSING_EVENT = "האירוע המבוקש אינו זמין יותר.";

let eventsPage: EventsPage;

test.beforeEach(({ page }) => {
  eventsPage = new EventsPage(page);
});

async function expectCardOrder(cards: Locator, events: readonly TestEvent[]): Promise<void> {
  await expect(cards).toHaveCount(events.length);
  for (const [index, event] of events.entries()) {
    await expect(cards.nth(index)).toHaveAccessibleName(event.name);
  }
}

test("splits the events into upcoming and past sections with interest counts", async () => {
  await eventsPage.goto();

  await expectCardOrder(eventsPage.cards(eventsPage.upcoming), [FIRST, SECOND, THIRD]);
  await expectCardOrder(eventsPage.cards(eventsPage.past), [PAST_EVENT]);
  await expect(eventsPage.item(FIRST.name)).toContainText(FIRST_DATE);
  await expect(eventsPage.item(PAST_EVENT.name)).toContainText("אירוע שהסתיים");
  await expect(eventsPage.item(THIRD.name)).toContainText("מבוטל");

  // Only the first event is toggled by the interest test, so these counts are fixed.
  await expect(eventsPage.item(SECOND.name)).toContainText("2 מתעניינים");
  await expect(eventsPage.item(THIRD.name)).toContainText("1 מתעניין");
  await expect(eventsPage.item(PAST_EVENT.name)).toContainText("1 מתעניין");
});

test("guests see a disabled interest button with a sign-in link", async ({ page }) => {
  await eventsPage.goto();

  const button = eventsPage.interestButton(SECOND.name, INTEREST.mark);
  await expect(button).toBeDisabled();
  await expect(button).toHaveAccessibleDescription(INTEREST.signInHint);
  await expect(eventsPage.item(THIRD.name).getByRole("button")).toHaveCount(0);
  await expect(eventsPage.item(PAST_EVENT.name).getByRole("button")).toHaveCount(0);
  await expect(eventsPage.item(THIRD.name).getByRole("link")).toHaveCount(0);

  await eventsPage.signInLink(SECOND.name).click();
  await expect(page).toHaveURL("/login");
});

test("a signed-in requester can mark and unmark interest, and it is saved", async ({ page }) => {
  const requester = await seedProfileUser(["Requesters"], {
    fullName: "Noa Events",
    agree4: true,
    declinedVolunteers: [],
  });
  const loginPage = new LoginPage(page);
  await loginPage.goto();
  await loginPage.login(requester.email, TEST_PASSWORD);
  await expect(page).toHaveURL("/requester-dashboard");

  await page.getByRole("link", { name: "אירועים", exact: true }).click();
  await expect(eventsPage.heading).toBeVisible();
  await expect(eventsPage.signInLink(FIRST.name)).toHaveCount(0);

  await eventsPage.interestButton(FIRST.name, INTEREST.mark).click();
  await expect(eventsPage.interestButton(FIRST.name, INTEREST.unmark)).toBeEnabled();
  await page.reload();
  await expect(eventsPage.interestButton(FIRST.name, INTEREST.unmark)).toBeEnabled();

  await eventsPage.interestButton(FIRST.name, INTEREST.unmark).click();
  await expect(eventsPage.interestButton(FIRST.name, INTEREST.mark)).toBeEnabled();
  await page.reload();
  await expect(eventsPage.interestButton(FIRST.name, INTEREST.mark)).toBeEnabled();
});

test("a notification link highlights the event, scrolls to it and then cleans the URL", async ({
  page,
}) => {
  await eventsPage.goto(`?eventId=${PAST_EVENT.id}`);

  const item = eventsPage.item(PAST_EVENT.name);
  await expect(item).toHaveAttribute("aria-current", "true");
  await expect(item).toBeInViewport();

  await expect(page).toHaveURL("/events");
  await expect(item).not.toHaveAttribute("aria-current");
});

test("a link to a deleted event explains that it is gone", async ({ page }) => {
  await eventsPage.goto("?eventId=deleted-event");

  await expect(eventsPage.alert(MISSING_EVENT)).toBeVisible();
  await eventsPage.alertDismissButton.click();
  await expect(eventsPage.alert(MISSING_EVENT)).toHaveCount(0);
  await expect(page).toHaveURL("/events");
});
