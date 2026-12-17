import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { expect, test, vi } from "vitest";
import Layout from "../components/layout/Layout";

vi.mock("../components/layout/Navbar", () => ({
  default: () => <nav data-testid="navbar" />,
}));
vi.mock("../components/events/EventSlider", () => ({
  default: () => <div data-testid="event-slider" />,
}));
vi.mock("../components/ui/FlyingHearts", () => ({
  default: () => <div data-testid="flying-hearts" />,
}));

function renderLayout(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route
          path="*"
          element={
            <Layout>
              <p>Page content</p>
            </Layout>
          }
        />
      </Routes>
    </MemoryRouter>,
  );
}

test.each(["/requester-dashboard", "/volunteer-dashboard"])(
  "renders the event slider on %s",
  (path) => {
    renderLayout(path);

    expect(screen.getByTestId("event-slider")).toBeInTheDocument();
    expect(screen.getByText("Page content")).toBeInTheDocument();
  },
);

test("does not render the event slider on other pages", () => {
  renderLayout("/events");

  expect(screen.queryByTestId("event-slider")).not.toBeInTheDocument();
  expect(screen.getByTestId("navbar")).toBeInTheDocument();
  expect(screen.getByTestId("flying-hearts")).toBeInTheDocument();
  expect(screen.getByRole("contentinfo")).toBeInTheDocument();
});
