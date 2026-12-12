// Adds demo events to the Firebase project from the env file, so the events page, the home
// slider and the dashboards have data to try:
//   npm run seed:demo-events               add the demo events, or reset them
//   npm run seed:demo-events -- --remove   delete them again
// Event dates are relative to today, so run it again to move them forward.
// Firestore rules only let signed-in users write events, so it asks for the email and
// password of your account in that project (or reads SEED_EMAIL and SEED_PASSWORD).
import { stdin, stdout } from "node:process";
import { createInterface } from "node:readline/promises";
import { deleteApp, initializeApp } from "firebase/app";
import {
  connectAuthEmulator,
  getAuth,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import {
  connectFirestoreEmulator,
  doc,
  getFirestore,
  terminate,
  Timestamp,
  writeBatch,
} from "firebase/firestore";

interface EventFields {
  name: string;
  description: string;
  status: "scheduled" | "cancelled" | "Passed";
  location?: string;
  mail?: string;
  Contact_info?: string;
  image?: string;
}

interface DemoEvent {
  id: string;
  daysFromNow: number;
  hour: number;
  interestedCount: number;
  fields: EventFields;
}

const DEMO_EVENTS: readonly DemoEvent[] = [
  {
    id: "demo-event-coffee",
    daysFromNow: 2,
    hour: 18,
    interestedCount: 0,
    fields: {
      name: "מפגש קפה ועוגה",
      description: "מפגש קליל באווירה נעימה, עם קפה ועוגה, לשיחות והיכרות.",
      status: "scheduled",
      location: "ירושלים",
      mail: "events@example.com",
      Contact_info: "050-1234567",
    },
  },
  {
    id: "demo-event-workshop",
    daysFromNow: 9,
    hour: 19,
    interestedCount: 1,
    fields: {
      name: "סדנת הקשבה פעילה",
      description: "סדנה מעשית שתעניק לכם כלים לשיחה מקשיבה ותומכת.",
      status: "scheduled",
      location: "תל אביב",
      mail: "events@example.com",
      Contact_info: "050-2345678",
      image: "/images/event-photo.jpg",
    },
  },
  {
    id: "demo-event-hike",
    daysFromNow: 16,
    hour: 9,
    interestedCount: 12,
    fields: {
      name: "הליכה משותפת בטבע",
      description:
        "הצטרפו אלינו להליכה מרעננת בשבילי יער ירושלים. ההליכה מתאימה לכל רמות הכושר ונמשכת כשלוש שעות, עם עצירות למנוחה ולשיחה. מומלץ להביא מים, כובע ונעלי הליכה נוחות. בסיום נשב יחד לארוחת בוקר קלה.",
      status: "scheduled",
      location: "יער ירושלים",
      mail: "events@example.com",
      Contact_info: "050-3456789",
    },
  },
  {
    id: "demo-event-lecture",
    daysFromNow: 23,
    hour: 20,
    interestedCount: 3,
    fields: {
      name: "הרצאה על חוסן נפשי",
      description: "הרצאה פתוחה לקהילה על דרכים לחזק את החוסן הנפשי.",
      status: "cancelled",
      location: "חיפה",
      mail: "events@example.com",
      Contact_info: "050-4567890",
    },
  },
  {
    // No contact details, to show the fallback texts.
    id: "demo-event-music",
    daysFromNow: 45,
    hour: 20,
    interestedCount: 5,
    fields: {
      name: "ערב שירה ונגינה",
      description: "ערב של שירה ונגינה עם אמנים מקומיים וכיבוד קל.",
      status: "scheduled",
      location: "באר שבע",
    },
  },
  {
    id: "demo-event-dinner",
    daysFromNow: 60,
    hour: 19,
    interestedCount: 2,
    fields: {
      name: "ארוחת ערב קהילתית",
      description: "ארוחת ערב משותפת שתפגיש את הקהילה סביב שולחן אחד.",
      status: "scheduled",
      location: "נתניה",
      mail: "events@example.com",
      Contact_info: "050-5678901",
    },
  },
  {
    id: "demo-event-past-stories",
    daysFromNow: -5,
    hour: 19,
    interestedCount: 7,
    fields: {
      name: "ערב סיפורים אישיים",
      description: "ערב שבו כל אחד הוזמן לשתף סיפור אישי, באווירה של הקשבה ותמיכה.",
      status: "Passed",
      location: "ירושלים",
      mail: "events@example.com",
      Contact_info: "050-6789012",
      image: "/images/event-photo.jpg",
    },
  },
  {
    id: "demo-event-past-volunteers",
    daysFromNow: -30,
    hour: 10,
    interestedCount: 1,
    fields: {
      name: "יום כיף למתנדבים",
      description: "יום הוקרה למתנדבים שלנו, עם פעילויות כיף והפתעות.",
      status: "Passed",
      location: "תל אביב",
      mail: "events@example.com",
      Contact_info: "050-7890123",
    },
  },
  {
    id: "demo-event-past-trip",
    daysFromNow: -60,
    hour: 8,
    interestedCount: 0,
    fields: {
      name: "טיול יום בגליל",
      description: "טיול יום בגליל העליון, עם הדרכה ופיקניק.",
      status: "cancelled",
      location: "ראש פינה",
      mail: "events@example.com",
      Contact_info: "050-8901234",
    },
  },
];

function toEventData({ daysFromNow, hour, interestedCount, fields }: DemoEvent) {
  const date = new Date();
  date.setDate(date.getDate() + daysFromNow);
  date.setHours(hour, 0, 0, 0);
  return {
    ...fields,
    scheduled_time: Timestamp.fromDate(date),
    Event_added_time: Timestamp.now(),
    interestedUsers: Array.from({ length: interestedCount }, (_, i) => `demo-user-${i + 1}`),
  };
}

function askHidden(question: string): Promise<string> {
  stdout.write(question);
  stdin.setRawMode(true);
  stdin.setEncoding("utf8");
  stdin.resume();
  let value = "";
  return new Promise((resolve, reject) => {
    const finish = (result: () => void) => {
      stdin.off("data", onData);
      stdin.setRawMode(false);
      stdin.pause();
      stdout.write("\n");
      result();
    };
    const onData = (chunk: string) => {
      for (const char of chunk) {
        if (char === "\r" || char === "\n") return finish(() => resolve(value));
        if (char === "\u0003") return finish(() => reject(new Error("Cancelled.")));
        value = char === "\u007f" || char === "\b" ? value.slice(0, -1) : value + char;
      }
    };
    stdin.on("data", onData);
  });
}

async function askCredentials(): Promise<{ email: string; password: string }> {
  const { SEED_EMAIL, SEED_PASSWORD } = process.env;
  if (SEED_EMAIL && SEED_PASSWORD) return { email: SEED_EMAIL, password: SEED_PASSWORD };
  if (!stdin.isTTY) throw new Error("Set SEED_EMAIL and SEED_PASSWORD, or run this in a terminal.");

  const prompt = createInterface({ input: stdin, output: stdout });
  const email = SEED_EMAIL ?? (await prompt.question("Email: "));
  prompt.close();
  return { email: email.trim(), password: SEED_PASSWORD ?? (await askHidden("Password: ")) };
}

const remove = process.argv.includes("--remove");
const projectId = process.env.REACT_APP_FIREBASE_PROJECT_ID ?? "";
const useEmulators = process.env.REACT_APP_USE_FIREBASE_EMULATORS === "true";

// A guard against a production .env: demo data only goes to a dev project or the emulators.
if (!projectId.endsWith("-dev") && !useEmulators) {
  console.error(
    `Refusing to write to "${projectId}": demo events are only for a "-dev" project or the emulators.`,
  );
  process.exit(1);
}

const app = initializeApp({
  apiKey: process.env.REACT_APP_FIREBASE_API_KEY,
  authDomain: process.env.REACT_APP_FIREBASE_AUTH_DOMAIN,
  projectId,
  appId: process.env.REACT_APP_FIREBASE_APP_ID,
});
const auth = getAuth(app);
const db = getFirestore(app);
if (useEmulators) {
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
}

try {
  console.log(`Project: ${projectId}${useEmulators ? " (emulators)" : ""}`);
  const { email, password } = await askCredentials();
  await signInWithEmailAndPassword(auth, email, password);

  const batch = writeBatch(db);
  for (const event of DEMO_EVENTS) {
    const ref = doc(db, "Events", event.id);
    if (remove) batch.delete(ref);
    else batch.set(ref, toEventData(event));
  }
  await batch.commit();
  await signOut(auth);

  if (remove) {
    console.log(`Removed ${DEMO_EVENTS.length} demo events.`);
  } else {
    console.log(`Added ${DEMO_EVENTS.length} demo events. In the app, try:
  /events                               upcoming and past events
  /events?eventId=demo-event-hike       highlight and scroll to one event
  /events?eventId=demo-event-deleted    the message for a deleted event
Remove them with: npm run seed:demo-events -- --remove`);
  }
} catch (error) {
  console.error(`Failed: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
} finally {
  await terminate(db);
  await deleteApp(app);
}
