import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi } from "vitest";
import AdminEventEditModal from "../components/admin/event-management/AdminEventEditModal";
import type {
  AdminEventEditField,
  AdminEventEditForm,
} from "../types/adminEvent.types";

const FORM: AdminEventEditForm = {
  name: "ערב שירה בציבור",
  scheduled_time: new Date("2099-01-10T16:00:00Z"),
  location: "ירושלים",
  description: "ערב קהילתי של שירה משותפת",
  image: "https://example.com/event.jpg",
  Contact_info: "0501111111",
  mail: "events@example.com",
  status: "cancelled",
};

function renderModal(errors = {}) {
  const props = {
    form: FORM,
    errors,
    onChange: vi.fn(),
    onClose: vi.fn(),
    onSave: vi.fn(),
  };
  render(<AdminEventEditModal {...props} />);
  return props;
}

describe("AdminEventEditModal", () => {
  test("prefills the controls from the event being edited", () => {
    renderModal();

    expect(screen.getByLabelText("שם האירוע *")).toHaveValue(FORM.name);
    expect(screen.getByLabelText("מיקום האירוע *")).toHaveValue(FORM.location);
    expect(screen.getByLabelText("תיאור *")).toHaveValue(FORM.description);
    expect(screen.getByLabelText("קישור לתמונה (תמונה אחת בלבד)")).toHaveValue(FORM.image);
    expect(screen.getByLabelText("טלפון *")).toHaveValue(FORM.Contact_info);
    expect(screen.getByLabelText("מייל *")).toHaveValue(FORM.mail);
    expect(screen.getByLabelText("סטטוס")).toHaveValue("cancelled");
  });

  test.each<{ label: string; field: AdminEventEditField; value: string }>([
    { label: "שם האירוע *", field: "name", value: "אירוע חדש" },
    { label: "זמן האירוע *", field: "scheduled_time", value: "2099-12-30T12:00" },
    { label: "מיקום האירוע *", field: "location", value: "חיפה" },
    { label: "תיאור *", field: "description", value: "תיאור חדש" },
    { label: "קישור לתמונה (תמונה אחת בלבד)", field: "image", value: "https://example.com/new.jpg" },
    { label: "טלפון *", field: "Contact_info", value: "0502222222" },
    { label: "מייל *", field: "mail", value: "new@example.com" },
    { label: "סטטוס", field: "status", value: "Passed" },
  ])("reports edits to $label as the $field field", ({ label, field, value }) => {
    const { onChange } = renderModal();

    fireEvent.change(screen.getByLabelText(label), { target: { value } });

    expect(onChange).toHaveBeenCalledExactlyOnceWith(field, value);
  });

  test("shows each validation error under its own field", () => {
    renderModal({
      name: "שם האירוע הוא שדה חובה",
      mail: "כתובת מייל לא תקינה",
    });

    const fieldContainer = (label: string) =>
      within(screen.getByLabelText(label).parentElement as HTMLElement);
    expect(fieldContainer("שם האירוע *").getByText("שם האירוע הוא שדה חובה")).toBeInTheDocument();
    expect(fieldContainer("מייל *").getByText("כתובת מייל לא תקינה")).toBeInTheDocument();
    expect(fieldContainer("טלפון *").queryByText(/./, { selector: "p" })).not.toBeInTheDocument();
  });

  test("closes from the close button, cancel button and backdrop, and saves only from save", async () => {
    const user = userEvent.setup();
    const { onClose, onSave } = renderModal();
    const dialog = screen.getByRole("dialog", { name: "ערוך אירוע" });

    await user.click(dialog);
    expect(onClose).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "סגור" }));
    await user.click(screen.getByRole("button", { name: "ביטול" }));
    await user.click(dialog.parentElement as HTMLElement);
    expect(onClose).toHaveBeenCalledTimes(3);
    expect(onSave).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "שמור שינויים" }));
    expect(onSave).toHaveBeenCalledOnce();
  });
});
