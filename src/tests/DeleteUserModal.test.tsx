import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi } from "vitest";
import DeleteUserModal from "../components/ui/DeleteUserModal";

const userInfo = {
  fullName: "Dana Requester",
  email: "dana@example.com",
  role: "requester",
  status: "פעיל",
};

describe("DeleteUserModal", () => {
  test("does not render while closed", () => {
    const { container } = render(
      <DeleteUserModal
        isOpen={false}
        onClose={vi.fn()}
        user={userInfo}
        onConfirm={vi.fn()}
      />,
    );

    expect(container.firstChild).toBeNull();
  });

  test("shows user details and invokes confirmation", async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    render(
      <DeleteUserModal
        isOpen
        onClose={vi.fn()}
        user={userInfo}
        onConfirm={onConfirm}
      />,
    );

    expect(screen.getByText("Dana Requester")).toBeInTheDocument();
    expect(screen.getByText("dana@example.com")).toBeInTheDocument();
    expect(screen.getByText("פונה", { selector: "p.font-medium" })).toBeInTheDocument();
    expect(screen.getByText(/כולל בקשות, התאמות והיסטוריית פגישות/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "אישור מחיקה" }));
    expect(onConfirm).toHaveBeenCalledOnce();
  });

  test("prevents closing while deleting and stops inner clicks from closing", () => {
    const onClose = vi.fn();
    const { container } = render(
      <DeleteUserModal
        isOpen
        onClose={onClose}
        user={userInfo}
        onConfirm={vi.fn()}
        isDeleting
      />,
    );

    expect(screen.getByRole("button", { name: "מוחק..." })).toBeDisabled();
    expect(screen.getByRole("button", { name: "ביטול" })).toBeDisabled();
    fireEvent.click(screen.getByText("פרטי המשתמש"));
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.click(container.firstChild as HTMLElement);
    expect(onClose).toHaveBeenCalledOnce();
  });
});
