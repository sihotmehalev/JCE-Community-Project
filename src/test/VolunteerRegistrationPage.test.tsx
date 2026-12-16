import { FirebaseError } from "firebase/app";
import {
  createUserWithEmailAndPassword,
  signOut,
  type User,
} from "firebase/auth";
import { getDoc } from "firebase/firestore";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import RegisterVolunteerPage from "../pages/RegisterVolunteerPage";
import { auth } from "../config/firebaseConfig";


const navigate = vi.hoisted(() => vi.fn());
const batch = vi.hoisted(() => ({
  set: vi.fn(),
  commit: vi.fn(),
}));
const USER = { uid: "volunteer-1" } as User;

vi.mock("react-router", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react-router")>()),
  useNavigate: () => navigate,
}));
vi.mock("../../../config/firebaseConfig", () => ({
  auth: { currentUser: { uid: "volunteer-1" } },
  db: { name: "db" },
}));
vi.mock("firebase/auth", () => ({
  createUserWithEmailAndPassword: vi.fn(),
  signOut: vi.fn(),
}));
vi.mock("firebase/firestore", () => ({
  doc: vi.fn((_db: unknown, ...segments: string[]) => ({
    path: segments.join("/"),
  })),
  getDoc: vi.fn(),
  increment: vi.fn((amount: number) => ({ increment: amount })),
  serverTimestamp: vi.fn(() => "SERVER_TIMESTAMP"),
  writeBatch: vi.fn(() => batch),
}));

function renderPage() {
  const user = userEvent.setup();
  const view = render(<RegisterVolunteerPage />);
  return { user, ...view };
}

async function fillRequiredFields(
  user: ReturnType<typeof userEvent.setup>,
  agree: boolean,
) {
  await user.type(screen.getByLabelText("אימייל"), "volunteer@example.com");
  await user.type(screen.getByLabelText("סיסמה"), "Passw0rd!");
  await user.type(screen.getByLabelText("שם מלא"), "Vered Volunteer");
  await user.selectOptions(screen.getByLabelText("מגדר"), "נקבה");
  await user.selectOptions(
    screen.getByLabelText("מצב משפחתי"),
    "רווק/ה",
  );
  await user.selectOptions(
    screen.getByLabelText("מקצוע"),
    "עובד/ת סוציאלי/ת",
  );
  await user.type(screen.getByLabelText("טלפון"), "0501234567");
  await user.selectOptions(
    screen.getByLabelText("רמת ניסיון"),
    "אין ניסיון קודם",
  );
  if (agree) {
    await user.click(
      screen.getByRole("checkbox", {
        name: /אני מצהיר\/ה כי כל הפרטים נכונים/,
      }),
    );
  }
}

beforeEach(() => {
  vi.clearAllMocks();
  batch.set.mockReturnValue(undefined);
  batch.commit.mockResolvedValue(undefined);
  vi.mocked(getDoc).mockResolvedValue({
    exists: () => true,
    data: () => ({
      customFields: [
        {
          name: "supportArea",
          label: "תחום תמיכה",
          type: "text",
          required: false,
        },
      ],
    }),
  } as Awaited<ReturnType<typeof getDoc>>);
  vi.mocked(createUserWithEmailAndPassword).mockResolvedValue({
    user: USER,
  } as Awaited<ReturnType<typeof createUserWithEmailAndPassword>>);
  vi.mocked(signOut).mockResolvedValue();
});

afterEach(() => {
  vi.restoreAllMocks();
});

test("renders registration fields and an admin-configured custom field", async () => {
  renderPage();

  expect(
    screen.getByRole("heading", { name: "הרשמה כמתנדב" }),
  ).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "הצג סיסמה" })).toBeInTheDocument();
  expect(await screen.findByLabelText("תחום תמיכה")).toBeInTheDocument();
});

test("shows custom details for other choices without losing entered values", async () => {
  const { user } = renderPage();
  await screen.findByLabelText("תחום תמיכה");

  const email = screen.getByLabelText("אימייל");
  await user.type(email, "volunteer@example.com");
  await user.selectOptions(screen.getByLabelText("מגדר"), "אחר");
  await user.type(screen.getByPlaceholderText("פרט/י מגדר"), "מגדר מותאם");
  await user.selectOptions(
    screen.getByLabelText("רמת ניסיון"),
    "אחר",
  );
  await user.type(
    screen.getByLabelText("פרט/י את הניסיון שלך"),
    "ניסיון מותאם",
  );
  await user.click(screen.getByRole("checkbox", { name: "אחר" }));
  await user.type(
    screen.getByPlaceholderText("פרט/י שעות זמינות"),
    "לילה",
  );
  await user.click(screen.getByRole("button", { name: "הצג סיסמה" }));

  expect(screen.getByLabelText("סיסמה")).toHaveAttribute("type", "text");
  expect(email).toHaveValue("volunteer@example.com");
  expect(screen.getByPlaceholderText("פרט/י מגדר")).toHaveValue(
    "מגדר מותאם",
  );
});

test("requires agreement before creating the account", async () => {
  const { user } = renderPage();
  await screen.findByLabelText("תחום תמיכה");
  await fillRequiredFields(user, false);

  await user.click(screen.getByRole("button", { name: "הירשם" }));

  expect(
    await screen.findByText("יש לאשר את ההצהרה כדי להמשיך"),
  ).toBeInTheDocument();
  expect(createUserWithEmailAndPassword).not.toHaveBeenCalled();
});

test("creates the auth user and atomically saves the volunteer profile", async () => {
  const { user, unmount } = renderPage();
  await screen.findByLabelText("תחום תמיכה");
  await fillRequiredFields(user, true);
  await user.type(screen.getByLabelText("תחום תמיכה"), "הקשבה");

  await user.click(screen.getByRole("button", { name: "הירשם" }));

  await waitFor(() => {
    expect(navigate).toHaveBeenCalledWith("/", {
      state: {
        message: "נרשמת בהצלחה! בקשתך תיבדק על ידי מנהל המערכת.",
        type: "success",
      },
    });
  });
  expect(createUserWithEmailAndPassword).toHaveBeenCalledWith(
    auth,
    "volunteer@example.com",
    "Passw0rd!",
  );
  expect(batch.set).toHaveBeenCalledWith(
    { path: "Users/Info/Volunteers/volunteer-1" },
    expect.objectContaining({
      email: "volunteer@example.com",
      fullName: "Vered Volunteer",
      phone: "0501234567",
      supportArea: "הקשבה",
      role: "volunteer",
      approved: "pending",
      createdAt: "SERVER_TIMESTAMP",
      lastActivity: "SERVER_TIMESTAMP",
    }),
  );
  expect(batch.set).toHaveBeenCalledWith(
    { path: "Users/Info" },
    { Volunteers: { increment: 1 } },
    { merge: true },
  );
  expect(batch.commit).toHaveBeenCalledOnce();

  unmount();
  await waitFor(() => expect(signOut).toHaveBeenCalledWith(auth));
});

test("translates duplicate email errors", async () => {
  vi.mocked(createUserWithEmailAndPassword).mockRejectedValue(
    new FirebaseError("auth/email-already-in-use", "raw"),
  );
  const { user } = renderPage();
  await screen.findByLabelText("תחום תמיכה");
  await fillRequiredFields(user, true);

  fireEvent.submit(screen.getByRole("button", { name: "הירשם" }).closest("form")!);

  expect(
    await screen.findByText("כתובת אימייל זו כבר רשומה במערכת."),
  ).toBeInTheDocument();
});
