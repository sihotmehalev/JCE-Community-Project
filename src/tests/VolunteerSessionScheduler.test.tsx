import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import VolunteerSessionScheduler from "../components/dashboards/VolunteerSessionScheduler";
import type { VolunteerDashboardMatch } from "../types/volunteerDashboard.types";

const match: VolunteerDashboardMatch = {
  id: "match-1",
  requesterId: "requester-1",
  volunteerId: "volunteer-1",
  requester: { id: "requester-1" },
};

test("submits a selected date, duration, and location and closes on success", async () => {
  const user = userEvent.setup();
  const onClose = vi.fn();
  const handleScheduleSession = vi.fn(async ({ onSuccess }) => {
    onSuccess?.();
    return true;
  });
  render(
    <VolunteerSessionScheduler
      match={match}
      onClose={onClose}
      handleScheduleSession={handleScheduleSession}
    />,
  );

  await user.type(screen.getByLabelText("תאריך ושעה"), "2030-01-02T10:30");
  await user.selectOptions(screen.getByLabelText("משך המפגש"), "45");
  await user.selectOptions(screen.getByLabelText("אופן המפגש"), "phone");
  await user.type(screen.getByLabelText("הערות למפגש"), "נקודת שיחה");
  await user.click(screen.getByRole("button", { name: "קבע מפגש" }));

  expect(handleScheduleSession).toHaveBeenCalledWith(expect.objectContaining({
    match,
    scheduledTime: "2030-01-02T10:30",
    duration: 45,
    location: "phone",
    notes: "נקודת שיחה",
  }));
  expect(onClose).toHaveBeenCalledOnce();
});

test("shows an error and stays open when scheduling fails", async () => {
  const user = userEvent.setup();
  const onClose = vi.fn();
  const handleScheduleSession = vi.fn(async () => false);
  render(
    <VolunteerSessionScheduler
      match={match}
      onClose={onClose}
      handleScheduleSession={handleScheduleSession}
    />,
  );

  await user.type(screen.getByLabelText("תאריך ושעה"), "2030-01-02T10:30");
  await user.click(screen.getByRole("button", { name: "קבע מפגש" }));

  expect(await screen.findByRole("alert"))
    .toHaveTextContent("אירעה שגיאה בקביעת המפגש");
  expect(onClose).not.toHaveBeenCalled();
});
