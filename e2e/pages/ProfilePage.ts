import { expect, type Locator, type Page } from "@playwright/test";
import { LoginPage } from "./LoginPage";
import { TEST_PASSWORD } from "../support/testUsers";

export class ProfilePage {
  readonly heading: Locator;
  readonly editButton: Locator;
  readonly saveButton: Locator;
  readonly cancelButton: Locator;

  constructor(private readonly page: Page) {
    this.heading = page.getByRole("heading", { name: "הפרופיל שלי" });
    this.editButton = page.getByRole("button", { name: "ערוך פרופיל" });
    this.saveButton = page.getByRole("button", { name: "שמור שינויים" });
    this.cancelButton = page.getByRole("button", { name: "בטל" });
  }

  // The URL changes before AuthGuard finishes its role lookup, so wait for the
  // dashboard greeting before navigating to the profile.
  async signInAndOpen(email: string, dashboard: string): Promise<void> {
    const loginPage = new LoginPage(this.page);
    await loginPage.goto();
    await loginPage.login(email, TEST_PASSWORD);
    await expect(this.page).toHaveURL(dashboard);
    await expect(
      this.page.getByRole("heading", { name: /שלום/ }),
    ).toBeVisible();
    await this.page.goto("/profile");
    await expect(this.editButton).toBeVisible();
  }

  section(title: string): Locator {
    return this.page.getByRole("region", { name: title });
  }

  textbox(label: string): Locator {
    return this.page.getByRole("textbox", { name: `${label}:` });
  }

  select(label: string): Locator {
    return this.page.getByRole("combobox", { name: `${label}:` });
  }

  checkbox(groupLabel: string, option: string): Locator {
    return this.page
      .getByRole("group", { name: `${groupLabel}:` })
      .getByRole("checkbox", { name: option });
  }
}
