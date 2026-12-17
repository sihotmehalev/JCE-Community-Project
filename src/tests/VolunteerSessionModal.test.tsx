import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vitest";
import { VolunteerSessionModal } from "../components/dashboards/VolunteerSessionModal";
import type { VolunteerDashboardSession } from "../types/volunteerDashboard.types";

const futureSession: VolunteerDashboardSession = {
  id: "future-session",
  scheduledTime: new Date("2030-01-02T10:30:00.000Z"),
  status: "scheduled",
  durationMinutes: 45,
  location: "video",
  notes: "נושא לשיחה",
};

const pastSession: VolunteerDashboardSession = {
  id: "past-session",
  scheduledTime: new Date("2020-01-02T10:30:00.000Z"),
  status: "scheduled",
  durationMinutes: 60,
};

test("shows upcoming sessions and a Google Calendar link", () => {
  render(
    <VolunteerSessionModal
      title="מפגשים מתוכננים"
      sessions={[futureSession]}
      onClose={() => {}}
      partnerName="דנה"
    />,
  );

  expect(screen.getByRole("dialog", { name: "מפגשים מתוכננים" })).toBeInTheDocument();
  expect(screen.getByText("נושא לשיחה")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: /הוסף ליומן גוגל/ }))
    .toHaveAttribute("href", expect.stringContaining("action=TEMPLATE"));
});

test("opens session completion form for overdue unfinished sessions", async () => {
  const user = userEvent.setup();
  render(
    <VolunteerSessionModal
      title="מפגשים להשלמה"
      sessions={[pastSession]}
      onClose={() => {}}
      showCompletionButton
    />,
  );

  await user.click(screen.getByRole("button", { name: "סמן כהושלם והוסף סיכום" }));
  expect(screen.getByRole("dialog", { name: "סיכום מפגש" })).toBeInTheDocument();
});
