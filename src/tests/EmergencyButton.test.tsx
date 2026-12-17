import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vitest";
import EmergencyButton from "../components/EmergencyButton/EmergencyButton";

test("opens the emergency panel, switches sections, and closes it", async () => {
  const user = userEvent.setup();
  render(<EmergencyButton activeMatch={null} />);

  await user.click(screen.getByRole("button", { name: "כפתור מצוקה" }));
  expect(screen.getByText("משפטי חיזוק")).toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "אנשי קשר" }));
  expect(screen.getByText("אנשי קשר לשעת חירום")).toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "שחרר את המחשבות" }));
  expect(screen.getByPlaceholderText("כתוב כאן...")).toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "סגור" }));
  expect(screen.queryByPlaceholderText("כתוב כאן...")).not.toBeInTheDocument();
});
