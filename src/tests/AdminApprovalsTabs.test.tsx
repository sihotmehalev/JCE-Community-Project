import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, test, vi } from "vitest";
import MatchApprovalsTab from "../components/admin/dashboard/MatchApprovalsTab";
import VolunteerApprovalsTab from "../components/admin/dashboard/VolunteerApprovalsTab";
import {
  approveMatchRequest,
  approveVolunteer,
  declineMatchRequest,
  declineVolunteer,
} from "../api/adminApprovalApi";
import type { AdminFormConfig, AdminPerson, AdminRecord } from "../types/admin.types";

vi.mock("../api/adminApprovalApi", () => ({
  approveMatchRequest: vi.fn(),
  approveVolunteer: vi.fn(),
  declineMatchRequest: vi.fn(),
  declineVolunteer: vi.fn(),
}));

const REQUESTER: AdminPerson = {
  id: "requester-1",
  role: "requester",
  fullName: "Dana",
  email: "dana@example.com",
  age: 60,
  gender: "נקבה",
  profession: "",
  maritalStatus: "נשוי/אה",
  personal: true,
  approved: "",
  activeMatchIds: [],
  derivedDisplayStatus: "פעיל",
  reason: "תמיכה",
};

const VOLUNTEER: AdminPerson = {
  id: "volunteer-1",
  role: "volunteer",
  fullName: "Roni",
  email: "roni@example.com",
  age: 65,
  gender: "נקבה",
  profession: "מורה",
  maritalStatus: "נשוי/אה",
  personal: false,
  approved: "pending",
  activeMatchIds: [],
  derivedDisplayStatus: "ממתין לאישור",
  location: "ירושלים",
  availableDays: ["ראשון"],
};

const CONFIG: AdminFormConfig = { hideNoteField: false, customFields: [] };
const REQUEST: AdminRecord = {
  id: "request-1",
  requesterId: REQUESTER.id,
  volunteerId: VOLUNTEER.id,
  requesterInfo: REQUESTER,
  volunteerInfo: VOLUNTEER,
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(approveMatchRequest).mockResolvedValue();
  vi.mocked(approveVolunteer).mockResolvedValue();
  vi.mocked(declineMatchRequest).mockResolvedValue();
  vi.mocked(declineVolunteer).mockResolvedValue();
});

describe("volunteer approvals", () => {
  test("shows only pending volunteers and approves the selected volunteer", async () => {
    const user = userEvent.setup();
    render(
      <VolunteerApprovalsTab
        volunteers={[VOLUNTEER, { ...VOLUNTEER, id: "approved", approved: "true" }]}
        formConfig={CONFIG}
      />,
    );

    expect(screen.getByText("Roni")).toBeInTheDocument();
    expect(screen.queryByText("approved")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "אשר מתנדב" }));

    expect(approveVolunteer).toHaveBeenCalledWith(VOLUNTEER.id);
    expect(await screen.findByText("מתנדב אושר בהצלחה!")).toBeInTheDocument();
  });

  test("declines the selected volunteer and reports a failed action", async () => {
    const errorLog = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(declineVolunteer).mockRejectedValueOnce(new Error("permission-denied"));
    const user = userEvent.setup();
    render(<VolunteerApprovalsTab volunteers={[VOLUNTEER]} formConfig={CONFIG} />);
    await user.click(screen.getByRole("button", { name: "דחה מתנדב" }));

    expect(declineVolunteer).toHaveBeenCalledWith(VOLUNTEER.id);
    expect(await screen.findByText("שגיאה בדחיית המתנדב")).toBeInTheDocument();
    expect(errorLog).toHaveBeenCalled();
    errorLog.mockRestore();
  });

  test("moves back to the last available page when pending items shrink", async () => {
    const user = userEvent.setup();
    const volunteers = Array.from({ length: 4 }, (_, index) => ({
      ...VOLUNTEER,
      id: `volunteer-${index}`,
      fullName: `Volunteer ${index}`,
    }));
    const { rerender } = render(
      <VolunteerApprovalsTab volunteers={volunteers} formConfig={CONFIG} />,
    );
    await user.click(screen.getByRole("button", { name: "הבא" }));
    expect(screen.getByText("עמוד 2 מתוך 2")).toBeInTheDocument();

    rerender(
      <VolunteerApprovalsTab volunteers={volunteers.slice(0, 3)} formConfig={CONFIG} />,
    );
    expect(await screen.findByText("עמוד 1 מתוך 1")).toBeInTheDocument();
  });
});

describe("match approvals", () => {
  const props = {
    requests: [REQUEST],
    requesterFormConfig: CONFIG,
    volunteerFormConfig: CONFIG,
    requesters: [REQUESTER],
    volunteers: [VOLUNTEER],
  };

  test("approves a request using its linked participant profiles", async () => {
    const user = userEvent.setup();
    render(<MatchApprovalsTab {...props} requesters={[]} volunteers={[]} />);
    await user.click(screen.getByRole("button", { name: "אשר התאמה" }));

    expect(approveMatchRequest).toHaveBeenCalledWith(REQUEST, REQUESTER, VOLUNTEER);
    expect(await screen.findByText("הבקשה אושרה והתאמה נוצרה בהצלחה!")).toBeInTheDocument();
  });

  test("declines a request using the current participant data", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<MatchApprovalsTab {...props} />);
    const requester = { ...REQUESTER, email: "updated-requester@example.com" };
    const volunteer = { ...VOLUNTEER, email: "updated-volunteer@example.com" };
    rerender(
      <MatchApprovalsTab
        {...props}
        requesters={[requester]}
        volunteers={[volunteer]}
      />,
    );
    await user.click(screen.getByRole("button", { name: "דחה התאמה" }));

    expect(declineMatchRequest).toHaveBeenCalledWith(REQUEST.id, requester, volunteer);
    expect(await screen.findByText("הבקשה נדחתה.")).toBeInTheDocument();
  });

  test("blocks approval but still allows decline when a profile is missing", async () => {
    const user = userEvent.setup();
    render(
      <MatchApprovalsTab
        {...props}
        requests={[{ ...REQUEST, volunteerInfo: undefined }]}
        volunteers={[]}
      />,
    );

    const errorLog = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      await user.click(screen.getByRole("button", { name: "אשר התאמה" }));
      expect(await screen.findByText("שגיאה באישור הבקשה")).toBeInTheDocument();
      expect(approveMatchRequest).not.toHaveBeenCalled();
    } finally {
      errorLog.mockRestore();
    }

    await user.click(screen.getByRole("button", { name: "הבנתי" }));
    await user.click(screen.getByRole("button", { name: "דחה התאמה" }));
    expect(declineMatchRequest).toHaveBeenCalledWith(REQUEST.id, REQUESTER, undefined);
    expect(await screen.findByText("הבקשה נדחתה.")).toBeInTheDocument();
  });
});
