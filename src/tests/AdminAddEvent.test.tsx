import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, test, vi } from "vitest";
import AdminAddEvent from "../components/admin/event-management/AdminAddEvent";
import { createAdminEvent } from "../api/adminEventApi";

vi.mock("../api/adminEventApi", () => ({ createAdminEvent: vi.fn() }));

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(createAdminEvent).mockResolvedValue();
});

describe("AdminAddEvent", () => {
  test("shows required-field errors without creating an event", async () => {
    const user = userEvent.setup();
    render(<AdminAddEvent />);

    await user.click(screen.getByRole("button", { name: "צור אירוע" }));

    expect(createAdminEvent).not.toHaveBeenCalled();
    expect(await screen.findByText("יש למלא את כל השדות הנדרשים בצורה תקינה")).toBeInTheDocument();
    expect(screen.getByText("שם האירוע הוא שדה חובה")).toBeInTheDocument();
    expect(screen.getByText("זמן האירוע הוא שדה חובה")).toBeInTheDocument();
  });

  test("rejects an otherwise valid event scheduled in the past", async () => {
    const user = userEvent.setup();
    render(<AdminAddEvent />);

    await user.type(screen.getByLabelText(/שם האירוע/), "אירוע קהילתי");
    await user.type(screen.getByLabelText("מיקום *"), "ירושלים");
    await user.type(screen.getByLabelText("פרטי התקשרות *"), "0501234567");
    await user.type(screen.getByLabelText('דוא"ל *'), "events@example.com");
    fireEvent.change(screen.getByLabelText("תאריך ושעה *"), {
      target: { value: "2000-01-01T10:00" },
    });
    await user.type(screen.getByLabelText("תיאור *"), "תיאור אירוע קהילתי");
    await user.click(screen.getByRole("button", { name: "צור אירוע" }));

    expect(createAdminEvent).not.toHaveBeenCalled();
    expect(await screen.findByText("יש לבחור זמן עתידי לאירוע")).toBeInTheDocument();
  });

  test("creates a valid future event, resets the form, and notifies the caller", async () => {
    const user = userEvent.setup();
    const onEventAdded = vi.fn();
    render(<AdminAddEvent onEventAdded={onEventAdded} />);

    await user.type(screen.getByLabelText(/שם האירוע/), "אירוע קהילתי");
    await user.type(screen.getByLabelText("מיקום *"), "ירושלים");
    await user.type(screen.getByLabelText("פרטי התקשרות *"), "0501234567");
    await user.type(screen.getByLabelText('דוא"ל *'), "events@example.com");
    fireEvent.change(screen.getByLabelText("תאריך ושעה *"), {
      target: { value: "2099-12-30T12:00" },
    });
    await user.type(screen.getByLabelText("תיאור *"), "תיאור אירוע קהילתי");
    await user.type(screen.getByLabelText("קישור לתמונה (תמונה אחת בלבד)"), "https://example.com/event.jpg");
    await user.click(screen.getByRole("button", { name: "צור אירוע" }));

    expect(createAdminEvent).toHaveBeenCalledWith({
      name: "אירוע קהילתי",
      description: "תיאור אירוע קהילתי",
      location: "ירושלים",
      Contact_info: "0501234567",
      mail: "events@example.com",
      scheduled_time: "2099-12-30T12:00",
      image: "https://example.com/event.jpg",
    });
    expect(await screen.findByText("אירוע נוצר בהצלחה!")).toBeInTheDocument();
    expect(onEventAdded).toHaveBeenCalledOnce();
    expect(screen.getByLabelText(/שם האירוע/)).toHaveValue("");
  });
});
