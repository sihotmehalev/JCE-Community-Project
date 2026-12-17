import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import RegisterLayout from "../components/layout/RegisterLayout";

test("renders its children and submits the form", () => {
  const onSubmit = vi.fn();
  const { container } = render(
    <RegisterLayout title="הרשמה כפונה" onSubmit={onSubmit} loading={false}>
      <label htmlFor="email">אימייל</label>
      <input id="email" />
    </RegisterLayout>,
  );

  expect(
    screen.getByRole("heading", { name: "הרשמה כפונה" }),
  ).toBeInTheDocument();
  expect(screen.getByLabelText("אימייל")).toBeInTheDocument();

  fireEvent.submit(container.querySelector("form")!);

  expect(onSubmit).toHaveBeenCalledOnce();
});

test("shows the loading label and disables submission while loading", () => {
  render(
    <RegisterLayout title="הרשמה כפונה" onSubmit={vi.fn()} loading>
      <p>Registration fields</p>
    </RegisterLayout>,
  );

  expect(screen.getByRole("button", { name: "נרשם..." })).toBeDisabled();
});
