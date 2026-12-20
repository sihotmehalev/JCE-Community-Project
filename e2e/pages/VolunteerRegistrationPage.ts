import { expect, type Locator, type Page } from "@playwright/test";

export class VolunteerRegistrationPage {
  readonly email: Locator;
  readonly password: Locator;
  readonly fullName: Locator;
  readonly gender: Locator;
  readonly maritalStatus: Locator;
  readonly profession: Locator;
  readonly phone: Locator;
  readonly experience: Locator;
  readonly submitButton: Locator;

  constructor(private readonly page: Page) {
    this.email = page.getByLabel("אימייל", { exact: true });
    this.password = page.getByLabel("סיסמה", { exact: true });
    this.fullName = page.getByLabel("שם מלא");
    this.gender = page.getByLabel("מגדר");
    this.maritalStatus = page.getByLabel("מצב משפחתי");
    this.profession = page.getByLabel("מקצוע");
    this.phone = page.getByLabel("טלפון");
    this.experience = page.getByLabel("רמת ניסיון");
    this.submitButton = page.getByRole("button", { name: "הירשם" });
  }

  async goto(): Promise<void> {
    await this.page.goto("/register-volunteer");
    await expect(
      this.page.getByRole("heading", { name: "הרשמה כמתנדב" }),
    ).toBeVisible();
    await expect(this.submitButton).toBeEnabled();
  }

  async fillRequiredFields(email: string, password = "Passw0rd!", fullName = "Volunteer Test"): Promise<void> {
    await this.email.fill(email);
    await this.password.fill(password);
    await this.fullName.fill(fullName);
    await this.gender.selectOption("נקבה");
    await this.maritalStatus.selectOption("רווק/ה");
    await this.profession.selectOption("עובד/ת סוציאלי/ת");
    await this.phone.fill("0501234567");
    await this.experience.selectOption("אין ניסיון קודם");
    await this.page
      .getByRole("checkbox", {
        name: /אני מצהיר\/ה כי כל הפרטים נכונים/,
      })
      .check();
  }
}
