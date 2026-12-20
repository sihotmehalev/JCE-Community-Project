import { Profiler, type ProfilerOnRenderCallback } from "react";
import { MemoryRouter } from "react-router";
import { FirebaseError } from "firebase/app";

import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import {
  createUserWithEmailAndPassword,
  deleteUser,
  signOut,
  type User,
} from "firebase/auth";
import { getDoc } from "firebase/firestore";

import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { auth } from "../config/firebaseConfig";
import RequesterRegistrationPage from "../pages/RequesterRegistrationPage";
import * as otherOptionSelect from "../components/auth/requester-registration/OtherOptionSelect";

const navigate = vi.hoisted(() => vi.fn());
const batch = vi.hoisted(() => ({
  set: vi.fn(),
  commit: vi.fn(),
}));
const USER = { uid: "requester-1" } as User;

vi.mock("react-router", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react-router")>()),
  useNavigate: () => navigate,
}));
vi.mock("../config/firebaseConfig", () => ({
  auth: { name: "auth", currentUser: null },
  db: { name: "db" },
}));
vi.mock("firebase/auth", () => ({
  createUserWithEmailAndPassword: vi.fn(),
  deleteUser: vi.fn(),
  signOut: vi.fn(),
}));
vi.mock("firebase/firestore", () => ({
  collection: vi.fn((_db: unknown, name: string) => ({ path: name })),
  doc: vi.fn((_dbOrCollection: unknown, ...segments: string[]) => ({
    path: segments.join("/") || "Requests/generated",
  })),
  getDoc: vi.fn(),
  increment: vi.fn((amount: number) => ({ increment: amount })),
  serverTimestamp: vi.fn(() => "SERVER_TIMESTAMP"),
  writeBatch: vi.fn(() => batch),
}));

function renderPage(onRender?: ProfilerOnRenderCallback) {
  const user = userEvent.setup();
  render(
    <MemoryRouter>
      <Profiler id="requester-registration" onRender={onRender ?? (() => {})}>
        <RequesterRegistrationPage />
      </Profiler>
    </MemoryRouter>,
  );
  return { user };
}

async function fillRequiredFields(
  user: ReturnType<typeof userEvent.setup>,
): Promise<void> {
  await user.type(screen.getByLabelText("אימייל"), "requester@example.com");
  await user.type(screen.getByLabelText("סיסמה"), "Passw0rd!");
  await user.type(screen.getByLabelText("שם מלא"), "Rina Requester");
  await user.selectOptions(screen.getByLabelText("מגדר"), "נקבה");
  await user.selectOptions(screen.getByLabelText("מצב משפחתי"), "רווק/ה");
  await user.type(screen.getByRole("textbox", { name: "טלפון" }), "0501234567");
  await user.selectOptions(screen.getByLabelText("זמנים מועדפים"), "בוקר");
}

async function agreeToTerms(
  user: ReturnType<typeof userEvent.setup>,
): Promise<void> {
  const checkboxes = screen
    .getByRole("group", { name: "אישורים והסכמות" })
    .querySelectorAll('input[type="checkbox"]');
  for (const checkbox of checkboxes) {
    await user.click(checkbox);
  }
}

beforeEach(() => {
  vi.clearAllMocks();
  batch.set.mockReturnValue(undefined);
  batch.commit.mockResolvedValue(undefined);
  vi.mocked(getDoc).mockResolvedValue({
    exists: () => true,
    data: () => ({
      hideNoteField: false,
      customFields: [
        {
          name: "supportArea",
          label: "תחום תמיכה נוסף",
          type: "text",
          required: false,
        },
      ],
    }),
  } as Awaited<ReturnType<typeof getDoc>>);
  vi.mocked(createUserWithEmailAndPassword).mockResolvedValue({
    user: USER,
  } as Awaited<ReturnType<typeof createUserWithEmailAndPassword>>);
  vi.mocked(deleteUser).mockResolvedValue();
  vi.mocked(signOut).mockResolvedValue();
});

afterEach(() => {
  vi.restoreAllMocks();
});

test("renders registration fields and an admin-configured custom field", async () => {
  renderPage();

  expect(
    screen.getByRole("heading", { name: "הרשמה כפונה" }),
  ).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "הצג סיסמה" })).toBeInTheDocument();
  expect(await screen.findByLabelText("תחום תמיכה נוסף")).toBeInTheDocument();
  expect(screen.getByLabelText("משהו מהלב... (אופציונלי)")).toBeInTheDocument();
  expect(screen.getByRole("group", { name: "אישורים והסכמות" }))
    .not.toHaveTextContent(/בינה מלאכותית|AI/);
});

describe("form validation and rendering", () => {
  test("typing does not re-render the registration page", async () => {
    const onRender = vi.fn<ProfilerOnRenderCallback>();
    const { user } = renderPage(onRender);
    await screen.findByLabelText("תחום תמיכה נוסף");
    onRender.mockClear();

    await user.type(screen.getByLabelText("אימייל"), "person@example.com");

    expect(onRender).not.toHaveBeenCalled();
  });

  test("switching who the request is for only updates the on-behalf fields", async () => {
    const renderOtherSelect = vi.spyOn(otherOptionSelect, "default");
    const { user } = renderPage();
    await screen.findByLabelText("תחום תמיכה נוסף");
    renderOtherSelect.mockClear();

    const onBehalfOf = screen.getByLabelText("פונה עבור");
    await user.selectOptions(onBehalfOf, "אדם אחר בידיעתו");
    expect(screen.getByPlaceholderText("שם האדם שעבורו הפנייה")).toBeVisible();

    await user.selectOptions(onBehalfOf, "עצמי");
    expect(screen.queryByPlaceholderText("שם האדם שעבורו הפנייה")).not.toBeInTheDocument();
    expect(renderOtherSelect).not.toHaveBeenCalled();
  });

  test("requires all agreements", async () => {
    const { user } = renderPage();
    await fillRequiredFields(user);
    await user.click(screen.getByRole("button", { name: "הירשם" }));

    expect(
      await screen.findByText("יש לאשר את כל התנאים כדי להמשיך"),
    ).toBeInTheDocument();
    expect(createUserWithEmailAndPassword).not.toHaveBeenCalled();
  });

  test("rejects a phone number that is not ten digits", async () => {
    const { user } = renderPage();
    await fillRequiredFields(user);
    await user.clear(screen.getByRole("textbox", { name: "טלפון" }));
    await user.type(screen.getByRole("textbox", { name: "טלפון" }), "123");
    await agreeToTerms(user);
    await user.click(screen.getByRole("button", { name: "הירשם" }));

    expect(
      await screen.findByText("יש להזין מספר טלפון תקין בעל 10 ספרות."),
    ).toBeInTheDocument();
    expect(createUserWithEmailAndPassword).not.toHaveBeenCalled();
  });

  test("toggling the password visibility leaves other input values intact", async () => {
    const { user } = renderPage();
    const email = screen.getByLabelText("אימייל");
    await user.type(email, "person@example.com");
    await user.click(screen.getByRole("button", { name: "הצג סיסמה" }));

    expect(screen.getByLabelText("סיסמה")).toHaveAttribute("type", "text");
    expect(email).toHaveValue("person@example.com");
  });
});

test("creates the auth user and atomically saves the profile, request and counter", async () => {
  const { user } = renderPage();
  await fillRequiredFields(user);
  await user.type(screen.getByLabelText("תחום תמיכה נוסף"), "משפחה");
  await user.type(screen.getByLabelText("סיבת הפנייה"), "מבקשת תמיכה");
  await user.type(screen.getByLabelText("מה הצורך שלך בתמיכה?"), "שיחה");
  await agreeToTerms(user);
  await user.click(screen.getByRole("button", { name: "הירשם" }));

  expect(await screen.findByText("נרשמת בהצלחה!")).toBeInTheDocument();
  expect(createUserWithEmailAndPassword).toHaveBeenCalledWith(
    auth,
    "requester@example.com",
    "Passw0rd!",
  );
  expect(batch.set).toHaveBeenCalledWith(
    { path: "Users/Info/Requesters/requester-1" },
    expect.objectContaining({
      email: "requester@example.com",
      fullName: "Rina Requester",
      supportArea: "משפחה",
      role: "requester",
      approved: true,
      createdAt: "SERVER_TIMESTAMP",
      lastActivity: "SERVER_TIMESTAMP",
    }),
  );
  expect(batch.set).toHaveBeenCalledWith(
    { path: "Requests/generated" },
    expect.objectContaining({
      requesterId: USER.uid,
      reason: "מבקשת תמיכה",
      needs: "שיחה",
      status: "waiting_for_first_approval",
    }),
  );
  expect(batch.set).toHaveBeenCalledWith(
    { path: "Users/Info" },
    { Requesters: { increment: 1 } },
    { merge: true },
  );
  expect(batch.commit).toHaveBeenCalledOnce();
  expect(signOut).toHaveBeenCalledWith(auth);

  await user.click(screen.getByRole("button", { name: "הבנתי" }));
  await waitFor(() =>
    expect(navigate).toHaveBeenCalledWith("/requester-dashboard"),
  );
});

test("reports successful registration if the account cannot be signed out", async () => {
  const error = new Error("Sign-out failed");
  vi.mocked(signOut).mockRejectedValue(error);
  const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
  const { user } = renderPage();
  await fillRequiredFields(user);
  await agreeToTerms(user);
  await user.click(screen.getByRole("button", { name: "הירשם" }));

  expect(
    await screen.findByText(
      "נרשמת בהצלחה, אך לא הצלחנו לנתק אותך אוטומטית. אפשר להמשיך לאזור האישי.",
    ),
  ).toBeInTheDocument();
  expect(batch.commit).toHaveBeenCalledOnce();
  expect(deleteUser).not.toHaveBeenCalled();
  expect(consoleError).toHaveBeenCalledWith(
    "[RegisterRequesterPage] Registration succeeded but sign-out failed:",
    error,
  );
  await user.click(screen.getByRole("button", { name: "הבנתי" }));
  expect(navigate).toHaveBeenCalledWith("/requester-dashboard");
});

test("translates duplicate email errors", async () => {
  vi.mocked(createUserWithEmailAndPassword).mockRejectedValue(
    new FirebaseError("auth/email-already-in-use", "raw"),
  );
  const { user } = renderPage();
  await fillRequiredFields(user);
  await agreeToTerms(user);
  await user.click(screen.getByRole("button", { name: "הירשם" }));

  expect(
    await screen.findByText("כתובת אימייל זו כבר רשומה במערכת."),
  ).toBeInTheDocument();
});

test("deletes the newly created auth user if saving registration data fails", async () => {
  const error = new Error("Firestore unavailable");
  batch.commit.mockRejectedValue(error);
  const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
  const { user } = renderPage();
  await fillRequiredFields(user);
  await agreeToTerms(user);
  await user.click(screen.getByRole("button", { name: "הירשם" }));

  expect(await screen.findByText("שגיאה ברישום. נסה שוב.")).toBeInTheDocument();
  expect(deleteUser).toHaveBeenCalledWith(USER);
  expect(signOut).not.toHaveBeenCalled();
  expect(consoleError).toHaveBeenCalledWith("Registration error:", error);
});
