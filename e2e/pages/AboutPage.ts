import { expect, type Locator, type Page } from "@playwright/test";

export class AboutPage {
  readonly heading: Locator;
  readonly main: Locator;
  readonly supportLink: Locator;
  readonly volunteerLink: Locator;

  constructor(private readonly page: Page) {
    this.main = page.getByRole("main");
    this.heading = this.main.getByRole("heading", {
      level: 1,
      name: 'ברוכים הבאים לפרויקט "שיחות מהלב"!',
    });
    this.supportLink = this.main.getByRole("link", { name: "https://did.li/mehalev", exact: true });
    this.volunteerLink = this.main.getByRole("link", {
      name: "https://did.li/mitnadvim-mehalev",
      exact: true,
    });
  }

  async goto(): Promise<void> {
    await this.page.goto("/about");
    await expect(this.heading).toBeVisible();
  }
}
