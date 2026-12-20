import { expect, test } from "@playwright/test";
import { LoginPage } from "./pages/LoginPage";
import { seedProfileUser } from "./support/emulators";
import { TEST_PASSWORD } from "./support/testUsers";

test("opens the public registration links from the navigation bar", async ({
  page,
}) => {
  await page.goto("/");

  const navigation = page.getByRole("navigation");
  await navigation.getByRole("button", { name: "הרשמה", exact: true }).click();

  const requesterLink = navigation.getByRole("link", {
    name: "הרשמה כפונה",
  });
  await expect(requesterLink).toHaveAttribute("href", "/register-requester");
  await expect(
    navigation.getByRole("link", { name: "הרשמה כמתנדב" }),
  ).toHaveAttribute("href", "/register-volunteer");

  await requesterLink.click();
  await expect(page).toHaveURL("/register-requester");
  await expect(
    page.getByRole("heading", { name: "הרשמה כפונה" }),
  ).toBeVisible();
});

test("mobile navigation opens, follows a public link and closes", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");

  const navigation = page.getByRole("navigation");
  await expect(navigation.getByRole("link", { name: "הרשמה כפונה" })).toHaveCount(0);
  const menuButton = navigation.getByRole("button", { name: "פתח תפריט" });
  await menuButton.click();
  await expect(navigation.getByRole("button", { name: "סגור תפריט" }))
    .toHaveAttribute("aria-expanded", "true");
  await navigation.getByRole("link", { name: "הרשמה כפונה" }).click();

  await expect(page).toHaveURL("/register-requester");
  await expect(page.getByRole("heading", { name: "הרשמה כפונה" })).toBeVisible();
  await expect(navigation.getByRole("button", { name: "פתח תפריט" })).toHaveAttribute("aria-expanded", "false");
});

test("mobile signed-in navigation opens the dashboard and logs out", async ({
  page,
}) => {
  const requester = await seedProfileUser(["Requesters"], {
    fullName: "Mobile requester",
    personal: true,
    activeMatchId: null,
  });
  await page.setViewportSize({ width: 390, height: 844 });
  const login = new LoginPage(page);
  await login.goto();
  await login.login(requester.email, TEST_PASSWORD);
  await expect(page.getByRole("heading", { name: /שלום/ })).toBeVisible();

  const navigation = page.getByRole("navigation");
  await navigation.getByRole("button", { name: "פתח תפריט" }).click();
  await navigation.getByRole("link", { name: "לוח בקרה" }).click();
  await expect(page).toHaveURL("/requester-dashboard");
  await navigation.getByRole("button", { name: "פתח תפריט" }).click();
  await navigation.getByRole("button", { name: "התנתקות" }).click();

  await expect(page).toHaveURL("/login");
  await expect(page.getByRole("heading", { name: "התחברות" })).toBeVisible();
});
