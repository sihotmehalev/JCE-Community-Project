import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { User } from "firebase/auth";
import { MemoryRouter, useLocation } from "react-router";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { CommunityEvent } from "../types/events.types";
import { AuthContext } from "../context/auth/AuthContext";
import type { AuthContextValue } from "../types/authState.types";
import EventsPage from "../pages/EventsPage";
import { setEventInterest, subscribeToEvents } from "../api/eventsApi";
import EventInterest from "../components/events/page/EventInterest";
import { HIGHLIGHT_DURATION_MS } from "../hooks/useEventHighlight";


vi.mock("../api/eventsApi", () => ({ subscribeToEvents: vi.fn(), setEventInterest: vi.fn() }));
vi.mock("../components/events/page/EventInterest", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../components/events/page/EventInterest")>();
  return { default: vi.fn(actual.default) };
});

const SOON: CommunityEvent = {
  id: "soon",
  name: "סדנת הקשבה",
  status: "scheduled",
  scheduled_time: new Date(2099, 0, 1),
  interestedUsers: [],
};
const LATER: CommunityEvent = {
  id: "later",
  name: "ערב שירה",
  status: "scheduled",
  scheduled_time: new Date(2099, 1, 1),
  interestedUsers: ["a", "b"],
};
const CANCELLED: CommunityEvent = {
  id: "cancelled",
  name: "הרצאה שבוטלה",
  status: "cancelled",
  scheduled_time: new Date(2099, 2, 1),
  interestedUsers: ["a"],
};
const PAST: CommunityEvent = {
  id: "past",
  name: "מפגש שהסתיים",
  status: "Passed",
  scheduled_time: new Date(2020, 0, 1),
  interestedUsers: ["a"],
};
const EVENTS = [LATER, PAST, CANCELLED, SOON];

const SAVE_ERROR = "שגיאה בעדכון ההתעניינות. נסה/י שוב.";
const MISSING = "האירוע המבוקש אינו זמין יותר.";

let pushEvents!: (events: CommunityEvent[]) => void;
let failFeed!: (error: unknown) => void;
const scrollIntoView = vi.fn();

function LocationSearch() {
  const { search } = useLocation();
  return <output data-testid="search">{search}</output>;
}

function renderPage({ userId = null, path = "/events" }: { userId?: string | null; path?: string } = {}) {
  const auth: AuthContextValue = {
    status: "ready",
    user: userId ? ({ uid: userId } as User) : null,
    role: userId ? "requester" : null,
    refreshRole: vi.fn(),
  };
  const view = render(
    <AuthContext value={auth}>
      <MemoryRouter initialEntries={[path]}>
        <EventsPage />
        <LocationSearch />
      </MemoryRouter>
    </AuthContext>,
  );
  return { ...view, user: userEvent.setup() };
}

function itemOf(name: string | undefined): HTMLElement {
  const item = screen.getByRole("article", { name }).closest("li");
  if (!item) throw new Error(`No list item for ${name}`);
  return item;
}

const titlesIn = (sectionName: string) =>
  within(screen.getByRole("region", { name: sectionName }))
    .getAllByRole("article")
    .map((card) => within(card).getByRole("heading").textContent);

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(subscribeToEvents).mockImplementation((onChange, onError) => {
    pushEvents = onChange;
    failFeed = onError as (error: unknown) => void;
    return vi.fn();
  });
  vi.mocked(setEventInterest).mockResolvedValue();
  vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: false })));
  Element.prototype.scrollIntoView = scrollIntoView;
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("EventsPage", () => {
  test("shows a spinner, then upcoming events soonest first and past events apart", () => {
    const { container } = renderPage();
    expect(container.querySelector(".animate-spin")).toBeInTheDocument();

    act(() => pushEvents(EVENTS));

    expect(container.querySelector(".animate-spin")).not.toBeInTheDocument();
    expect(titlesIn("אירועים קרובים")).toEqual([SOON.name, LATER.name, CANCELLED.name]);
    expect(titlesIn("אירועי עבר")).toEqual([PAST.name]);
    expect(itemOf(LATER.name)).toHaveTextContent("2 מתעניינים");
    expect(itemOf(PAST.name)).toHaveTextContent("1 מתעניין");
  });

  test("shows the empty messages when there are no events", () => {
    renderPage();
    act(() => pushEvents([]));

    expect(screen.getByText("אין אירועים קרובים. בדקו שוב מאוחר יותר!")).toBeInTheDocument();
    expect(screen.getByText("אין אירועי עבר להצגה.")).toBeInTheDocument();
  });

  test("guests get a disabled button with a sign-in link; past and cancelled events only show the count", () => {
    renderPage();
    act(() => pushEvents(EVENTS));

    const button = within(itemOf(SOON.name)).getByRole("button", { name: "מעוניין להגיע" });
    expect(button).toBeDisabled();
    expect(button).toHaveAccessibleDescription("התחברו כדי לסמן התעניינות");
    expect(
      within(itemOf(SOON.name)).getByRole("link", { name: "התחברו כדי לסמן התעניינות" }),
    ).toHaveAttribute("href", "/login");

    for (const name of [CANCELLED.name, PAST.name]) {
      expect(within(itemOf(name)).queryByRole("button")).not.toBeInTheDocument();
      expect(within(itemOf(name)).queryByRole("link")).not.toBeInTheDocument();
    }
  });

  test("a signed-in user marks and removes interest", async () => {
    let finishSave!: () => void;
    vi.mocked(setEventInterest).mockReturnValueOnce(new Promise((resolve) => (finishSave = resolve)));
    const { user } = renderPage({ userId: "u1" });
    act(() => pushEvents(EVENTS));
    const item = itemOf(SOON.name);
    expect(within(item).queryByRole("link")).not.toBeInTheDocument();

    await user.click(within(item).getByRole("button", { name: "מעוניין להגיע" }));
    expect(setEventInterest).toHaveBeenCalledWith("soon", "u1", true);
    expect(within(item).getByRole("button", { name: "מעדכן..." })).toBeDisabled();

    await act(async () => finishSave());
    act(() => pushEvents([LATER, PAST, CANCELLED, { ...SOON, interestedUsers: ["u1"] }]));
    expect(item).toHaveTextContent("1 מתעניין");

    await user.click(within(item).getByRole("button", { name: "הסר התעניינות" }));
    expect(setEventInterest).toHaveBeenLastCalledWith("soon", "u1", false);
  });

  test("an update re-renders only the event that changed", () => {
    renderPage({ userId: "u1" });
    act(() => pushEvents(EVENTS));
    vi.mocked(EventInterest).mockClear();

    act(() => pushEvents([LATER, PAST, CANCELLED, { ...SOON, interestedUsers: ["x"] }]));

    expect(vi.mocked(EventInterest).mock.calls.map(([props]) => props.eventId)).toEqual(["soon"]);
  });

  test("shows an alert when saving fails and lets the user try again", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(setEventInterest).mockRejectedValueOnce(new Error("offline"));
    const { user } = renderPage({ userId: "u1" });
    act(() => pushEvents(EVENTS));

    await user.click(within(itemOf(SOON.name)).getByRole("button", { name: "מעוניין להגיע" }));
    expect(await screen.findByText(SAVE_ERROR)).toBeInTheDocument();
    expect(consoleError).toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "הבנתי" }));
    expect(screen.queryByText(SAVE_ERROR)).not.toBeInTheDocument();
    expect(within(itemOf(SOON.name)).getByRole("button", { name: "מעוניין להגיע" })).toBeEnabled();
    consoleError.mockRestore();
  });

  test("scrolls to and highlights the linked event, then removes the link", () => {
    vi.useFakeTimers();
    vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: true })));
    renderPage({ path: "/events?eventId=past" });
    act(() => pushEvents(EVENTS));

    const item = itemOf(PAST.name);
    expect(item).toHaveAttribute("aria-current", "true");
    expect(itemOf(SOON.name)).not.toHaveAttribute("aria-current");
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    expect(scrollIntoView.mock.contexts[0]).toBe(item);
    // Reduced motion jumps instead of animating the scroll.
    expect(scrollIntoView).toHaveBeenCalledWith({ behavior: "auto", block: "center" });

    act(() => vi.advanceTimersByTime(HIGHLIGHT_DURATION_MS));

    expect(item).not.toHaveAttribute("aria-current");
    expect(screen.getByTestId("search")).toBeEmptyDOMElement();
  });

  test("tells the user when the linked event no longer exists", async () => {
    const { user } = renderPage({ path: "/events?eventId=gone" });
    expect(screen.queryByText(MISSING)).not.toBeInTheDocument();

    act(() => pushEvents(EVENTS));
    expect(screen.getByText(MISSING)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "הבנתי" }));
    expect(screen.queryByText(MISSING)).not.toBeInTheDocument();
    expect(screen.getByTestId("search")).toBeEmptyDOMElement();
  });

  test("shows an error when the events cannot be loaded", () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    const { container } = renderPage();

    act(() => failFeed(new Error("permission-denied")));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "שגיאה בטעינת האירועים. אנא נסה/י שוב מאוחר יותר.",
    );
    expect(container.querySelector(".animate-spin")).not.toBeInTheDocument();
    consoleError.mockRestore();
  });
});
