import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import VolunteerDashboardTabs from "../components/dashboards/VolunteerDashboardTabs";

test("shows request and match counts and reports selected tab", async () => {
  const user = userEvent.setup();
  const onTabChange = vi.fn();
  render(
    <VolunteerDashboardTabs
      personal
      activeTab="directRequests"
      directCount={2}
      poolCount={3}
      adminApprovalCount={1}
      activeMatchCount={4}
      onTabChange={onTabChange}
    />,
  );

  expect(screen.getByRole("button", { name: "בקשות ישירות (2)" }))
    .toHaveAttribute("aria-pressed", "true");
  expect(screen.getByRole("button", { name: "דפדוף בפונים (3)" }))
    .toBeInTheDocument();
  expect(screen.getByRole("button", { name: "שיבוצים פעילים (4)" }))
    .toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "בקשות ממתינות לאישור מנהל (1)" }));
  expect(onTabChange).toHaveBeenCalledWith("adminApproval");
});

test("only shows active matches for admin-assigned volunteers", () => {
  render(
    <VolunteerDashboardTabs
      personal={false}
      activeTab="activeMatches"
      directCount={0}
      poolCount={0}
      adminApprovalCount={0}
      activeMatchCount={1}
      onTabChange={vi.fn()}
    />,
  );

  expect(screen.getByRole("button", { name: "שיבוצים פעילים (1)" }))
    .toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /בקשות ישירות/ }))
    .not.toBeInTheDocument();
});
