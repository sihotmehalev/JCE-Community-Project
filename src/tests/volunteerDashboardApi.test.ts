import { beforeEach, describe, expect, test, vi } from "vitest";
import {
  addDoc,
  collection,
  doc,
  getDoc,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";
import {
  completeVolunteerSession,
  createNotification,
  fetchRequester,
  fetchRequesterAdminConfig,
} from "../api/volunteerDashboardApi";

const firestoreMocks = vi.hoisted(() => ({
  addDoc: vi.fn(),
  collection: vi.fn(() => "notifications"),
  doc: vi.fn(() => "document"),
  getDoc: vi.fn(),
  serverTimestamp: vi.fn(() => "server-time"),
  updateDoc: vi.fn(),
}));

vi.mock("../config/firebaseConfig", () => ({ db: "test-db" }));
vi.mock("firebase/firestore", () => firestoreMocks);

beforeEach(() => {
  vi.clearAllMocks();
});

describe("volunteer dashboard API", () => {
  test("loads requester data from its profile document", async () => {
    firestoreMocks.getDoc.mockResolvedValue({
      exists: () => true,
      data: () => ({ fullName: "Requester" }),
    });

    await expect(fetchRequester("requester-id")).resolves.toEqual({
      id: "requester-id",
      fullName: "Requester",
    });
    expect(doc).toHaveBeenCalledWith(
      "test-db",
      "Users",
      "Info",
      "Requesters",
      "requester-id",
    );
    expect(getDoc).toHaveBeenCalledWith("document");
  });

  test("returns an empty shared-field config when the admin config is missing", async () => {
    firestoreMocks.getDoc.mockResolvedValue({ exists: () => false });

    await expect(fetchRequesterAdminConfig()).resolves.toEqual({
      customFields: [],
    });
    expect(doc).toHaveBeenCalledWith(
      "test-db",
      "admin_form_configs",
      "requester_config",
    );
  });

  test("writes dashboard notifications with unread state and a server timestamp", async () => {
    await createNotification("requester-id", "A message", "/dashboard");

    expect(collection).toHaveBeenCalledWith("test-db", "notifications");
    expect(addDoc).toHaveBeenCalledWith("notifications", {
      userId: "requester-id",
      message: "A message",
      link: "/dashboard",
      createdAt: "server-time",
      read: false,
    });
    expect(serverTimestamp).toHaveBeenCalledOnce();
  });

  test("marks a session completed with its summary and server timestamp", async () => {
    await completeVolunteerSession("session-1", "Conversation summary");

    expect(doc).toHaveBeenCalledWith("test-db", "Sessions", "session-1");
    expect(updateDoc).toHaveBeenCalledWith("document", {
      status: "completed",
      sessionSummary: "Conversation summary",
      completedAt: "server-time",
    });
  });
});
