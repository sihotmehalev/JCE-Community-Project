// Adds demo events to the Firebase project from the env file, so the events page, the home
// slider and the dashboards have data to try:
//   npm run seed:demo-events               add the demo events, or reset them
//   npm run seed:demo-events -- --remove   delete them again
// Event dates are relative to today, so run it again to move them forward.
// Firestore rules only let signed-in users write events, so it asks for the email and
// password of your account in that project (or reads SEED_EMAIL and SEED_PASSWORD).
import { doc, Timestamp, writeBatch } from "firebase/firestore";
import { withSeedFirestore } from "./withSeedFirestore.mts";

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

const remove = process.argv.includes("--remove");
await withSeedFirestore(async (db) => {
  const batch = writeBatch(db);
  for (const event of DEMO_EVENTS) {
    const ref = doc(db, "Events", event.id);
    if (remove) batch.delete(ref);
    else batch.set(ref, toEventData(event));
  }
  await batch.commit();

  if (remove) {
    console.log(`Removed ${DEMO_EVENTS.length} demo events.`);
  } else {
    console.log(`Added ${DEMO_EVENTS.length} demo events. In the app, try:
  /events                               upcoming and past events
  /events?eventId=demo-event-hike       highlight and scroll to one event
  /events?eventId=demo-event-deleted    the message for a deleted event
Remove them with: npm run seed:demo-events -- --remove`);
  }
}).catch((error: unknown) => {
  console.error(`Failed: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
});
