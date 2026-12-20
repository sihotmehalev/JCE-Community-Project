import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation } from "react-router";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import HomePage from "../pages/HomePage";
import EventSlider from "../components/events/EventSlider";


vi.mock("../components/events/EventSlider", () => ({ default: vi.fn(() => null) }));

// jsdom has no IntersectionObserver, which motion's whileInView needs.
class IntersectionObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}

function LocationState() {
  const { state } = useLocation();
  return <output data-testid="location-state">{JSON.stringify(state)}</output>;
}

function renderHome(state: unknown = null) {
  const user = userEvent.setup();
  render(
    <MemoryRouter initialEntries={[{ pathname: "/", state }]}>
      <HomePage />
      <LocationState />
    </MemoryRouter>,
  );
  return { user };
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("IntersectionObserver", IntersectionObserverStub);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("HomePage", () => {
  test("renders every section and shows no alert", () => {
    renderHome();

    expect(screen.getByRole("heading", { level: 1, name: "שיחות מהלב" })).toBeInTheDocument();
    for (const name of [
      "מתנדבים אמיתיים",
      "חינמי וזמין תמיד",
      "איך זה עובד? פשוט וקל",
      'קצת עלינו ב"שיחות מהלב"',
      "הצטרפו לקהילה שלנו",
    ]) {
      expect(screen.getByRole("heading", { name })).toBeInTheDocument();
    }
    expect(screen.queryAllByText(/\bAI\b|בינה מלאכותית/)).toHaveLength(0);
    expect(EventSlider).toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: "הבנתי" })).not.toBeInTheDocument();
  });

  test("links to registration, login and the about page", () => {
    renderHome();

    const hrefOf = (name: string) => screen.getByRole("link", { name }).getAttribute("href");
    expect(hrefOf("אני צריך עזרה")).toBe("/register-requester");
    expect(hrefOf("אני רוצה להתנדב")).toBe("/register-volunteer");
    expect(hrefOf("התחברות")).toBe("/login");
    expect(hrefOf("למדו עוד על הפרויקט והקהילה שלנו")).toBe("/about");
  });

  test("shows the navigation alert and clears it on dismiss without re-rendering the page", async () => {
    const { user } = renderHome({ message: "נרשמת בהצלחה!", type: "success" });

    expect(screen.getByText("נרשמת בהצלחה!")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "הבנתי" }));

    expect(screen.queryByText("נרשמת בהצלחה!")).not.toBeInTheDocument();
    // The state is removed from the history entry, so a refresh or Back does not bring it back.
    expect(screen.getByTestId("location-state")).toHaveTextContent("null");
    expect(EventSlider).toHaveBeenCalledTimes(1);
  });
});
