import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, test, vi } from "vitest";
import FormCustomizationTab from "../components/admin/dashboard/FormCustomizationTab";
import { saveAdminFormConfig } from "../api/adminFormConfigApi";
import type { AdminFormConfig } from "../types/admin.types";

vi.mock("../api/adminFormConfigApi", () => ({ saveAdminFormConfig: vi.fn() }));

const REQUESTER_CONFIG: AdminFormConfig = {
  hideNoteField: false,
  customFields: [{
    name: "existingField",
    label: "שדה קיים",
    type: "text",
    required: false,
    shareWithPartner: false,
  }],
};
const VOLUNTEER_CONFIG: AdminFormConfig = { hideNoteField: false, customFields: [] };

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(saveAdminFormConfig).mockResolvedValue();
});

function renderTab() {
  return render(
    <FormCustomizationTab
      requesterFormConfig={REQUESTER_CONFIG}
      volunteerFormConfig={VOLUNTEER_CONFIG}
    />,
  );
}

describe("FormCustomizationTab", () => {
  test("saves the requester note-field setting and reports success", async () => {
    const user = userEvent.setup();
    renderTab();

    await user.click(screen.getByRole("checkbox", { name: 'הסתר את שדה "משהו מהלב..."' }));

    expect(saveAdminFormConfig).toHaveBeenCalledWith("requester", {
      ...REQUESTER_CONFIG,
      hideNoteField: true,
    });
    expect(await screen.findByText("הגדרת שדה 'הערה' עודכנה.")).toBeInTheDocument();
  });

  test("adds a custom field to the selected form configuration", async () => {
    const user = userEvent.setup();
    renderTab();

    await user.click(screen.getByRole("button", { name: "הוסף שדה לפונים" }));
    await user.type(screen.getByRole("textbox", { name: "תווית השדה (מה שהמשתמש רואה)" }), "שאלה נוספת");
    fireEvent.change(screen.getByRole("textbox", { name: "מזהה השדה (באנגלית, ללא רווחים, לדוגמה: `my_custom_field`)" }), {
      target: { value: "extraQuestion" },
    });
    await user.click(screen.getByRole("button", { name: "שמור שדה" }));

    expect(saveAdminFormConfig).toHaveBeenCalledWith("requester", expect.objectContaining({
      customFields: [
        ...REQUESTER_CONFIG.customFields,
        expect.objectContaining({
          name: "extraQuestion",
          label: "שאלה נוספת",
          type: "text",
          required: false,
          shareWithPartner: false,
        }),
      ],
    }));
    expect(await screen.findByText("שדה מותאם אישית נשמר בהצלחה.")).toBeInTheDocument();
  });

  test("rejects a duplicate custom field identifier", async () => {
    const user = userEvent.setup();
    renderTab();

    await user.click(screen.getByRole("button", { name: "הוסף שדה לפונים" }));
    await user.type(screen.getByRole("textbox", { name: "תווית השדה (מה שהמשתמש רואה)" }), "שאלה נוספת");
    fireEvent.change(screen.getByRole("textbox", { name: "מזהה השדה (באנגלית, ללא רווחים, לדוגמה: `my_custom_field`)" }), {
      target: { value: "existingField" },
    });
    await user.click(screen.getByRole("button", { name: "שמור שדה" }));

    expect(saveAdminFormConfig).not.toHaveBeenCalled();
    expect(await screen.findByText("שדה עם המזהה 'existingField' כבר קיים.")).toBeInTheDocument();
  });
});
