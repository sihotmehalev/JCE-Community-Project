import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation } from "react-router";
import { expect, test, vi } from "vitest";
import Navbar from "../components/layout/Navbar";

vi.mock("../config/firebaseConfig", () => ({
  auth: { currentUser: null },
  db: {},
}));
vi.mock("firebase/auth", () => ({
  onAuthStateChanged: vi.fn(() => vi.fn()),
  signOut: vi.fn(),
}));
vi.mock("firebase/firestore", () => ({
  collection: vi.fn(),
  doc: vi.fn(),
  getDoc: vi.fn(),
  getDocs: vi.fn(),
  onSnapshot: vi.fn(),
  orderBy: vi.fn(),
  query: vi.fn(),
  where: vi.fn(),
  writeBatch: vi.fn(),
}));

function CurrentPath() {
  const { pathname } = useLocation();
  return <p data-testid="current-path">{pathname}</p>;
}

function renderNavbar() {
  render(
    <MemoryRouter initialEntries={["/"]}>
      <Navbar />
      <CurrentPath />
      <main>Page content</main>
    </MemoryRouter>,
  );
}

test("opens registration links and closes the dropdown after navigation", async () => {
  const user = userEvent.setup();
  renderNavbar();

  await user.click(screen.getByRole("button", { name: "הרשמה" }));

  const requesterLink = screen.getByRole("link", { name: "הרשמה כפונה" });
  expect(requesterLink).toHaveAttribute("href", "/register-requester");
  expect(
    screen.getByRole("link", { name: "הרשמה כמתנדב" }),
  ).toHaveAttribute("href", "/register-volunteer");

  await user.click(requesterLink);

  expect(screen.getByTestId("current-path")).toHaveTextContent(
    "/register-requester",
  );
  expect(
    screen.queryByRole("link", { name: "הרשמה כמתנדב" }),
  ).not.toBeInTheDocument();
});

test("closes open menus after clicking outside the navigation", async () => {
  const user = userEvent.setup();
  renderNavbar();

  await user.click(screen.getByRole("button", { name: "הרשמה" }));
  expect(
    screen.getByRole("link", { name: "הרשמה כפונה" }),
  ).toBeInTheDocument();

  fireEvent.mouseDown(screen.getByText("Page content"));

  expect(
    screen.queryByRole("link", { name: "הרשמה כפונה" }),
  ).not.toBeInTheDocument();
});
