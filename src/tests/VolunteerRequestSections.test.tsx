import { render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import VolunteerRequestSections from "../components/dashboards/VolunteerRequestSections";
import type { VolunteerDashboardRequest } from "../types/volunteerDashboard.types";

vi.mock("../api/volunteerDashboardApi", () => ({
  fetchRequesterAdminConfig: vi.fn(async () => ({ customFields: [] })),
}));

const request: VolunteerDashboardRequest = {
  id: "request-1",
  requester: { id: "requester-1" },
};

test("renders the selected request collection or its empty state", () => {
  const props = {
    personal: true,
    directRequests: [request],
    openRequests: [],
    adminApprovalRequests: [],
    onAction: vi.fn(),
  };
  const { rerender } = render(
    <VolunteerRequestSections {...props} activeTab="openRequests" />,
  );

  expect(screen.getByText("אין פונים זמינים")).toBeInTheDocument();

  rerender(
    <VolunteerRequestSections {...props} activeTab="directRequests" />,
  );
  expect(screen.getByText("בקשות ישירות")).toBeInTheDocument();
  expect(screen.getByText("סיבת הפנייה")).toBeInTheDocument();

  rerender(
    <VolunteerRequestSections {...props} activeTab="directRequests" personal={false} />,
  );
  expect(screen.queryByText("בקשות ישירות")).not.toBeInTheDocument();
});
