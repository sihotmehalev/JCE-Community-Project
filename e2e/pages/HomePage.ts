import { expect, type Locator, type Page } from "@playwright/test";

export interface NavigationAlertState {
  message: string;
  type: string;
}

export class HomePage {
  readonly heading: Locator;
  readonly eventsHeading: Locator;
  readonly alertDismissButton: Locator;
  private readonly main: Locator;

  constructor(private readonly page: Page) {
    this.main = page.getByRole("main");
    this.heading = page.getByRole("heading", { level: 1, name: "שיחות מהלב" });
    this.eventsHeading = page.getByRole("heading", { name: "אירועים קרובים" });
    this.alertDismissButton = page.getByRole("button", { name: "הבנתי" });
  }

  async goto(): Promise<void> {
    await this.page.goto("/");
    await expect(this.heading).toBeVisible();
  }

  // React Router keeps navigate() state in history.state.usr; after a reload the
  // page reads it exactly as if another page had navigated here with that state.
  async openWithNavigationState(state: NavigationAlertState): Promise<void> {
    await this.goto();
    await this.page.evaluate(
      (usr) => window.history.replaceState({ usr, key: "e2e", idx: 0 }, "", "/"),
      state,
    );
    await this.page.reload();
  }

  sectionHeading(name: string): Locator {
    return this.main.getByRole("heading", { name, exact: true });
  }

  // Scoped to the page content: the navbar has its own login link.
  link(name: string): Locator {
    return this.main.getByRole("link", { name, exact: true });
  }

  eventCard(name: string): Locator {
    return this.page.getByRole("article", { name, exact: true });
  }

  slideButton(eventName: string): Locator {
    return this.page.getByRole("button", {
      name: `הצג את האירוע ${eventName}`,
      exact: true,
    });
  }

  alert(message: string): Locator {
    return this.page.getByText(message, { exact: true });
  }
}
