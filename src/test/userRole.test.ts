// @vitest-environment node
import { doc, getDoc } from "firebase/firestore";
import { beforeEach, expect, test, vi } from "vitest";
import {
  findUserRole,
  isAwaitingApproval,
} from "../utils/userRole";

vi.mock("../config/firebaseConfig", () => ({ db: { name: "test-db" } }));
vi.mock("firebase/firestore", () => ({ doc: vi.fn(), getDoc: vi.fn() }));

const UID = "user-1";
const PATHS = {
  firstLevel: `Users/Info/Admins/Level/FirstLevel/${UID}`,
  secondLevel: `Users/Info/Admins/Level/SecondLevel/${UID}`,
  volunteer: `Users/Info/Volunteers/${UID}`,
  requester: `Users/Info/Requesters/${UID}`,
};

// Each path maps to its stored document; missing paths behave as missing docs.
function givenDocuments(documents: Record<string, object>): void {
  vi.mocked(doc).mockImplementation(((_db: unknown, ...segments: string[]) => ({
    path: segments.join("/"),
  })) as unknown as typeof doc);
  vi.mocked(getDoc).mockImplementation((async (ref: { path: string }) => {
    const data = documents[ref.path];
    return { exists: () => data !== undefined, data: () => data };
  }) as unknown as typeof getDoc);
}

beforeEach(() => {
  vi.resetAllMocks();
});

test("returns null when the user has no profile", async () => {
  givenDocuments({});

  await expect(findUserRole(UID)).resolves.toBeNull();
  expect(vi.mocked(getDoc).mock.calls.map(([ref]) => ref.path)).toEqual([
    PATHS.firstLevel,
    PATHS.secondLevel,
    PATHS.volunteer,
    PATHS.requester,
  ]);
});

test.each([
  ["admin-first", [PATHS.firstLevel, PATHS.secondLevel, PATHS.requester]],
  ["admin-second", [PATHS.secondLevel, PATHS.volunteer]],
  ["volunteer", [PATHS.volunteer, PATHS.requester]],
  ["requester", [PATHS.requester]],
] as const)(
  "picks %s when it is the highest role found",
  async (role, paths) => {
    givenDocuments(
      Object.fromEntries(paths.map((path) => [path, { source: path }])),
    );

    await expect(findUserRole(UID)).resolves.toEqual({
      role,
      ref: { path: paths[0] },
      data: { source: paths[0] },
    });
  },
);

test("reads every role collection in parallel", async () => {
  givenDocuments({});
  vi.mocked(getDoc).mockReturnValue(new Promise(() => {}));

  void findUserRole(UID);
  await Promise.resolve();

  expect(getDoc).toHaveBeenCalledTimes(4);
});

test("propagates a failed lookup instead of treating it as a missing profile", async () => {
  givenDocuments({});
  const error = new Error("Firestore unavailable");
  vi.mocked(getDoc).mockRejectedValueOnce(error);

  await expect(findUserRole(UID)).rejects.toBe(error);
});

test.each([
  {
    label: "a volunteer awaiting approval",
    role: "volunteer",
    data: { approved: "false" },
    awaiting: true,
  },
  {
    label: "a volunteer without an approval flag",
    role: "volunteer",
    data: {},
    awaiting: true,
  },
  {
    label: "an approved volunteer",
    role: "volunteer",
    data: { approved: "true" },
    awaiting: false,
  },
  {
    label: "a volunteer with a boolean instead of the stored approval string",
    role: "volunteer",
    data: { approved: true },
    awaiting: true,
  },
  { label: "a requester", role: "requester", data: {}, awaiting: false },
  { label: "an admin", role: "admin-first", data: {}, awaiting: false },
] as const)(
  "isAwaitingApproval is $awaiting for $label",
  ({ role, data, awaiting }) => {
    expect(isAwaitingApproval({ role, data })).toBe(awaiting);
  },
);
