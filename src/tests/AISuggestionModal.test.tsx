import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, test, vi } from "vitest";
import AISuggestionModal from "../components/modals/AISuggestionModal";
import { getAIMatchingSuggestionsWithRetry, testGroqConnection } from "../utils/aiService";
import type { AdminPerson } from "../types/admin.types";

vi.mock("../components/modals/Modal", () => ({
  Modal: ({
    isOpen,
    children,
  }: {
    isOpen: boolean;
    children: React.ReactNode;
  }) => (isOpen ? <div role="dialog">{children}</div> : null),
}));
vi.mock("../utils/aiService", () => ({
  getAIMatchingSuggestionsWithRetry: vi.fn(),
  testGroqConnection: vi.fn(),
}));
vi.mock("../utils/firebaseHelpers", () => ({
  generateAIPrompt: vi.fn(() => "test prompt"),
}));

const requester: AdminPerson = {
  id: "requester",
  role: "requester",
  fullName: "Dana",
  email: "dana@example.com",
  age: 40,
  gender: "נקבה",
  reason: "תמיכה",
  profession: "",
  maritalStatus: "נשוי/אה",
  personal: true,
  approved: "",
  activeMatchIds: [],
  derivedDisplayStatus: "פעיל",
};
const volunteer: AdminPerson = {
  ...requester,
  id: "volunteer",
  role: "volunteer",
  fullName: "Roni",
  email: "roni@example.com",
  profession: "מורה",
  personal: false,
  approved: "true",
  isAvailable: true,
};

function renderModal(onSelectVolunteer = vi.fn(), onClose = vi.fn()) {
  render(
    <AISuggestionModal
      isOpen
      onClose={onClose}
      request={{
        id: "request",
        requesterInfo: requester,
        messageRequest: "זקוקה לשיחה",
      }}
      volunteers={[volunteer]}
      onSelectVolunteer={onSelectVolunteer}
    />,
  );
  return { onSelectVolunteer, onClose };
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(testGroqConnection).mockResolvedValue("שלום");
  vi.mocked(getAIMatchingSuggestionsWithRetry).mockResolvedValue(
    "ההתאמה הטובה ביותר: מתנדב #1\nנימוק: ניסיון מתאים.",
  );
});

describe("AISuggestionModal", () => {
  test("checks the service, shows recommendations, and selects without creating a match", async () => {
    const user = userEvent.setup();
    const { onSelectVolunteer, onClose } = renderModal();

    expect(await screen.findByText("🏆 המלצה מובילה")).toBeInTheDocument();
    expect(testGroqConnection).toHaveBeenCalledOnce();
    expect(getAIMatchingSuggestionsWithRetry).toHaveBeenCalledWith("test prompt");
    expect(screen.getByTestId("ai-suggestion-name")).toHaveTextContent("Roni");

    await user.click(screen.getByRole("button", { name: "בחר" }));

    expect(onSelectVolunteer).toHaveBeenCalledWith("volunteer");
    expect(onClose).toHaveBeenCalledOnce();
  });

  test("reports unavailable volunteers without calling the suggestion API", async () => {
    vi.mocked(getAIMatchingSuggestionsWithRetry).mockClear();
    render(
      <AISuggestionModal
        isOpen
        onClose={vi.fn()}
        request={{ id: "request", requesterInfo: requester }}
        volunteers={[{ ...volunteer, isAvailable: false }]}
        onSelectVolunteer={vi.fn()}
      />,
    );

    expect(await screen.findByText("אין מתנדבים זמינים להתאמה.")).toBeInTheDocument();
    expect(getAIMatchingSuggestionsWithRetry).not.toHaveBeenCalled();
  });

  test("shows the retry action when the connection test fails", async () => {
    const user = userEvent.setup();
    const errorLog = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(testGroqConnection).mockRejectedValueOnce(new Error("network"));
    renderModal();

    const error = await screen.findByRole("alert");
    expect(error).toHaveTextContent("Unable to connect to AI service");
    expect(getAIMatchingSuggestionsWithRetry).not.toHaveBeenCalled();

    await user.click(within(error).getByRole("button", { name: "נסה שוב" }));
    await waitFor(() => expect(getAIMatchingSuggestionsWithRetry).toHaveBeenCalledOnce());
    errorLog.mockRestore();
  });
});
