import { expect, test } from "@playwright/test";
import { randomUUID } from "node:crypto";
import {
  addNewGoogleAccount,
  chooseExistingGoogleAccount,
  LoginPage,
} from "./pages/LoginPage";
import {
  authUserExists,
  createPasswordUser,
  hasPasswordResetEmail,
} from "./support/emulators";
import { TEST_PASSWORD, TEST_USERS } from "./support/testUsers";

const MESSAGES = {
  noProfile: "לא נמצאו נתוני משתמש במערכת.",
  pendingApproval: "הבקשה שלך עדיין ממתינה לאישור מנהל.",
  wrongCredentials: "האימייל או הסיסמה שגויים.",
  unknownEmail: "לא נמצא משתמש עם כתובת אימייל זו.",
  resetNeedsEmail: "אנא הזן את כתובת האימייל שלך בשדה האימייל כדי לאפס סיסמה.",
  resetSent:
    "נשלח אליך אימייל לאיפוס סיסמה. יש לבדוק את תיבת הדואר הנכנס (וגם את תיבת הספאם).",
};

let loginPage: LoginPage;

test.beforeEach(async ({ page }) => {
  loginPage = new LoginPage(page);
  await loginPage.goto();
});

test.describe("email login", () => {
  const redirects = [
    {
      name: "requester",
      user: TEST_USERS.requester,
      path: "/requester-dashboard",
      heading: /שלום Rina/,
    },
    {
      name: "approved volunteer",
      user: TEST_USERS.volunteer,
      path: "/volunteer-dashboard",
      heading: /שלום Vered/,
    },
    {
      name: "first-level admin",
      user: TEST_USERS.admin,
      path: "/admin-dashboard",
      heading: "לוח ניהול",
    },
    {
      name: "second-level admin",
      user: TEST_USERS.secondLevelAdmin,
      path: "/admin-dashboard",
      heading: "לוח ניהול",
    },
  ];

  for (const { name, user, path, heading } of redirects) {
    test(`sends a ${name} to their dashboard`, async ({ page }) => {
      await loginPage.login(user.email, TEST_PASSWORD);

      await expect(page).toHaveURL(path);
      await expect(page.getByRole("heading", { name: heading })).toBeVisible();
    });
  }

  test("keeps a volunteer awaiting approval on the login page", async ({
    page,
  }) => {
    await loginPage.login(TEST_USERS.pendingVolunteer.email, TEST_PASSWORD);

    await expect(loginPage.alert(MESSAGES.pendingApproval)).toBeVisible();
    await expect(page).toHaveURL("/login");
  });

  test("explains when the account has no profile", async ({ page }) => {
    await loginPage.login(TEST_USERS.noProfile.email, TEST_PASSWORD);

    await expect(loginPage.alert(MESSAGES.noProfile)).toBeVisible();
    await expect(page).toHaveURL("/login");
  });

  test("shows a friendly message for a wrong password", async () => {
    await loginPage.login(TEST_USERS.requester.email, "wrong-password");

    await expect(loginPage.alert(MESSAGES.wrongCredentials)).toBeVisible();
  });

  test("shows a friendly message for an unknown email", async () => {
    await loginPage.login("nobody@example.com", TEST_PASSWORD);

    await expect(loginPage.alert(MESSAGES.unknownEmail)).toBeVisible();
  });

  test("closes the alert when it is dismissed", async () => {
    await loginPage.login(TEST_USERS.requester.email, "wrong-password");
    await expect(loginPage.alert(MESSAGES.wrongCredentials)).toBeVisible();

    await loginPage.alertDismissButton.click();

    await expect(loginPage.alert(MESSAGES.wrongCredentials)).toBeHidden();
  });

  test("disables actions during sign-in and allows retry after failure", async ({
    page,
  }) => {
    let releaseRequest!: () => void;
    const requestReleased = new Promise<void>((resolve) => {
      releaseRequest = resolve;
    });
    let requestStarted!: () => void;
    const requestReceived = new Promise<void>((resolve) => {
      requestStarted = resolve;
    });
    const signInUrl = "**/accounts:signInWithPassword*";
    await page.route(signInUrl, async (route) => {
      requestStarted();
      await requestReleased;
      await route.continue();
    });

    try {
      await loginPage.login(TEST_USERS.requester.email, "wrong-password");
      await requestReceived;

      await expect(page.getByRole("button", { name: "מתחבר..." })).toBeDisabled();
      await expect(loginPage.forgotPasswordButton).toBeDisabled();
      await expect(loginPage.googleButton).toBeDisabled();
    } finally {
      releaseRequest();
    }

    await expect(loginPage.alert(MESSAGES.wrongCredentials)).toBeVisible();
    await expect(loginPage.submitButton).toBeEnabled();
    await expect(loginPage.forgotPasswordButton).toBeEnabled();
    await expect(loginPage.googleButton).toBeEnabled();
    await page.unroute(signInUrl);
    await loginPage.alertDismissButton.click();

    await expect(loginPage.emailInput).toHaveValue(TEST_USERS.requester.email);
    await loginPage.passwordInput.fill(TEST_PASSWORD);
    await loginPage.submitButton.click();

    await expect(page).toHaveURL("/requester-dashboard");
  });
});

test.describe("forgot password", () => {
  test("asks for an email first", async () => {
    await loginPage.forgotPasswordButton.click();

    await expect(loginPage.alert(MESSAGES.resetNeedsEmail)).toBeVisible();
  });

  test("sends a reset email to the typed address", async () => {
    const email = `password-reset-${randomUUID()}@example.com`;
    await createPasswordUser(email, TEST_PASSWORD);
    expect(await hasPasswordResetEmail(email)).toBe(false);
    await loginPage.emailInput.fill(email);
    await loginPage.forgotPasswordButton.click();

    await expect(loginPage.alert(MESSAGES.resetSent)).toBeVisible();
    await expect.poll(() => hasPasswordResetEmail(email)).toBe(true);
  });

  test("reports an unknown address", async () => {
    await loginPage.emailInput.fill("nobody@example.com");
    await loginPage.forgotPasswordButton.click();

    await expect(loginPage.alert(MESSAGES.unknownEmail)).toBeVisible();
  });
});

test.describe("Google login", () => {
  test("sends a registered Google user to their dashboard", async ({
    page,
  }) => {
    await loginPage.loginWithGoogle((popup) =>
      chooseExistingGoogleAccount(popup, TEST_USERS.googleRequester.email),
    );

    await expect(page).toHaveURL("/requester-dashboard");
    await expect(
      page.getByRole("heading", { name: /שלום Gali/ }),
    ).toBeVisible();
  });

  test("rejects an unregistered Google user and removes the new auth account", async ({
    browserName,
  }) => {
    const email = `google-stranger-${browserName}-${Date.now()}@example.com`;

    await loginPage.loginWithGoogle((popup) =>
      addNewGoogleAccount(popup, email),
    );

    await expect(loginPage.alert(MESSAGES.noProfile)).toBeVisible();
    await expect.poll(() => authUserExists(email)).toBe(false);
  });
});

test.describe("page controls", () => {
  test("toggles password visibility", async () => {
    await expect(loginPage.passwordInput).toHaveAttribute("type", "password");
    await expect(loginPage.passwordToggle).toHaveAccessibleName("הצג סיסמה");

    await loginPage.togglePasswordVisibility();
    await expect(loginPage.passwordInput).toHaveAttribute("type", "text");
    await expect(loginPage.passwordToggle).toHaveAccessibleName("הסתר סיסמה");

    await loginPage.togglePasswordVisibility();
    await expect(loginPage.passwordInput).toHaveAttribute("type", "password");
  });

  test("links to both registration pages", async ({ page }) => {
    await page.getByRole("link", { name: "הרשמה כפונה" }).click();
    await expect(page).toHaveURL("/register-requester");

    await page.goBack();
    await page.getByRole("link", { name: "הרשמה כמתנדב" }).click();
    await expect(page).toHaveURL("/register-volunteer");
  });
});
