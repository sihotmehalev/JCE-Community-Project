import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test as base, type Browser, type Locator, type Page } from "@playwright/test";
import { deleteApp, FirebaseError, initializeApp, type FirebaseApp } from "firebase/app";
import { deleteUser, getAuth, signInWithEmailAndPassword, signOut } from "firebase/auth";
import {
  collection, deleteDoc, doc, getDocFromServer, getDocsFromServer, getFirestore, increment,
  query, serverTimestamp, setDoc, terminate, updateDoc, where, type DocumentReference,
} from "firebase/firestore";
import { AdminDashboardPage } from "../pages/AdminDashboardPage";
import { LoginPage } from "../pages/LoginPage";
import { RequesterRegistrationPage } from "../pages/RequesterRegistrationPage";
import { VolunteerRegistrationPage } from "../pages/VolunteerRegistrationPage";
import { env, firebaseOptions } from "./verifyDev";

type Role = "requester" | "volunteer" | "admin";
export interface DevUser {
  role: Role;
  uid: string;
  email: string;
  password: string;
  fullName: string;
  // Shown on anonymous request cards, so volunteers can find this run's request among real ones.
  reason: string;
}

const PROFILE_SEGMENTS: Record<Role, readonly string[]> = {
  requester: ["Requesters"],
  volunteer: ["Volunteers"],
  admin: ["Admins", "Level", "FirstLevel"],
};
const DASHBOARDS: Record<Role, { path: string; heading: string | RegExp }> = {
  requester: { path: "/requester-dashboard", heading: /שלום/ },
  volunteer: { path: "/volunteer-dashboard", heading: /שלום/ },
  admin: { path: "/admin-dashboard", heading: "לוח ניהול" },
};

// Console errors a healthy Dev run still logs; any other error fails the test that logged it.
const EXPECTED_CONSOLE_ERRORS = [
  // The browser reports every blocked or rejected request, such as EmailJS and a wrong password.
  /^Failed to load resource/,
  // protect() blocks EmailJS so that no test sends real mail by accident; Firefox reports the block as CORS.
  /^Failed to send match email/,
  /Cross-Origin Request Blocked: .*api\.emailjs\.com/,
  // Tests sign in with wrong or declined credentials on purpose.
  /^Login error:/,
  // A dropped connection to Firestore, which the SDK retries by itself.
  /Could not reach Cloud Firestore backend/,
  /because the client is offline/,
];

export const NO_AI = /\bAI\b|בינה מלאכותית/;

export async function dismissAlert(page: Page, message: string | RegExp): Promise<void> {
  await expect(page.getByText(message)).toBeVisible();
  await page.getByRole("button", { name: "הבנתי" }).click();
}

// The approval tabs list Dev's oldest items first, a few per page. Hidden admin tabs stay
// mounted and keep their page, so only the visible pager counts and the search starts at page 1.
export async function findOnPages(page: Page, target: Locator): Promise<void> {
  const next = page.getByRole("button", { name: "הבא", exact: true });
  const previous = page.getByRole("button", { name: "הקודם", exact: true });
  const position = page.getByText(/^עמוד \d+ מתוך \d+$/).filter({ visible: true });
  const turn = async (button: Locator) => {
    const before = await position.textContent();
    await button.click();
    await expect(position).not.toHaveText(before ?? "");
  };

  await expect(target.or(next).first()).toBeVisible();
  while (!(await target.isVisible()) && (await previous.isEnabled())) await turn(previous);
  while (!(await target.isVisible())) {
    await expect(next, "The item is not on any page").toBeEnabled();
    await turn(next);
  }
}

export class DevRun {
  readonly id = randomUUID().slice(0, 12);
  // Signed in as the QA admin: the security rules only let admins read and clean up other users' data.
  private readonly adminApp = initializeApp(firebaseOptions, `dev-e2e-admin-${this.id}`);
  private readonly adminAuth = getAuth(this.adminApp);
  readonly db = getFirestore(this.adminApp);
  // Each test user deletes their own Auth account through this app.
  private readonly userApp = initializeApp(firebaseOptions, `dev-e2e-user-${this.id}`);
  private readonly userAuth = getAuth(this.userApp);
  private adminAccount?: DevUser;
  private readonly users: DevUser[] = [];
  private readonly registrations = new Set<string>();
  private readonly approvedVolunteers = new Set<string>();
  private readonly pages: Page[] = [];
  private readonly conversations = new Set<string>();
  private readonly events = new Set<string>();
  private readonly clients: FirebaseApp[] = [];
  private readonly errors = new Set<string>();

  constructor(private readonly browser: Browser, private readonly baseURL: string) {}

  async protect(page: Page) {
    this.pages.push(page);
    await page.context().route("https://api.emailjs.com/**", route => route.abort("blockedbyclient"));
    await page.context().route("https://api.groq.com/**", route => {
      this.errors.add("Unexpected Groq request");
      return route.abort("blockedbyclient");
    });
    await page.context().route(/^https?:\/\/(?:localhost|127\.0\.0\.1):(?:8080|9099)\//, route => {
      this.errors.add("Unexpected Firebase emulator request");
      return route.abort("blockedbyclient");
    });
    page.on("pageerror", error => this.errors.add(`Uncaught browser exception: ${error.name}: ${error.message.slice(0, 300)}`));
    page.on("console", message => {
      if (message.type() !== "error") return;
      const text = message.text();
      if (text.includes("requires an index")) {
        this.errors.add("Firestore reported a missing composite index on Dev");
      } else if (!EXPECTED_CONSOLE_ERRORS.some(expected => expected.test(text))) {
        this.errors.add(`Unexpected browser console error: ${text.slice(0, 300)}`);
      }
    });
  }

  async newPage() {
    const page = await this.browser.newPage({ baseURL: this.baseURL });
    await this.protect(page);
    return page;
  }

  async admin(): Promise<DevUser> {
    if (this.adminAccount) return this.adminAccount;
    // Playwright replaces the worker after a failure but clears the shared output directory on each run.
    const { project } = test.info();
    const failure = join(project.outputDir, "qa-admin-unavailable");
    test.skip(existsSync(failure), "Firebase Dev QA admin setup already failed in this run.");
    const unavailable = (message: string): never => {
      mkdirSync(project.outputDir, { recursive: true });
      writeFileSync(failure, "");
      throw new Error(message);
    };

    const email = env.DEV_E2E_ADMIN_EMAIL;
    const password = env.DEV_E2E_ADMIN_PASSWORD;
    if (!email || !password) {
      unavailable(
        "Set DEV_E2E_ADMIN_EMAIL and DEV_E2E_ADMIN_PASSWORD in .env to a QA admin of sihotmehalev-dev " +
        "(an Auth user with a profile at Users/Info/Admins/Level/FirstLevel/<uid>).",
      );
    }
    const { user } = await signInWithEmailAndPassword(this.adminAuth, email, password).catch((error: unknown) => {
      if (!(error instanceof FirebaseError)) throw error;
      if (error.code === "auth/too-many-requests") {
        return unavailable("Firebase Dev rate-limited QA admin sign-in (auth/too-many-requests). Wait before rerunning.");
      }
      if (["auth/invalid-credential", "auth/wrong-password", "auth/user-not-found", "auth/invalid-email", "auth/user-disabled"].includes(error.code)) {
        return unavailable(
          `Firebase Dev rejected QA admin sign-in (${error.code}). Verify email/password sign-in on sihotmehalev-dev ` +
          "and update DEV_E2E_ADMIN_EMAIL and DEV_E2E_ADMIN_PASSWORD in .env. Google sign-in alone is not sufficient.",
        );
      }
      throw error;
    });
    const account: DevUser = {
      role: "admin", uid: user.uid, email, password, fullName: "", reason: "",
    };
    const profile = await getDocFromServer(this.profile(account));
    if (!profile.exists()) {
      unavailable("The QA admin has no profile at Users/Info/Admins/Level/FirstLevel on Dev.");
    }
    account.fullName = String(profile.get("fullName") ?? "");
    this.adminAccount = account;
    return account;
  }

  profile(user: Pick<DevUser, "role" | "uid">): DocumentReference {
    return doc(this.db, "Users", "Info", ...PROFILE_SEGMENTS[user.role], user.uid);
  }

  private identity(role: Role, inbox?: string) {
    const tag = `e2e-${this.id}-${this.users.length}`;
    return {
      role,
      fullName: `${tag} ${role}`,
      email: inbox ? inbox.replace("@", `+${tag}@`) : `${tag}@example.com`,
      password: `${randomUUID()}!Aa1`,
      reason: `Dev request ${tag}`,
    };
  }

  async register(page: Page, role: "requester" | "volunteer", inbox?: string): Promise<DevUser> {
    // Without the admin, the rules would not let this run delete what it registers.
    await this.admin();
    const identity = this.identity(role, inbox);
    const form = role === "requester"
      ? new RequesterRegistrationPage(page)
      : new VolunteerRegistrationPage(page);
    await form.goto();
    await form.fillRequiredFields(identity.email, identity.password, identity.fullName);
    if (form instanceof RequesterRegistrationPage) {
      await page.getByLabel("סיבת הפנייה").fill(identity.reason);
      const agreements = page.getByRole("group", { name: "אישורים והסכמות" });
      await expect(agreements.getByRole("checkbox")).toHaveCount(3);
      await expect(agreements).not.toContainText(NO_AI);
      await form.acceptAgreements();
    } else {
      await page.getByRole("checkbox", { name: "ראשון", exact: true }).check();
    }
    // Track the new UID before waiting for Firestore or a UI assertion that could fail.
    const [signup] = await Promise.all([
      page.waitForResponse(response =>
        response.url().startsWith("https://identitytoolkit.googleapis.com/v1/accounts:signUp?") &&
        response.request().method() === "POST"),
      form.submitButton.click(),
    ]);
    if (!signup.ok()) throw new Error(`Dev ${role} signup failed: HTTP ${signup.status()}`);
    const { localId }: { localId?: string } = await signup.json();
    if (!localId) throw new Error("Firebase signup returned no UID");
    const account: DevUser = { ...identity, uid: localId };
    this.users.push(account);
    await dismissAlert(page, /נרשמת בהצלחה!/);
    // The success message follows the batch that writes the profile and increments its counter.
    this.registrations.add(localId);
    await expect(page).toHaveURL(role === "requester" ? "/login" : "/");
    return account;
  }

  async login(page: Page, user: DevUser): Promise<void> {
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login(user.email, user.password);
    const { path, heading } = DASHBOARDS[user.role];
    // A rejected sign-in stays on /login behind an alert; report why instead of a bare URL mismatch.
    const dismiss = page.getByRole("button", { name: "הבנתי" });
    await expect(page.getByRole("heading", { name: heading }).or(dismiss).first()).toBeVisible();
    if (await dismiss.isVisible()) {
      throw new Error(`Dev ${user.role} sign-in was rejected: ${await dismiss.locator("..").locator("p").innerText()}`);
    }
    await expect(page).toHaveURL(path);
    // The URL changes before AuthGuard finishes its role lookup.
    await expect(page.getByRole("heading", { name: heading })).toBeVisible();
  }

  async adminDashboard(page: Page): Promise<AdminDashboardPage> {
    await this.login(page, await this.admin());
    return new AdminDashboardPage(page);
  }

  async approveVolunteer(adminPage: Page, volunteer: DevUser): Promise<void> {
    const dashboard = new AdminDashboardPage(adminPage);
    await dashboard.openTab("ניהול משתמשים", /^מתנדבים לאישור/);
    const card = adminPage.getByRole("group", { name: volunteer.fullName });
    await findOnPages(adminPage, card);
    await card.getByRole("button", { name: "אשר מתנדב" }).click();
    await dismissAlert(adminPage, "מתנדב אושר בהצלחה!");
    // Approval increments the shared volunteer counter, which cleanup must undo.
    this.approvedVolunteers.add(volunteer.uid);
  }

  async declineVolunteer(adminPage: Page, volunteer: DevUser): Promise<void> {
    const dashboard = new AdminDashboardPage(adminPage);
    await dashboard.openTab("ניהול משתמשים", /^מתנדבים לאישור/);
    const card = adminPage.getByRole("group", { name: volunteer.fullName });
    await findOnPages(adminPage, card);
    await card.getByRole("button", { name: "דחה מתנדב" }).click();
    await dismissAlert(adminPage, "מתנדב נדחה בהצלחה.");
  }

  trackConversation(id: string): void {
    this.conversations.add(id);
  }

  // A rules-enforced Firestore client acting as a test user, or as a guest when no user is given.
  async client(user?: DevUser) {
    const app = initializeApp(firebaseOptions, `dev-e2e-client-${this.id}-${this.clients.length}`);
    this.clients.push(app);
    if (user) await signInWithEmailAndPassword(getAuth(app), user.email, user.password);
    return getFirestore(app);
  }

  async read(user: Pick<DevUser, "role" | "uid">) {
    return (await getDocFromServer(this.profile(user))).data();
  }

  async records(name: string, field: string, value: string) {
    await this.admin();
    const result = await getDocsFromServer(query(collection(this.db, name), where(field, "==", value)));
    return result.docs;
  }

  async match(requester: DevUser, volunteer: DevUser) {
    const matches = await this.records("Matches", "requesterId", requester.uid);
    expect(matches).toHaveLength(1);
    const match = matches[0];
    expect(match.data()).toMatchObject({ volunteerId: volunteer.uid, status: "active" });
    this.conversations.add(match.id);
    return match;
  }

  async createEvent() {
    await this.admin();
    // The admin UI would broadcast a notification to every user on shared Dev.
    const ref = doc(collection(this.db, "Events"));
    const name = `Test event ${this.id}`;
    this.events.add(ref.id);
    await setDoc(ref, {
      name, description: "E2E", location: "Dev", status: "scheduled", interestedUsers: [],
      scheduled_time: new Date(Date.now() + 86_400_000), Event_added_time: serverTimestamp(),
    });
    return { name, ref };
  }

  private async removeRecords() {
    if (!this.users.length) return;
    await this.admin();
    const owned = new Set(this.users.map(user => user.uid));
    const doomed: DocumentReference[] = [];
    const counters = { Requesters: 0, Volunteers: this.approvedVolunteers.size };
    for (const account of this.users) {
      // Counted even when an admin deleted the profile: that deletion leaves the counters unchanged.
      if (this.registrations.has(account.uid)) {
        counters[account.role === "requester" ? "Requesters" : "Volunteers"]++;
      }
      const profile = await getDocFromServer(this.profile(account));
      if (profile.exists()) {
        if (profile.get("email") !== account.email) throw new Error("Test profile ownership changed");
        const adminChat = profile.get("conversationsWithAdminId");
        if (typeof adminChat === "string" && adminChat) this.conversations.add(adminChat);
        doomed.push(profile.ref);
      }
      for (const notification of await this.records("notifications", "userId", account.uid)) {
        doomed.push(notification.ref);
      }
      if (account.role !== "requester") continue;
      for (const name of ["Requests", "Matches", "Sessions"]) {
        for (const item of await this.records(name, "requesterId", account.uid)) {
          const volunteerId = item.get("volunteerId");
          if (volunteerId && !owned.has(volunteerId)) {
            throw new Error(`A non-test volunteer is linked to a Dev test ${name} record`);
          }
          if (name === "Matches") this.conversations.add(item.id);
          doomed.push(item.ref);
        }
      }
    }
    // Admin-chat messages notify the inbox all admins share; this run's carry its users' names.
    for (const notification of await this.records("notifications", "userId", "admins")) {
      if (String(notification.get("message")).includes(`e2e-${this.id}-`)) doomed.push(notification.ref);
    }
    for (const id of this.conversations) {
      const messages = await getDocsFromServer(collection(this.db, "conversations", id, "messages"));
      messages.forEach(message => doomed.push(message.ref));
      doomed.push(doc(this.db, "conversations", id));
    }
    for (const id of this.events) doomed.push(doc(this.db, "Events", id));
    // Separate deletes keep each request within the rules' document-access limit.
    await Promise.all(doomed.map(ref => deleteDoc(ref)));
    for (const [field, count] of Object.entries(counters)) {
      if (count) await updateDoc(doc(this.db, "Users", "Info"), { [field]: increment(-count) });
    }
  }

  async dispose() {
    const failures: unknown[] = [...this.errors];
    const attempt = async (work: () => Promise<void>) => {
      try {
        await work();
      } catch (error) {
        failures.push(error);
      }
    };
    for (const page of this.pages) await attempt(() => page.close());
    for (const app of this.clients) await attempt(() => deleteApp(app));
    await attempt(() => this.removeRecords());
    // A failed assertion or document cleanup must not leave active test logins.
    for (const account of this.users) {
      await attempt(async () => {
        const { user } = await signInWithEmailAndPassword(this.userAuth, account.email, account.password);
        if (user.uid !== account.uid) throw new Error("Refusing to delete a different Auth account");
        await deleteUser(user);
      });
    }
    await attempt(() => signOut(this.adminAuth));
    await attempt(() => terminate(this.db));
    await attempt(() => deleteApp(this.adminApp));
    await attempt(() => deleteApp(this.userApp));
    if (failures.length) {
      throw new AggregateError(failures, `Dev run ${this.id} had browser or cleanup failures: ${failures.join("; ")}`);
    }
  }
}

export const test = base.extend<{ dev: DevRun }>({
  dev: [async ({ browser, page, baseURL }, use) => {
    if (!baseURL) throw new Error("Missing Dev test server URL");
    const dev = new DevRun(browser, baseURL);
    try {
      await dev.protect(page);
      await use(dev);
    } finally {
      await dev.dispose();
    }
  }, { auto: true, timeout: 120_000 }],
});
