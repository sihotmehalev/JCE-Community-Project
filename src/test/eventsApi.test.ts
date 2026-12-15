import { onSnapshot } from "firebase/firestore";
import { beforeEach, expect, test, vi } from "vitest";
import { CommunityEvent } from "../types/events.types";
import { subscribeToEvents } from "../api/eventsApi";

vi.mock("../../config/firebaseConfig", () => ({ db: {} }));
vi.mock("firebase/firestore", () => ({
  collection: vi.fn(() => "events-collection"),
  onSnapshot: vi.fn(() => vi.fn()),
}));

interface FakeChange {
  type: "added" | "modified" | "removed";
  doc: { id: string; data: () => Record<string, unknown> };
}

const change = (type: FakeChange["type"], id: string, data = {}): FakeChange => ({
  type,
  doc: { id, data: () => data },
});

function emit(changes: FakeChange[]) {
  const onNext = vi.mocked(onSnapshot).mock.calls[0][1] as unknown as (snapshot: unknown) => void;
  onNext({ docChanges: () => changes });
}

beforeEach(() => {
  vi.clearAllMocks();
});

test("keeps unchanged events as the same objects so their cards can skip re-rendering", () => {
  const onChange = vi.fn<(events: CommunityEvent[]) => void>();
  const onError = vi.fn();
  subscribeToEvents(onChange, onError);
  expect(onSnapshot).toHaveBeenCalledWith("events-collection", expect.any(Function), onError);

  emit([change("added", "a", { name: "A" }), change("added", "b", { name: "B" })]);
  emit([change("modified", "b", { name: "B2" })]);
  emit([change("removed", "a")]);

  const [first, second, third] = onChange.mock.calls.map(([events]) => events);
  expect(second).toEqual([
    { id: "a", name: "A" },
    { id: "b", name: "B2" },
  ]);
  expect(second[0]).toBe(first[0]);
  expect(second[1]).not.toBe(first[1]);
  expect(third).toEqual([{ id: "b", name: "B2" }]);
  expect(third[0]).toBe(second[1]);
});
