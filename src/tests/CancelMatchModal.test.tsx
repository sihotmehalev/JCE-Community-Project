import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi } from "vitest";
import CancelMatchModal from "../components/ui/CancelMatchModal";

describe("CancelMatchModal", () => {
  test("does not render while closed", () => {
    const { container } = render(
      <CancelMatchModal
        isOpen={false}
        onClose={vi.fn()}
        match={undefined}
        onConfirm={vi.fn()}
      />,
    );

    expect(container.firstChild).toBeNull();
  });

  test("shows match details, formats its date, and confirms cancellation", async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    render(
      <CancelMatchModal
        isOpen
        onClose={vi.fn()}
        match={{
          requesterInfo: { fullName: "Dana Requester" },
          volunteerInfo: { fullName: "Avi Volunteer" },
          startDate: { toDate: () => new Date("2026-01-01T10:00:00.000Z") },
        }}
        onConfirm={onConfirm}
      />,
    );

    expect(screen.getByText("Dana Requester")).toBeInTheDocument();
    expect(screen.getByText("Avi Volunteer")).toBeInTheDocument();
    expect(screen.getByText(/2026/)).toBeInTheDocument();
    expect(screen.getByText("פעיל")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "אישור ביטול התאמה" }));
    expect(onConfirm).toHaveBeenCalledOnce();
  });

  test("reports invalid dates and prevents confirming while cancellation is in progress", () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    const onConfirm = vi.fn();
    const { container } = render(
      <CancelMatchModal
        isOpen
        onClose={vi.fn()}
        match={{ startDate: { toDate: () => { throw new Error("invalid"); } } }}
        onConfirm={onConfirm}
        isConfirming
      />,
    );

    expect(screen.getByText("תאריך לא תקין")).toBeInTheDocument();
    expect(consoleError).toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "מבטל התאמה..." })).toBeDisabled();
    fireEvent.click(container.firstChild as HTMLElement);
    expect(onConfirm).not.toHaveBeenCalled();
    consoleError.mockRestore();
  });
});
