import { Profiler, type ProfilerOnRenderCallback } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, test, vi } from "vitest";
import LoginPage from "../pages/LoginPage";
import { useLogin } from "../hooks/useLogin";
import { UseLoginResult } from "../types/login.types";

vi.mock("../hooks/useLogin", () => ({ useLogin: vi.fn() }));

const EMAIL = "user@example.com";
const PASSWORD = "Passw0rd!";

let hook: UseLoginResult;

function givenHook(overrides: Partial<UseLoginResult> = {}): void {
  hook = { ...hook, ...overrides };
  vi.mocked(useLogin).mockImplementation(() => hook);
}

function renderPage(onRender: ProfilerOnRenderCallback = () => {}) {
  const user = userEvent.setup();
  render(
    <MemoryRouter>
      <Profiler id="login-page" onRender={onRender}>
        <LoginPage />
      </Profiler>
    </MemoryRouter>,
  );
  return {
    user,
    emailInput: screen.getByLabelText("אימייל", { exact: true }),
    passwordInput: screen.getByLabelText("סיסמה", { exact: true }),
    submitButton: screen.getByRole("button", { name: /^(התחבר|מתחבר\.\.\.)$/ }),
    forgotPasswordButton: screen.getByRole("button", { name: "שכחתי סיסמה" }),
    googleButton: screen.getByRole("button", { name: "התחבר עם גוגל" }),
  };
}

beforeEach(() => {
  vi.resetAllMocks();
  hook = {
    loading: false,
    alert: null,
    loginWithEmail: vi.fn(),
    loginWithGoogle: vi.fn(),
    resetPassword: vi.fn(),
    dismissAlert: vi.fn(),
  };
  givenHook();
});

describe("form", () => {
  test("logs in with the typed email and password", async () => {
    const { user, emailInput, passwordInput, submitButton } = renderPage();

    await user.type(emailInput, EMAIL);
    await user.type(passwordInput, PASSWORD);
    await user.click(submitButton);

    expect(hook.loginWithEmail).toHaveBeenCalledExactlyOnceWith(
      EMAIL,
      PASSWORD,
    );
  });

  test("submits with the Enter key", async () => {
    const { user, emailInput, passwordInput } = renderPage();

    await user.type(emailInput, EMAIL);
    await user.type(passwordInput, `${PASSWORD}{Enter}`);

    expect(hook.loginWithEmail).toHaveBeenCalledWith(EMAIL, PASSWORD);
  });

  test.each([
    ["the typed email", EMAIL],
    ["an empty email", ""],
  ])("requests a password reset for %s", async (_label, email) => {
    const { user, emailInput, forgotPasswordButton } = renderPage();

    if (email) await user.type(emailInput, email);
    await user.click(forgotPasswordButton);

    expect(hook.resetPassword).toHaveBeenCalledExactlyOnceWith(email);
    expect(hook.loginWithEmail).not.toHaveBeenCalled();
  });

  test("toggles the password visibility", async () => {
    const { user, passwordInput } = renderPage();
    expect(passwordInput).toHaveAttribute("type", "password");

    await user.click(screen.getByRole("button", { name: "הצג סיסמה" }));
    expect(passwordInput).toHaveAttribute("type", "text");

    await user.click(screen.getByRole("button", { name: "הסתר סיסמה" }));
    expect(passwordInput).toHaveAttribute("type", "password");
  });

  test("disables every action while loading", () => {
    givenHook({ loading: true });
    const { submitButton, forgotPasswordButton, googleButton } = renderPage();

    expect(submitButton).toHaveTextContent("מתחבר...");
    expect(submitButton).toBeDisabled();
    expect(forgotPasswordButton).toBeDisabled();
    expect(googleButton).toBeDisabled();
  });
});

test("starts the Google login", async () => {
  const { user, googleButton } = renderPage();

  await user.click(googleButton);

  expect(hook.loginWithGoogle).toHaveBeenCalledExactlyOnceWith();
});

test("shows the alert and dismisses it", async () => {
  givenHook({ alert: { message: "הודעת בדיקה", type: "error" } });
  const { user } = renderPage();

  expect(screen.getByText("הודעת בדיקה")).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "הבנתי" }));

  expect(hook.dismissAlert).toHaveBeenCalledOnce();
});

test("links to both registration pages", () => {
  renderPage();

  expect(screen.getByRole("link", { name: "הרשמה כפונה" })).toHaveAttribute(
    "href",
    "/register-requester",
  );
  expect(screen.getByRole("link", { name: "הרשמה כמתנדב" })).toHaveAttribute(
    "href",
    "/register-volunteer",
  );
});

describe("rendering", () => {
  test("typing does not re-render anything", async () => {
    const onRender = vi.fn<ProfilerOnRenderCallback>();
    const { user, emailInput, passwordInput } = renderPage(onRender);
    expect(onRender.mock.calls.map(([, phase]) => phase)).toEqual(["mount"]);
    onRender.mockClear();

    await user.type(emailInput, EMAIL);
    await user.type(passwordInput, PASSWORD);

    expect(onRender).not.toHaveBeenCalled();
  });

  test("toggling the password re-renders only the password field", async () => {
    const { user } = renderPage();
    vi.mocked(useLogin).mockClear();

    await user.click(screen.getByRole("button", { name: "הצג סיסמה" }));

    expect(screen.getByLabelText("סיסמה", { exact: true })).toHaveAttribute(
      "type",
      "text",
    );
    expect(useLogin).not.toHaveBeenCalled();
  });
});
