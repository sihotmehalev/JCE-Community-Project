import { expect, type Locator, type Page } from "@playwright/test";

export const INTEREST = {
  mark: "מעוניין להגיע",
  unmark: "הסר התעניינות",
  signInHint: "התחברו כדי לסמן התעניינות",
} as const;

export class EventsPage {
  readonly heading: Locator;
  readonly upcoming: Locator;
  readonly past: Locator;
  readonly alertDismissButton: Locator;

  constructor(private readonly page: Page) {
    this.heading = page.getByRole("heading", { level: 1, name: "אירועים קהילתיים" });
    this.upcoming = page.getByRole("region", { name: "אירועים קרובים", exact: true });
    this.past = page.getByRole("region", { name: "אירועי עבר", exact: true });
    this.alertDismissButton = page.getByRole("button", { name: "הבנתי" });
  }

  async goto(query = ""): Promise<void> {
    await this.page.goto(`/events${query}`);
    await expect(this.heading).toBeVisible();
  }

  item(eventName: string): Locator {
    return this.page
      .getByRole("listitem")
      .filter({ has: this.page.getByRole("article", { name: eventName, exact: true }) });
  }

  cards(section: Locator): Locator {
    return section.getByRole("article");
  }

  interestButton(eventName: string, label: string): Locator {
    return this.item(eventName).getByRole("button", { name: label, exact: true });
  }

  signInLink(eventName: string): Locator {
    return this.item(eventName).getByRole("link", { name: INTEREST.signInHint, exact: true });
  }

  alert(message: string): Locator {
    return this.page.getByText(message, { exact: true });
  }
}
