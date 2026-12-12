import { expect, test, type Page } from "@playwright/test";
import { LoginPage } from "./pages/LoginPage";
import { TEST_PASSWORD, TEST_USERS } from "./support/testUsers";

const IDLE_WARNING =
  "תתנתק בקרוב עקב חוסר פעילות. לחץ/י בכל מקום כדי להישאר מחובר/ת.";

// The URL changes before AuthGuard finishes its role lookup, so wait for the
// dashboard heading to know the guard (and its idle timer) has mounted.
async function signIn(
  page: Page,
  email: string,
  dashboard: string,
  heading: string | RegExp,
): Promise<void> {
  const loginPage = new LoginPage(page);
  await loginPage.goto();
  await loginPage.login(email, TEST_PASSWORD);
  await expect(page).toHaveURL(dashboard);
  await expect(page.getByRole("heading", { name: heading })).toBeVisible();
}

test.describe("signed-out visitors", () => {
  const protectedPaths = [
    "/admin-dashboard",
    "/requester-dashboard",
    "/volunteer-dashboard",
    "/profile",
  ];

  for (const path of protectedPaths) {
    test(`are sent from ${path} to login without a history entry`, async ({
      page,
    }) => {
      await page.goto("/about");
      await page.goto(path);

      await expect(page).toHaveURL("/login");
      await expect(new LoginPage(page).heading).toBeVisible();
      await page.goBack();
      await expect(page).toHaveURL("/about");
    });
  }
});

test.describe("signed-in users", () => {
  test("open their profile and are kept out of other dashboards", async ({
    page,
  }) => {
    await signIn(
      page,
      TEST_USERS.requester.email,
      "/requester-dashboard",
      /שלום Rina/,
    );

    await page.goto("/profile");
    await expect(
      page.getByRole("heading", { name: "הפרופיל שלי" }),
    ).toBeVisible();

    for (const path of ["/admin-dashboard", "/volunteer-dashboard"]) {
      await page.goto(path);
      await expect(page).toHaveURL("/login");
    }
  });

  test("admins reopen their dashboard after a reload", async ({ page }) => {
    await signIn(
      page,
      TEST_USERS.secondLevelAdmin.email,
      "/admin-dashboard",
      "לוח ניהול",
    );

    await page.reload();

    await expect(
      page.getByRole("heading", { name: "לוח ניהול" }),
    ).toBeVisible();
  });
});

test.describe("idle logout", () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.install();
    await signIn(
      page,
      TEST_USERS.requester.email,
      "/requester-dashboard",
      /שלום Rina/,
    );
  });

  test("signs out after 30 idle minutes, warning 10 seconds before", async ({
    page,
  }) => {
    await page.clock.fastForward("29:50");
    await expect(page.getByText(IDLE_WARNING)).toBeVisible();

    await page.clock.fastForward("00:10");

    await expect(page).toHaveURL("/login");
    await page.goto("/requester-dashboard");
    await expect(page).toHaveURL("/login");
  });

  // Moving the mouse onto the alert button already counts as activity and
  // hides the alert, so these tests use plain activity instead of clicking it.
  const activities = [
    { name: "moves the mouse", act: (page: Page) => page.mouse.move(5, 5) },
    { name: "presses a key", act: (page: Page) => page.keyboard.press("Tab") },
  ];

  for (const { name, act } of activities) {
    test(`restarts the countdown when the user ${name}`, async ({ page }) => {
      await page.clock.fastForward("29:50");
      await expect(page.getByText(IDLE_WARNING)).toBeVisible();

      await act(page);
      await expect(page.getByText(IDLE_WARNING)).toBeHidden();

      await page.clock.fastForward("29:40");
      await expect(page.getByText(IDLE_WARNING)).toBeHidden();
      await expect(page).toHaveURL("/requester-dashboard");

      await page.clock.fastForward("00:10");
      await expect(page.getByText(IDLE_WARNING)).toBeVisible();
    });
  }
});
