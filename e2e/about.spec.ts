import { expect, test } from "@playwright/test";
import { AboutPage } from "./pages/AboutPage";

for (const width of [1280, 390]) {
  test(`guests can read the about page without horizontal overflow at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    const aboutPage = new AboutPage(page);
    await aboutPage.goto();

    await expect(aboutPage.main.getByText(/לא מציעים טיפול ושירותים מקצועיים/)).toBeVisible();
    await expect(aboutPage.main.getByText(/הפרויקט פתוח לכולם/)).toBeVisible();
    await expect(aboutPage.main.getByText("055-9987759")).toBeVisible();
    await expect(aboutPage.main.getByText("mehalev4u@gmail.com")).toBeVisible();
    await expect(aboutPage.supportLink).toBeVisible();
    await expect(aboutPage.volunteerLink).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);

    await page.reload();
    await expect(aboutPage.heading).toBeVisible();
    await expect(page).toHaveURL("/about");
  });
}

test("participation links open the original forms in new tabs and keep the about page open", async ({
  page,
  context,
}) => {
  // Intercept popups at the context level so no real external forms are requested.
  await context.route("https://did.li/**", (route) =>
    route.fulfill({ contentType: "text/html", body: "<title>External form</title>" }),
  );
  const aboutPage = new AboutPage(page);
  await aboutPage.goto();

  for (const [link, url] of [
    [aboutPage.supportLink, "https://did.li/mehalev"],
    [aboutPage.volunteerLink, "https://did.li/mitnadvim-mehalev"],
  ] as const) {
    const popupPromise = page.waitForEvent("popup");
    await link.click();
    const popup = await popupPromise;
    await expect(popup).toHaveURL(url);
    await expect(page).toHaveURL("/about");
    await popup.close();
  }
});
