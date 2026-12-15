import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";
import EventCard from "../components/events/EventCard";
import { DEFAULT_EVENT_IMAGE } from "../utils/eventFormat";

describe("EventCard", () => {
  test("shows the event details with a Hebrew date and status", () => {
    render(
      <EventCard
        event={{
          id: "e1",
          name: "ערב שירה",
          description: "שרים יחד",
          location: "ירושלים",
          mail: "events@example.com",
          phone: "0501111111",
          status: "cancelled",
          scheduled_time: new Date(2099, 0, 10, 18, 0),
        }}
      />,
    );

    expect(screen.getByRole("heading", { name: "ערב שירה" })).toBeInTheDocument();
    expect(screen.getByText("שרים יחד")).toBeInTheDocument();
    expect(screen.getByText("10 בינואר 2099 בשעה 18:00")).toBeInTheDocument();
    expect(screen.getByText("ירושלים")).toBeInTheDocument();
    expect(screen.getByText("events@example.com")).toBeInTheDocument();
    expect(screen.getByText("0501111111")).toBeInTheDocument();
    expect(screen.getByText("מבוטל")).toBeInTheDocument();
  });

  test("switches a broken image to the default once, without looping", () => {
    const { container } = render(<EventCard event={{ id: "e1", image: "https://example.com/broken.jpg" }} />);
    const image = container.querySelector("img")!;

    fireEvent.error(image);
    expect(new URL(image.src).pathname).toBe(DEFAULT_EVENT_IMAGE);

    const setSrc = vi.spyOn(image, "src", "set");
    fireEvent.error(image);
    expect(setSrc).not.toHaveBeenCalled();
  });
});
