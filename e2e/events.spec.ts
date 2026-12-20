import { expect, test, type Locator } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { EventsPage, INTEREST } from "./pages/EventsPage";
import { LoginPage } from "./pages/LoginPage";
import { deleteDocument, getProfileDoc, seedDocument, seedProfileUser } from "./support/emulators";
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

test("keeps cards equally tall without clipping content across desktop, tablet and mobile", async ({
  page,
}) => {
  await eventsPage.goto();
  const cards = eventsPage.cards(eventsPage.upcoming);
  await expect(cards).toHaveCount(UPCOMING_EVENTS.length);

  for (const width of [1280, 820, 390]) {
    await page.setViewportSize({ width, height: 900 });
    const sizes = await cards.evaluateAll((elements) =>
      elements.map((element) => {
        const item = element.closest("li");
        if (!item) throw new Error("Event card is not inside a list item");
        const { height, width } = element.getBoundingClientRect();
        return {
          height,
          width,
          availableWidth: item.getBoundingClientRect().width,
          overflow: element.scrollHeight - element.clientHeight,
        };
      }),
    );
    const heights = sizes.map(({ height }) => height);
    expect(
      Math.max(...heights) - Math.min(...heights),
      `card heights at ${width}px`,
    ).toBeLessThanOrEqual(1);
    for (const { overflow, width: cardWidth, availableWidth } of sizes) {
      expect(overflow, `card content at ${width}px`).toBeLessThanOrEqual(1);
      expect(cardWidth, `card width at ${width}px`).toBeLessThanOrEqual(availableWidth + 1);
    }
  }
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

test("clicking a navbar notification opens its event and marks it read", async ({ page }) => {
  const requester = await seedProfileUser(["Requesters"], {
    fullName: "Notification requester",
    personal: true,
    activeMatchId: null,
  });
  const notificationId = `e2e-notification-${randomUUID()}`;
  const message = "E2E notification deep link";
  await seedDocument(`notifications/${notificationId}`, {
    userId: requester.uid,
    message,
    link: `/events?eventId=${PAST_EVENT.id}`,
    createdAt: new Date(),
    read: false,
  });

  try {
    const login = new LoginPage(page);
    await login.goto();
    await login.login(requester.email, TEST_PASSWORD);
    await expect(page.getByRole("heading", { name: /שלום/ })).toBeVisible();

    const navigation = page.getByRole("navigation");
    await navigation.getByRole("button", { name: "התראות" }).click();
    await page.getByText(message, { exact: true }).click();

    await expect(eventsPage.item(PAST_EVENT.name)).toHaveAttribute("aria-current", "true");
    await expect(page).toHaveURL("/events");
    await expect.poll(() => getProfileDoc(`notifications/${notificationId}`))
      .toMatchObject({ read: true });
  } finally {
    await deleteDocument(`notifications/${notificationId}`);
  }
});
