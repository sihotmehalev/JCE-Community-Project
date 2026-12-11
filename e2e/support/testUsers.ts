export const TEST_PASSWORD = "Passw0rd!";

interface TestUser {
  uid: string;
  email: string;
  // When set, the user signs in with Google (linked to this provider uid) instead of a password.
  googleSub?: string;
  profile?: {
    // Path segments under Users/Info, before the uid.
    segments: readonly string[];
    data: Record<string, unknown>;
  };
}

export const TEST_USERS = {
  requester: {
    uid: "e2e-requester",
    email: "requester@example.com",
    profile: {
      segments: ["Requesters"],
      data: { fullName: "Rina Requester", email: "requester@example.com" },
    },
  },
  volunteer: {
    uid: "e2e-volunteer",
    email: "volunteer@example.com",
    profile: {
      segments: ["Volunteers"],
      data: {
        fullName: "Vered Volunteer",
        email: "volunteer@example.com",
        approved: "true",
      },
    },
  },
  pendingVolunteer: {
    uid: "e2e-pending-volunteer",
    email: "pending-volunteer@example.com",
    profile: {
      segments: ["Volunteers"],
      data: {
        fullName: "Pini Pending",
        email: "pending-volunteer@example.com",
        approved: "false",
      },
    },
  },
  admin: {
    uid: "e2e-admin",
    email: "admin@example.com",
    profile: {
      segments: ["Admins", "Level", "FirstLevel"],
      data: { fullName: "Adi Admin", email: "admin@example.com" },
    },
  },
  secondLevelAdmin: {
    uid: "e2e-second-level-admin",
    email: "second-level-admin@example.com",
    profile: {
      segments: ["Admins", "Level", "SecondLevel"],
      data: {
        fullName: "Shani Admin",
        email: "second-level-admin@example.com",
      },
    },
  },
  noProfile: {
    uid: "e2e-no-profile",
    email: "no-profile@example.com",
  },
  googleRequester: {
    uid: "e2e-google-requester",
    email: "google-requester@example.com",
    googleSub: "e2e-google-requester-sub",
    profile: {
      segments: ["Requesters"],
      data: {
        fullName: "Gali Google",
        email: "google-requester@example.com",
      },
    },
  },
} as const satisfies Record<string, TestUser>;

export const ALL_TEST_USERS: readonly TestUser[] = Object.values(TEST_USERS);
