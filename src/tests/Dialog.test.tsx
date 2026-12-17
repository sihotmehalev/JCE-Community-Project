import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi } from "vitest";
import { Dialog } from "../components/EmergencyButton/Dialog";

describe("Dialog", () => {
  test("does not render while closed", () => {
    const { container } = render(
      <Dialog isOpen={false} onClose={vi.fn()}>
        Dialog content
      </Dialog>,
    );

    expect(container.firstChild).toBeNull();
  });

  test("closes from the backdrop or close button, not from its content", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const { container } = render(
      <Dialog isOpen onClose={onClose}>
        Dialog content
      </Dialog>,
    );
    const backdrop = container.querySelector(".bg-black\\/50");

    fireEvent.click(screen.getByText("Dialog content"));
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.click(backdrop!);
    expect(onClose).toHaveBeenCalledOnce();

    await user.click(screen.getByRole("button", { name: "סגור" }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
