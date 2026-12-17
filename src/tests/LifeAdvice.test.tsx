import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, test, vi } from "vitest";
import LifeAdvice from "../components/dashboards/LifeAdvice";
import { getAILifeAdvice } from "../utils/aiService";

vi.mock("../utils/aiService", () => ({
  getAILifeAdvice: vi.fn(),
}));

const USER_DATA: Record<string, unknown> = {
  id: "requester-id",
  fullName: "Private Name",
  email: "private@example.com",
  age: 42,
  gender: "נקבה",
  reason: "תמיכה",
};

const FORM_CONFIG = { customFields: [] };

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getAILifeAdvice).mockResolvedValue("עצה לבדיקה");
  Object.defineProperty(HTMLElement.prototype, "scrollTo", {
    configurable: true,
    value: vi.fn(),
  });
});

describe("LifeAdvice", () => {
  test("sends a tailored first question and includes follow-ups in the conversation", async () => {
    const user = userEvent.setup();
    render(<LifeAdvice userData={USER_DATA} requesterFormConfig={FORM_CONFIG} />);

    await user.selectOptions(screen.getByLabelText("בחר/י נושא לייעוץ מהרשימה:"), "stress_reduction");
    await user.click(screen.getByRole("button", { name: "קבל/י עצה מהרשימה" }));

    await screen.findByText("עצה לבדיקה");
    const firstCall = vi.mocked(getAILifeAdvice).mock.calls[0][0];
    expect(firstCall).toHaveLength(1);
    expect(firstCall[0].content).toContain("42");
    expect(firstCall[0].content).not.toContain("Private Name");
    expect(firstCall[0].content).not.toContain("private@example.com");
    expect(firstCall[0].content).toContain("הפחתת לחץ");

    await user.type(screen.getByLabelText("יש לך שאלה נוספת או שאלת המשך?"), "איך להמשיך?");
    await user.click(screen.getByRole("button", { name: "שלח שאלה" }));
    await waitFor(() => expect(getAILifeAdvice).toHaveBeenCalledTimes(2));

    const followUpCall = vi.mocked(getAILifeAdvice).mock.calls[1][0];
    expect(followUpCall.map(message => message.role)).toEqual([
      "user",
      "assistant",
      "user",
    ]);
    expect(followUpCall[2].content).toBe("איך להמשיך?");
    expect(await screen.findAllByText("עצה לבדיקה")).toHaveLength(2);
  });

  test("requires a non-empty custom question and reports service errors", async () => {
    const user = userEvent.setup();
    const errorLog = vi.spyOn(console, "error").mockImplementation(() => {});
    render(<LifeAdvice userData={USER_DATA} requesterFormConfig={FORM_CONFIG} />);

    expect(screen.getByRole("button", { name: "שלח שאלה" })).toBeDisabled();
    fireEvent.change(screen.getByLabelText("או, שאל/י שאלה משלך:"), {
      target: { value: " שאלה " },
    });
    vi.mocked(getAILifeAdvice).mockRejectedValueOnce(new Error("service unavailable"));
    await user.click(screen.getByRole("button", { name: "שלח שאלה" }));

    expect(await screen.findByText("שגיאה בקבלת עצה מה-AI: service unavailable")).toBeInTheDocument();
    expect(screen.getByLabelText("או, שאל/י שאלה משלך:")).toHaveValue(" שאלה ");
    expect(errorLog).toHaveBeenCalled();
    errorLog.mockRestore();
  });
});
