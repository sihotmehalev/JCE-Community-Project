import { expect, type Locator, type Page } from "@playwright/test";

export class RequesterRegistrationPage {
  readonly email: Locator;
  readonly password: Locator;
  readonly fullName: Locator;
  readonly gender: Locator;
  readonly maritalStatus: Locator;
  readonly phone: Locator;
  readonly preferredTimes: Locator;
  readonly submitButton: Locator;

  constructor(private readonly page: Page) {
    this.email = page.getByLabel("אימייל", { exact: true });
    this.password = page.getByLabel("סיסמה", { exact: true });
    this.fullName = page.getByLabel("שם מלא");
    this.gender = page.getByLabel("מגדר");
    this.maritalStatus = page.getByLabel("מצב משפחתי");
    this.phone = page.getByRole("textbox", { name: "טלפון" });
    this.preferredTimes = page.getByLabel("זמנים מועדפים");
    this.submitButton = page.getByRole("button", { name: "הירשם" });
  }

  async goto(): Promise<void> {
    await this.page.goto("/register-requester");
    await expect(this.page.getByRole("navigation")).toBeVisible();
    await expect(
      this.page.getByRole("heading", { name: "הרשמה כפונה" }),
    ).toBeVisible();
    await expect(this.submitButton).toBeEnabled();
    await expect(this.page.getByRole("contentinfo")).toBeVisible();
  }

  async fillRequiredFields(email: string, password = "Passw0rd!", fullName = "Requester Test"): Promise<void> {
    await this.email.fill(email);
    await this.password.fill(password);
    await this.fullName.fill(fullName);
    await this.gender.selectOption("נקבה");
    await this.maritalStatus.selectOption("רווק/ה");
    await this.phone.fill("0501234567");
    await this.preferredTimes.selectOption("בוקר");
  }

  async acceptAgreements(): Promise<void> {
    const checkboxes = await this.page
      .getByRole("group", { name: "אישורים והסכמות" })
      .getByRole("checkbox")
      .all();
    for (const checkbox of checkboxes) await checkbox.check();
  }
}
