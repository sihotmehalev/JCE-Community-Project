import { Profiler, type ProfilerOnRenderCallback } from "react";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { User } from "firebase/auth";
import { getDoc, updateDoc } from "firebase/firestore";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { AuthContext } from "../context/auth/AuthContext";
import ProfilePage from "../pages/ProfilePage";
import ProfileAlert from "../components/profile/ProfileAlert";
import { SAVED_MESSAGE } from "../consts/profileForm";
import type { UserRole } from "../utils/userRole";

vi.mock("../config/firebaseConfig", () => ({ auth: {}, db: {} }));
vi.mock("firebase/firestore", () => ({
  doc: vi.fn((_db: unknown, ...segments: string[]) => ({
    path: segments.join("/"),
  })),
  getDoc: vi.fn(),
  updateDoc: vi.fn(),
}));

const USER = { uid: "requester-1" } as User;
const PROFILE_PATH = "Users/Info/Requesters/requester-1";
const PROFILE = {
  fullName: "Rina Requester",
  email: "rina@example.com",
  phone: "0501234567",
  gender: "non-binary",
  chatPref: ["טלפון", "וידאו"],
  note: "",
  agree4: true,
  declinedVolunteers: ["v1"],
  supportArea: "שינה",
};
const REQUESTER_CONFIG = {
  customFields: [{ name: "supportArea", label: "תחום תמיכה נוסף", type: "text" }],
};

type Snapshot = Awaited<ReturnType<typeof getDoc>>;
const snapshot = (data: object | null) =>
  ({ exists: () => data !== null, data: () => data }) as unknown as Snapshot;

function mockDocuments(profile: object | null = PROFILE) {
  vi.mocked(getDoc).mockImplementation(async (ref) =>
    snapshot(ref.path === PROFILE_PATH ? profile : REQUESTER_CONFIG),
  );
}

function deferred() {
  let resolve!: () => void;
  const promise = new Promise<void>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

async function renderPage(
  { role = "requester", onRender }: { role?: UserRole; onRender?: ProfilerOnRenderCallback } = {},
) {
  const user = userEvent.setup();
  render(
    <AuthContext value={{ status: "ready", user: USER, role, refreshRole: vi.fn() }}>
      <Profiler id="profile" onRender={onRender ?? (() => {})}>
        <ProfilePage />
      </Profiler>
    </AuthContext>,
  );
  await screen.findByRole("heading", { name: "הפרופיל שלי" });
  return { user };
}

async function startEditing(user: ReturnType<typeof userEvent.setup>) {
  await user.click(await screen.findByRole("button", { name: "ערוך פרופיל" }));
}

const saveButton = () => screen.getByRole("button", { name: /^(שמור שינויים|שומר\.\.\.)$/ });
const nameInput = () => screen.getByRole("textbox", { name: "שם מלא:" });

beforeEach(() => {
  vi.clearAllMocks();
  mockDocuments();
  vi.mocked(updateDoc).mockResolvedValue();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("ProfilePage", () => {
  test("shows the role sections, formatted values and admin custom fields", async () => {
    await renderPage();

    expect(screen.getByText("פונה")).toBeInTheDocument();
    const personal = await screen.findByRole("region", { name: "פרטים אישיים" });
    expect(within(personal).getByText("non-binary")).toBeInTheDocument();
    const preferences = screen.getByRole("region", { name: "העדפות ופרטי פנייה" });
    expect(within(preferences).getByText("טלפון, וידאו")).toBeInTheDocument();
    expect(within(preferences).getByText("לא צוין")).toBeInTheDocument();
    const extra = screen.getByRole("region", { name: "מידע נוסף" });
    expect(within(extra).getByText("תחום תמיכה נוסף:")).toBeInTheDocument();
    expect(screen.queryByText("agree4:")).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "פרטי התנדבות" })).not.toBeInTheDocument();
    expect(vi.mocked(getDoc).mock.calls.map(([ref]) => ref.path)).toEqual([
      PROFILE_PATH,
      "admin_form_configs/requester_config",
    ]);
  });

  test("opens the edit form without submitting and keeps 'other' values selected", async () => {
    const { user } = await renderPage();

    await startEditing(user);

    expect(updateDoc).not.toHaveBeenCalled();
    expect(saveButton()).toHaveAttribute("type", "submit");
    expect(nameInput()).toHaveValue("Rina Requester");
    expect(screen.getByRole("combobox", { name: "מגדר:" })).toHaveValue("non-binary");
    expect(screen.getByText("rina@example.com")).toBeInTheDocument();
  });

  test("saves only the changed fields and keeps read-only fields visible", async () => {
    const { user } = await renderPage();
    await startEditing(user);

    await user.clear(nameInput());
    await user.type(nameInput(), "Rina Cohen");
    const chatPref = screen.getByRole("group", { name: "העדפות לשיחה:" });
    await user.click(within(chatPref).getByRole("checkbox", { name: "בהתכתבות" }));
    await user.click(saveButton());

    expect(updateDoc).toHaveBeenCalledExactlyOnceWith(
      { path: PROFILE_PATH },
      { fullName: "Rina Cohen", chatPref: ["טלפון", "וידאו", "בהתכתבות"] },
    );
    expect(await screen.findByRole("status")).toHaveTextContent("הפרטים עודכנו בהצלחה");
    expect(screen.getByText("Rina Cohen")).toBeInTheDocument();
    expect(screen.getByText("טלפון, וידאו, בהתכתבות")).toBeInTheDocument();
    expect(screen.getByText("rina@example.com")).toBeInTheDocument();
  });

  test("leaves edit mode without writing when nothing changed", async () => {
    const { user } = await renderPage();
    await startEditing(user);

    await user.click(saveButton());

    expect(updateDoc).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "ערוך פרופיל" })).toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  test("rejects an invalid phone number without writing", async () => {
    const { user } = await renderPage();
    await startEditing(user);

    const phone = screen.getByRole("textbox", { name: "טלפון:" });
    await user.clear(phone);
    await user.type(phone, "050123{Enter}");

    expect(screen.getByRole("alert")).toHaveTextContent(
      "מספר הטלפון חייב להכיל 10 ספרות בדיוק.",
    );
    expect(updateDoc).not.toHaveBeenCalled();
    expect(phone).toHaveValue("050123");
  });

  test("discards edits on cancel", async () => {
    const { user } = await renderPage();
    await startEditing(user);
    await user.type(nameInput(), " changed");

    await user.click(screen.getByRole("button", { name: "בטל" }));

    expect(screen.getByText("Rina Requester")).toBeInTheDocument();
    await startEditing(user);
    expect(nameInput()).toHaveValue("Rina Requester");
  });

  test("keeps the form visible and disabled while saving", async () => {
    const save = deferred();
    vi.mocked(updateDoc).mockReturnValue(save.promise);
    const { user } = await renderPage();
    await startEditing(user);
    await user.type(nameInput(), "!");

    await user.click(saveButton());

    expect(saveButton()).toHaveTextContent("שומר...");
    expect(saveButton()).toBeDisabled();
    expect(screen.getByRole("button", { name: "בטל" })).toBeDisabled();
    expect(nameInput()).toBeDisabled();

    await act(async () => save.resolve());
    expect(await screen.findByRole("status")).toBeInTheDocument();
  });

  test("stays in edit mode with the typed values when saving fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(updateDoc).mockRejectedValue(new Error("permission-denied"));
    const { user } = await renderPage();
    await startEditing(user);
    await user.type(nameInput(), "!");

    await user.click(saveButton());

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "שגיאה בעדכון הפרטים: permission-denied",
    );
    expect(nameInput()).toHaveValue("Rina Requester!");
    expect(nameInput()).toBeEnabled();
  });

  test("shows an error instead of a spinner when the profile cannot load", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    mockDocuments(null);

    await renderPage();

    expect(await screen.findByRole("alert")).toHaveTextContent("שגיאה בטעינת נתוני משתמש.");
    expect(screen.queryByRole("button", { name: "ערוך פרופיל" })).not.toBeInTheDocument();
  });

  test("typing in edit mode does not re-render the page", async () => {
    let renders = 0;
    const { user } = await renderPage({ onRender: () => renders++ });
    await startEditing(user);
    await waitFor(() => expect(nameInput()).toBeInTheDocument());
    const rendersBeforeTyping = renders;

    await user.type(nameInput(), " typing");
    await user.click(screen.getByRole("checkbox", { name: "בהתכתבות" }));

    expect(renders).toBe(rendersBeforeTyping);
  });
});

test("ProfileAlert hides timed messages after their delay", () => {
  vi.useFakeTimers();
  const onDismiss = vi.fn();
  render(<ProfileAlert message={SAVED_MESSAGE} onDismiss={onDismiss} />);

  vi.advanceTimersByTime(2999);
  expect(onDismiss).not.toHaveBeenCalled();
  vi.advanceTimersByTime(1);
  expect(onDismiss).toHaveBeenCalledOnce();
});
