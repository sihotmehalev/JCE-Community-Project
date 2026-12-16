import { expect, type Locator, type Page } from "@playwright/test";
import { TEST_PASSWORD, TEST_USERS } from "../support/testUsers";
import { LoginPage } from "./LoginPage";

export class AdminDashboardPage {
  readonly navigation: Locator;
  readonly requesters: Locator;
  readonly volunteers: Locator;
  readonly createButton: Locator;
  readonly matchSearch: Locator;

  constructor(private readonly page: Page) {
    this.navigation = page.getByRole("navigation", { name: "לשוניות ניהול" });
    this.requesters = page.getByRole("region", { name: "פונים", exact: true });
    this.volunteers = page.getByRole("region", { name: "מתנדבים", exact: true });
    this.createButton = page.getByRole("button", { name: "צור התאמה", exact: true });
    this.matchSearch = page.getByRole("textbox", { name: "חיפוש התאמה לפי שם פונה או מתנדב" });
  }

  async goto(): Promise<void> {
    const login = new LoginPage(this.page);
    await login.goto();
    await login.login(TEST_USERS.admin.email, TEST_PASSWORD);
    await expect(this.page).toHaveURL("/admin-dashboard");
    await expect(this.page.getByRole("heading", { name: "לוח ניהול" })).toBeVisible();
  }

  async openTab(group: string, name: string | RegExp): Promise<void> {
    await this.navigation.getByRole("button", { name: group, exact: true }).click();
    await this.navigation.getByRole("button", { name }).click();
  }

  async selectPair(requesterName: string, volunteerName: string): Promise<void> {
    await this.requesters.getByRole("textbox").fill(requesterName);
    await this.requesters.getByRole("button", { name: requesterName, exact: true }).click();
    await this.volunteers.getByRole("textbox").fill(volunteerName);
    await this.volunteers.getByRole("button", { name: volunteerName, exact: true }).click();
    await expect(this.createButton).toBeEnabled();
  }
}
