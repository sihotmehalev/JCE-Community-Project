import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import VolunteerSessionCompletionModal from "../components/dashboards/VolunteerSessionCompletionModal";
import { completeVolunteerSession } from "../api/volunteerDashboardApi";
import type { VolunteerDashboardSession } from "../types/volunteerDashboard.types";

vi.mock("../api/volunteerDashboardApi", () => ({
  completeVolunteerSession: vi.fn(),
}));

const session: VolunteerDashboardSession = {
  id: "session-1",
  scheduledTime: new Date("2020-01-02T10:30:00.000Z"),
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(completeVolunteerSession).mockResolvedValue();
});

test("saves the session summary and reports successful completion", async () => {
  const user = userEvent.setup();
  const onSubmit = vi.fn();
  render(
    <VolunteerSessionCompletionModal
      session={session}
      onClose={vi.fn()}
      onSubmit={onSubmit}
    />,
  );

  await user.type(
    screen.getByLabelText("סיכום קצר של המפגש (יוצג למנהל בלבד)"),
    "שוחחנו על תוכנית ההמשך",
  );
  await user.click(screen.getByRole("button", { name: "שמור סיכום וסמן כהושלם" }));

  expect(completeVolunteerSession)
    .toHaveBeenCalledWith(session.id, "שוחחנו על תוכנית ההמשך");
  expect(onSubmit).toHaveBeenCalledOnce();
});

test("keeps the form open and shows an error when saving fails", async () => {
  const user = userEvent.setup();
  const errorLog = vi.spyOn(console, "error").mockImplementation(() => {});
  vi.mocked(completeVolunteerSession).mockRejectedValueOnce(new Error("offline"));
  const onSubmit = vi.fn();
  render(
    <VolunteerSessionCompletionModal
      session={session}
      onClose={vi.fn()}
      onSubmit={onSubmit}
    />,
  );

  await user.click(screen.getByRole("button", { name: "שמור סיכום וסמן כהושלם" }));

  expect(await screen.findByRole("alert"))
    .toHaveTextContent("אירעה שגיאה בעדכון המפגש");
  expect(onSubmit).not.toHaveBeenCalled();
  errorLog.mockRestore();
});
