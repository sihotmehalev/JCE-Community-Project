import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi } from "vitest";
import CustomAlert from "../components/ui/CustomAlert";

describe("CustomAlert", () => {
  test("does not render without a message", () => {
    const { container } = render(<CustomAlert onClose={vi.fn()} />);

    expect(container.firstChild).toBeNull();
  });

  test("renders the default info alert and closes when acknowledged", async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    const { container } = render(
      <CustomAlert message="מידע לבדיקה" onClose={onClose} />,
    );

    expect(screen.getByText("מידע לבדיקה")).toBeInTheDocument();
    expect(container.firstChild).toHaveClass("items-center");
    expect(container.querySelector("span")).toHaveClass("text-orange-600");

    await user.click(screen.getByRole("button", { name: "הבנתי" }));

    expect(onClose).toHaveBeenCalledOnce();
  });

  test.each([
    ["success", "text-green-600", "top", "items-start"],
    ["error", "text-red-600", "bottom", "items-end"],
    ["warning", "text-orange-600", "center", "items-center"],
  ] as const)(
    "renders the %s style at the requested vertical position",
    (type, colorClass, position, positionClass) => {
      const { container } = render(
        <CustomAlert
          message="הודעה לבדיקה"
          onClose={vi.fn()}
          type={type}
          position={position}
        />,
      );

      expect(container.firstChild).toHaveClass(positionClass);
      expect(container.querySelector("span")).toHaveClass(colorClass);
    },
  );
});
