import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";
import { cancelMatch } from "../api/matchSupervisionApi";
import MatchSupervisionTab from "../components/admin/dashboard/MatchSupervisionTab";
import type { AdminFormConfig, AdminPerson, AdminRecord } from "../types/admin.types";

vi.mock("../config/firebaseConfig", () => ({ db: {} }));
vi.mock("../api/matchSupervisionApi", () => ({ cancelMatch: vi.fn() }));

const CONFIG: AdminFormConfig = { hideNoteField: false, customFields: [] };
const REQUESTER: AdminPerson = {
  id: "requester-1",
  role: "requester",
  fullName: "Dana Requester",
  email: "dana@example.com",
  gender: "",
  profession: "",
  maritalStatus: "",
  personal: true,
  approved: "",
  activeMatchIds: [],
  derivedDisplayStatus: "פעיל",
};
const MATCH: AdminRecord = {
  id: "match-1",
  requesterInfo: REQUESTER,
  volunteerInfo: {
    ...REQUESTER,
    id: "volunteer-1",
    role: "volunteer",
    fullName: "Avi Volunteer",
    email: "avi@example.com",
    personal: false,
    approved: "true",
  },
  startDate: { toDate: () => new Date("2026-01-01T10:00:00.000Z") },
};

function renderTab(match = MATCH) {
  render(
    <MatchSupervisionTab
      matches={[match]}
      requesterFormConfig={CONFIG}
      volunteerFormConfig={CONFIG}
    />,
  );
  return userEvent.setup();
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

describe("MatchSupervisionTab cancellation", () => {
  test("starts closed and can be dismissed without cancelling the match", async () => {
    const user = renderTab();
    expect(screen.queryByRole("heading", { name: "ביטול התאמה" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "ביטול התאמה עם Dana Requester" }));
    await user.click(screen.getByRole("button", { name: "ביטול" }));

    expect(screen.queryByRole("heading", { name: "ביטול התאמה" })).not.toBeInTheDocument();
    expect(cancelMatch).not.toHaveBeenCalled();
  });

  test("shows match details and blocks duplicate confirmations until cancellation completes", async () => {
    let finish!: () => void;
    vi.mocked(cancelMatch).mockReturnValueOnce(new Promise(resolve => { finish = resolve; }));
    const user = renderTab();
    await user.click(screen.getByRole("button", { name: "ביטול התאמה עם Dana Requester" }));

    expect(screen.getAllByText("Dana Requester")).toHaveLength(2);
    expect(screen.getAllByText("Avi Volunteer")).toHaveLength(2);
    expect(screen.getByText(/2026/)).toBeInTheDocument();
    expect(screen.getByText("פעיל")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "אישור ביטול התאמה" }));
    const pending = screen.getByRole("button", { name: "מבטל התאמה..." });
    expect(pending).toBeDisabled();
    await user.click(pending);
    expect(cancelMatch).toHaveBeenCalledExactlyOnceWith(MATCH.id);

    await act(async () => finish());
    expect(screen.queryByRole("heading", { name: "ביטול התאמה" })).not.toBeInTheDocument();
    expect(screen.getByText("ההתאמה בוטלה בהצלחה")).toBeInTheDocument();
  });

  test("reports invalid dates when opening the selected match", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    const error = new Error("invalid");
    const user = renderTab({ ...MATCH, startDate: { toDate: () => { throw error; } } });
    await user.click(screen.getByRole("button", { name: "ביטול התאמה עם Dana Requester" }));

    expect(screen.getByText("תאריך לא תקין")).toBeInTheDocument();
    expect(consoleError).toHaveBeenCalledWith("Error formatting date:", error);
  });
});
