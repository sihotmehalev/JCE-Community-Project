import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, test, vi } from "vitest";
import EventSlider from "../components/events/EventSlider";
import { fetchUpcomingEvents } from "../api/eventsApi";
import { CommunityEvent } from "../types/events.types";
import { NO_EVENTS_MESSAGE } from "../utils/eventFormat";

vi.mock("../api/eventsApi", () => ({ fetchUpcomingEvents: vi.fn() }));

const event = (id: string): CommunityEvent => ({
  id,
  name: `אירוע ${id}`,
  status: "scheduled",
});

const slideButtonLabels = () =>
  screen
    .queryAllByRole("button")
    .map((button) => button.getAttribute("aria-label"));

beforeEach(() => {
  vi.clearAllMocks();
});

describe("EventSlider", () => {
  test("shows a spinner, not the empty message, while loading", async () => {
    let resolve!: (events: CommunityEvent[]) => void;
    vi.mocked(fetchUpcomingEvents).mockReturnValue(
      new Promise((res) => (resolve = res)),
    );
    const { container } = render(<EventSlider />);

    expect(container.querySelector(".animate-spin")).toBeInTheDocument();
    expect(screen.queryByText(NO_EVENTS_MESSAGE)).not.toBeInTheDocument();

    await act(async () => resolve([]));
    expect(screen.getByText(NO_EVENTS_MESSAGE)).toBeInTheDocument();
    expect(container.querySelector(".animate-spin")).not.toBeInTheDocument();
  });

  test("shows the empty message when loading fails", async () => {
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    vi.mocked(fetchUpcomingEvents).mockRejectedValue(new Error("offline"));
    render(<EventSlider />);

    expect(await screen.findByText(NO_EVENTS_MESSAGE)).toBeInTheDocument();
    expect(consoleError).toHaveBeenCalled();
    consoleError.mockRestore();
  });

  test("shows a single event without carousel controls", async () => {
    vi.mocked(fetchUpcomingEvents).mockResolvedValue([event("A")]);
    render(<EventSlider />);

    expect(
      await screen.findByRole("heading", { name: "אירועים קרובים" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "אירוע A" }),
    ).toBeInTheDocument();
    expect(slideButtonLabels()).toEqual([]);
  });

  test("moves to a neighbouring slide on click, Enter or Space and hides the rest", async () => {
    vi.mocked(fetchUpcomingEvents).mockResolvedValue([
      event("A"),
      event("B"),
      event("C"),
      event("D"),
    ]);
    const user = userEvent.setup();
    render(<EventSlider />);

    await screen.findByRole("heading", { name: "אירועים קרובים" });
    expect(slideButtonLabels()).toEqual([
      "הצג את האירוע אירוע B",
      "הצג את האירוע אירוע D",
    ]);
    expect(
      screen.queryByRole("heading", { name: "אירוע C" }),
    ).not.toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "הצג את האירוע אירוע B" }),
    );
    expect(slideButtonLabels()).toEqual([
      "הצג את האירוע אירוע A",
      "הצג את האירוע אירוע C",
    ]);
    expect(
      screen.queryByRole("heading", { name: "אירוע D" }),
    ).not.toBeInTheDocument();

    act(() =>
      screen.getByRole("button", { name: "הצג את האירוע אירוע C" }).focus(),
    );
    await user.keyboard("{Enter}");
    expect(slideButtonLabels()).toEqual([
      "הצג את האירוע אירוע B",
      "הצג את האירוע אירוע D",
    ]);

    act(() =>
      screen.getByRole("button", { name: "הצג את האירוע אירוע D" }).focus(),
    );
    await user.keyboard(" ");
    await waitFor(() =>
      expect(slideButtonLabels()).toEqual([
        "הצג את האירוע אירוע A",
        "הצג את האירוע אירוע C",
      ]),
    );
  });
});
