import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import VolunteerRequestCard from "../components/dashboards/VolunteerRequestCard";
import { fetchRequesterAdminConfig } from "../api/volunteerDashboardApi";
import type { VolunteerDashboardRequest } from "../types/volunteerDashboard.types";

vi.mock("../api/volunteerDashboardApi", () => ({
  fetchRequesterAdminConfig: vi.fn(),
}));

const request: VolunteerDashboardRequest = {
  id: "request-1",
  requesterId: "requester-1",
  requester: {
    id: "requester-1",
    gender: "נקבה",
    age: 48,
    reason: "צריכה תמיכה",
    frequency: ["פעם בשבוע", "אחר"],
    preferredTimes: ["בוקר"],
    chatPref: ["טלפון"],
    hobby: "גינון",
    privateNote: "פרטי",
  },
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(fetchRequesterAdminConfig).mockResolvedValue({
    customFields: [
      { name: "hobby", label: "תחביב", shareWithPartner: true },
      { name: "privateNote", label: "הערה", shareWithPartner: false },
    ],
  });
});

test("shows requester preferences and only explicitly shared custom fields", async () => {
  render(
    <VolunteerRequestCard
      request={request}
      variant="direct"
      onAction={vi.fn()}
    />,
  );

  expect(screen.getByText("פונה אנונימית")).toBeInTheDocument();
  expect(screen.getByText("פעם בשבוע")).toBeInTheDocument();
  expect(await screen.findByText("תחביב:")).toBeInTheDocument();
  expect(screen.getByText("גינון")).toBeInTheDocument();
  expect(screen.queryByText("פרטי")).not.toBeInTheDocument();
});

test.each([
  ["direct", "אשר", "accept"],
  ["direct", "דחה", "decline"],
  ["pool", "קח פונה זה", "take"],
  ["admin_approval", "בטל בקשה", "withdraw"],
] as const)(
  "dispatches %s request action",
  async (variant, buttonName, action) => {
    const user = userEvent.setup();
    const onAction = vi.fn();
    render(
      <VolunteerRequestCard
        request={request}
        variant={variant}
        onAction={onAction}
      />,
    );

    await user.click(screen.getByRole("button", { name: buttonName }));
    expect(onAction).toHaveBeenCalledWith(request, action);
  },
);
