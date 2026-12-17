import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import VolunteerMatchCard from "../components/dashboards/VolunteerMatchCard";
import { fetchRequesterAdminConfig } from "../api/volunteerDashboardApi";
import type { VolunteerDashboardMatch } from "../types/volunteerDashboard.types";

const mocks = vi.hoisted(() => ({
  onSnapshot: vi.fn((...args: unknown[]) => {
    void args;
    return vi.fn();
  }),
}));

vi.mock("../config/firebaseConfig", () => ({ db: "test-db" }));
vi.mock("firebase/firestore", () => ({
  collection: vi.fn(() => "sessions"),
  onSnapshot: mocks.onSnapshot,
  orderBy: vi.fn(() => "order-by"),
  query: vi.fn(() => "sessions-query"),
  where: vi.fn(() => "where"),
}));
vi.mock("../api/volunteerDashboardApi", () => ({
  fetchRequesterAdminConfig: vi.fn(async () => ({ customFields: [] })),
}));
vi.mock("../components/ui/ChatButton", () => ({
  default: ({ children, onClick }: { children: string; onClick: () => void }) => (
    <button type="button" onClick={onClick}>{children}</button>
  ),
}));

const match: VolunteerDashboardMatch = {
  id: "match-1",
  requesterId: "requester-1",
  volunteerId: "volunteer-1",
  requester: {
    id: "requester-1",
    fullName: "Dana",
    age: 48,
    gender: "נקבה",
    phone: "0500000000",
    hobby: "גינון",
    privateNote: "private",
  },
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(fetchRequesterAdminConfig).mockResolvedValue({
    customFields: [
      { name: "hobby", label: "תחביב", shareWithPartner: true },
      { name: "privateNote", label: "הערה", shareWithPartner: false },
    ],
  });
});

test("shows match profile, shared fields, and session details from its listener", async () => {
  const user = userEvent.setup();
  render(
    <VolunteerMatchCard
      match={match}
      onOpenChat={vi.fn()}
      onCloseChat={vi.fn()}
      activeMatchId={null}
      handleScheduleSession={vi.fn(async () => true)}
    />,
  );

  expect(screen.getByRole("heading", { name: "Dana" })).toBeInTheDocument();
  expect(await screen.findByText("תחביב:")).toBeInTheDocument();
  expect(screen.getByText("גינון")).toBeInTheDocument();
  expect(screen.queryByText("private")).not.toBeInTheDocument();

  const sessionSnapshot = mocks.onSnapshot.mock.calls[0][1] as (
    snapshot: {
      docs: Array<{ id: string; data: () => Record<string, unknown> }>;
    },
  ) => void;
  act(() => {
    sessionSnapshot({
      docs: [{
        id: "session-1",
        data: () => ({
          scheduledTime: new Date("2030-01-02T10:30:00.000Z"),
          status: "scheduled",
          durationMinutes: 45,
          location: "video",
        }),
      }],
    });
  });

  await user.click(await screen.findByRole("button", { name: "מפגשים מתוכננים (1)" }));
  expect(screen.getByRole("dialog", { name: "מפגשים מתוכננים" })).toBeInTheDocument();
  expect(screen.getByText(/45 דקות/)).toBeInTheDocument();
});
