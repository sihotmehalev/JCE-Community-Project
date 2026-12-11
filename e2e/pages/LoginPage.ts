import { expect, type Locator, type Page } from "@playwright/test";

export class LoginPage {
  readonly heading: Locator;
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly passwordToggle: Locator;
  readonly submitButton: Locator;
  readonly forgotPasswordButton: Locator;
  readonly googleButton: Locator;
  readonly alertDismissButton: Locator;

  constructor(private readonly page: Page) {
    this.heading = page.getByRole("heading", { name: "התחברות" });
    this.emailInput = page.getByLabel("אימייל", { exact: true });
    this.passwordInput = page.getByLabel("סיסמה", { exact: true });
    this.passwordToggle = page.getByRole("button", {
      name: /^(הצג|הסתר) סיסמה$/,
    });
    this.submitButton = page.getByRole("button", {
      name: "התחבר",
      exact: true,
    });
    this.forgotPasswordButton = page.getByRole("button", {
      name: "שכחתי סיסמה",
    });
    this.googleButton = page.getByRole("button", { name: "התחבר עם גוגל" });
    this.alertDismissButton = page.getByRole("button", { name: "הבנתי" });
  }

  async goto(): Promise<void> {
    await this.page.goto("/login");
    await expect(this.heading).toBeVisible();
  }

  async login(email: string, password: string): Promise<void> {
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);
    await this.submitButton.click();
  }

  async togglePasswordVisibility(): Promise<void> {
    // The button box has zero height (inset-y-12); users click its overflowing icon.
    await this.passwordToggle.locator("svg").click();
  }

  alert(message: string): Locator {
    return this.page.getByText(message, { exact: true });
  }

  // Drives the Auth emulator's fake Google popup.
  async loginWithGoogle(
    chooseAccount: (popup: Page) => Promise<void>,
  ): Promise<void> {
    const popupPromise = this.page.waitForEvent("popup");
    await this.googleButton.click();
    const popup = await popupPromise;
    await popup.waitForLoadState();
    await chooseAccount(popup);
  }
}

export async function chooseExistingGoogleAccount(
  popup: Page,
  email: string,
): Promise<void> {
  await popup.getByText(email).click();
}

export async function addNewGoogleAccount(
  popup: Page,
  email: string,
): Promise<void> {
  await popup.locator("#add-account-button").click();
  await popup.locator("#email-input").fill(email);
  await popup.locator("#sign-in").click();
}
