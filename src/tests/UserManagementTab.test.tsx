import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, test, vi } from "vitest";
import UserManagementTab from "../components/admin/dashboard/UserManagementTab";
import { approveVolunteer } from "../api/adminApprovalApi";
import { deleteAdminUser } from "../api/adminUserApi";
import type { AdminFormConfig, AdminPerson } from "../types/admin.types";

vi.mock("../api/adminApprovalApi", () => ({ approveVolunteer: vi.fn() }));
vi.mock("../api/adminUserApi", () => ({ deleteAdminUser: vi.fn() }));
vi.mock("../hooks/useAdminChat", () => ({
  useAdminChat: () => ({
    isOpen: false,
    messages: [],
    newMessage: "",
    setNewMessage: vi.fn(),
    selectedUser: null,
    openChat: vi.fn(),
    closeChat: vi.fn(),
    sendMessage: vi.fn(),
  }),
}));

const CONFIG: AdminFormConfig = { hideNoteField: false, customFields: [] };
const DECLINED_VOLUNTEER: AdminPerson = {
  id: "volunteer-1",
  role: "volunteer",
  fullName: "Roni Volunteer",
  email: "roni@example.com",
  gender: "",
  profession: "",
  maritalStatus: "",
  personal: false,
  approved: "declined",
  activeMatchIds: [],
  derivedDisplayStatus: "נדחה",
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(approveVolunteer).mockResolvedValue();
  vi.mocked(deleteAdminUser).mockResolvedValue();
});

function renderTab() {
  return render(
    <UserManagementTab
      users={[DECLINED_VOLUNTEER]}
      requesterFormConfig={CONFIG}
      volunteerFormConfig={CONFIG}
      isActive
    />,
  );
}

describe("UserManagementTab", () => {
  test("re-approves a declined volunteer and reports success", async () => {
    const user = userEvent.setup();
    renderTab();

    await user.click(screen.getByRole("button", { name: "אישור ✓" }));

    expect(approveVolunteer).toHaveBeenCalledWith(DECLINED_VOLUNTEER.id);
    expect(await screen.findByText("מתנדב אושר בהצלחה!")).toBeInTheDocument();
  });

  test("confirms user deletion and prevents a duplicate submission while it is pending", async () => {
    const user = userEvent.setup();
    let resolveDeletion: (() => void) | undefined;
    vi.mocked(deleteAdminUser).mockImplementation(() => new Promise(resolve => {
      resolveDeletion = resolve;
    }));
    renderTab();

    await user.click(screen.getByRole("button", { name: "מחק את Roni Volunteer" }));
    const confirmButton = screen.getByRole("button", { name: "אישור מחיקה" });
    await user.click(confirmButton);

    expect(deleteAdminUser).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "מוחק..." })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "מוחק..." }));
    expect(deleteAdminUser).toHaveBeenCalledTimes(1);

    resolveDeletion?.();
    expect(await screen.findByText("המשתמש נמחק בהצלחה")).toBeInTheDocument();
  });
});
