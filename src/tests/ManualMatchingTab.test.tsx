import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, test, vi } from "vitest";
import AdminCustomDetails from "../components/admin/dashboard/AdminCustomDetails";
import ManualMatchingTab from "../components/admin/dashboard/ManualMatchingTab";
import { createManualMatch } from "../api/adminMatchingApi";
import { matchesAgeRange } from "../utils/matchesAgeRange";
import type { AdminFormConfig, AdminPerson } from "../types/admin.types";

vi.mock("../api/adminMatchingApi", () => ({ createManualMatch: vi.fn() }));
vi.mock("../components/modals/AISuggestionModal", () => ({
  default: ({ isOpen, onSelectVolunteer }: { isOpen: boolean; onSelectVolunteer: (id: string) => void }) =>
    isOpen ? <button onClick={() => onSelectVolunteer("v1")}>AI volunteer choice</button> : null,
}));
vi.mock("../components/admin/dashboard/AdminCustomDetails", { spy: true });

const REQUESTER: AdminPerson = {
  id: "r1", role: "requester", fullName: "Dana", email: "dana@example.com",
  age: 60, gender: "נקבה", profession: "", maritalStatus: "נשוי/אה",
  personal: true, approved: "", activeMatchIds: [], derivedDisplayStatus: "פעיל",
  behalfName: "Noa", customConsent: false,
};
const VOLUNTEER: AdminPerson = {
  ...REQUESTER, id: "v1", role: "volunteer", fullName: "Roni", email: "roni@example.com",
  personal: false, approved: "true", profession: "מורה",
};
const CONFIG: AdminFormConfig = {
  hideNoteField: false,
  customFields: [{ name: "customConsent", label: "הסכמה נוספת", type: "checkbox", required: false, shareWithPartner: false }],
};

function renderMatching() {
  render(<ManualMatchingTab
    requesters={[REQUESTER, { ...REQUESTER, id: "matched", fullName: "Matched", activeMatchId: "m1" }]}
    volunteers={[
      VOLUNTEER,
      { ...VOLUNTEER, id: "young", fullName: "Young", age: 30, maritalStatus: "רווק/ה" },
      { ...VOLUNTEER, id: "pending", fullName: "Pending", approved: "pending" },
      { ...VOLUNTEER, id: "personal", fullName: "Personal", personal: true },
    ]}
    requesterFormConfig={CONFIG}
    volunteerFormConfig={CONFIG}
  />);
  return userEvent.setup();
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(createManualMatch).mockResolvedValue();
});

describe("manual matching", () => {
  test("shows eligible people and preserves on-behalf-of and false custom values", async () => {
    const user = renderMatching();
    expect(screen.queryByRole("button", { name: "Matched" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Pending" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Personal" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Roni" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Dana (עבור: Noa)" }));
    expect(screen.getByRole("region", { name: "פרטי פונה" })).toHaveTextContent("הסכמה נוספת: לא");
    expect(screen.getByRole("button", { name: "Roni" })).toBeEnabled();
  });

  test("typing and filtering stay inside the picker without re-rendering detail panels", async () => {
    const user = renderMatching();
    await user.click(screen.getByRole("button", { name: "Dana (עבור: Noa)" }));
    await user.click(screen.getByRole("button", { name: "Roni" }));
    expect(AdminCustomDetails).toHaveBeenCalledTimes(2);
    vi.mocked(AdminCustomDetails).mockClear();
    const volunteers = within(screen.getByRole("region", { name: "מתנדבים" }));
    await user.selectOptions(volunteers.getByRole("combobox", { name: "כל הגילאים" }), "51+");
    expect(volunteers.queryByRole("button", { name: "Young" })).not.toBeInTheDocument();
    expect(volunteers.getByRole("button", { name: "Roni" })).toBeInTheDocument();
    await user.selectOptions(volunteers.getByRole("combobox", { name: "כל הגילאים" }), "all");
    await user.selectOptions(volunteers.getByRole("combobox", { name: "כל מצב משפחתי" }), "רווק/ה");
    expect(volunteers.queryByRole("button", { name: "Roni" })).not.toBeInTheDocument();
    await user.type(screen.getByRole("textbox", { name: "חיפוש פונה..." }), "dana@example.com");
    expect(screen.getByRole("button", { name: "Dana (עבור: Noa)" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "פרטי פונה" })).toHaveTextContent("Dana");
    expect(screen.getByRole("region", { name: "פרטי מתנדב" })).toHaveTextContent("Roni");
    expect(AdminCustomDetails).not.toHaveBeenCalled();
  });

  test("keeps selections on a failed save and blocks duplicate submissions during retry", async () => {
    const errorLog = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(createManualMatch).mockRejectedValueOnce(new Error("permission-denied"));
    const user = renderMatching();
    await user.click(screen.getByRole("button", { name: "Dana (עבור: Noa)" }));
    await user.click(screen.getByRole("button", { name: "Roni" }));
    await user.click(screen.getByRole("button", { name: "צור התאמה" }));
    expect(await screen.findByText("שגיאה ביצירת התאמה")).toBeInTheDocument();
    expect(errorLog).toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "הבנתי" }));
    expect(screen.getByRole("button", { name: "Roni" })).toHaveAttribute("aria-pressed", "true");

    let finish!: () => void;
    vi.mocked(createManualMatch).mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
    await user.click(screen.getByRole("button", { name: "צור התאמה" }));
    await user.click(screen.getByRole("button", { name: "יוצר התאמה..." }));
    expect(createManualMatch).toHaveBeenCalledTimes(2);
    expect(screen.getByRole("button", { name: "Roni" })).toBeDisabled();
    await act(async () => finish());
    expect(await screen.findByText("התאמה נוצרה בהצלחה!")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "צור התאמה" })).toBeDisabled();
    errorLog.mockRestore();
  });

  test("AI only selects a volunteer; creating the match still needs confirmation", async () => {
    const user = renderMatching();
    await user.click(screen.getByRole("button", { name: "Dana (עבור: Noa)" }));
    await user.click(screen.getByRole("button", { name: "הצעות AI" }));
    await user.click(screen.getByRole("button", { name: "AI volunteer choice" }));
    expect(screen.getByRole("button", { name: "Roni" })).toHaveAttribute("aria-pressed", "true");
    expect(createManualMatch).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "צור התאמה" }));
    expect(createManualMatch).toHaveBeenCalledWith(REQUESTER, VOLUNTEER);
  });
});

test("age ranges respect boundaries, 51+ and missing ages", () => {
  expect(matchesAgeRange(18, "0-18")).toBe(true);
  expect(matchesAgeRange(19, "0-18")).toBe(false);
  expect(matchesAgeRange("50", "51+")).toBe(false);
  expect(matchesAgeRange("51", "51+")).toBe(true);
  expect(matchesAgeRange(80, "51+")).toBe(true);
  expect(matchesAgeRange(undefined, "51+")).toBe(false);
  expect(matchesAgeRange("", "0-18")).toBe(false);
});
