import { expect, test } from "@playwright/test";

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
