import type {
  SharedProfileConfig,
} from "../types/requesterDashboard.types";
import type {
  VolunteerDashboardSession,
  VolunteerSessionGroups,
} from "../types/volunteerDashboard.types";

export function formatVolunteerList(value: unknown): string {
  if (!value) return "—";
  if (Array.isArray(value)) {
    return value.filter((item) => item !== "אחר").join(", ");
  }
  return String(value);
}

export function parseSharedProfileConfig(value: unknown): SharedProfileConfig {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return { customFields: [] };
  }

  if (!("customFields" in value)) return { customFields: [] };
  const customFields = value.customFields;
  if (!Array.isArray(customFields)) return { customFields: [] };

  return {
    customFields: customFields.flatMap((field) => {
      if (
        typeof field !== "object" ||
        field === null ||
        !("name" in field) ||
        typeof field.name !== "string" ||
        !("label" in field) ||
        typeof field.label !== "string"
      ) {
        return [];
      }

      return [{
        name: field.name,
        label: field.label,
        shareWithPartner:
          "shareWithPartner" in field &&
          field.shareWithPartner === true,
      }];
    }),
  };
}

export function groupVolunteerSessions(
  sessions: readonly VolunteerDashboardSession[],
  now: Date = new Date(),
): VolunteerSessionGroups {
  return sessions.reduce<VolunteerSessionGroups>(
    (groups, session) => {
      if (session.status === "completed") {
        groups.completedSessions.push(session);
      } else if (session.scheduledTime > now) {
        groups.upcomingSessions.push(session);
      } else {
        groups.pastSessions.push(session);
      }
      return groups;
    },
    {
      upcomingSessions: [],
      pastSessions: [],
      completedSessions: [],
    },
  );
}

export function formatVolunteerSessionTime(
  value: Date | string | null | undefined,
): string {
  if (!value) return "—";
  return new Date(value).toLocaleString("he-IL", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function buildVolunteerGoogleCalendarLink(
  session: VolunteerDashboardSession,
  partnerName: string | undefined,
): string {
  const startTime = new Date(session.scheduledTime);
  const endTime = new Date(
    startTime.getTime() + (session.durationMinutes ?? 0) * 60 * 1000,
  );
  const formatDateTime = (date: Date): string =>
    date.toISOString().replace(/[-:]|\.\d{3}/g, "");
  const title = encodeURIComponent(`מפגש תמיכה עם ${partnerName}`);
  const dates = `${formatDateTime(startTime)}/${formatDateTime(endTime)}`;
  const details = encodeURIComponent(
    session.notes || "מפגש תמיכה שנקבע דרך המערכת",
  );
  let location = "";
  if (session.location === "video") location = encodeURIComponent("שיחת וידאו");
  if (session.location === "phone") location = encodeURIComponent("שיחת טלפון");
  if (session.location === "in_person") {
    location = encodeURIComponent("פגישה פיזית");
  }

  return (
    "https://www.google.com/calendar/render?action=TEMPLATE" +
    `&text=${title}` +
    `&dates=${dates}` +
    `&details=${details}` +
    `&location=${location}` +
    "&sf=true" +
    "&output=xml"
  );
}

export function getVolunteerSessionStatusClass(
  session: VolunteerDashboardSession,
  now: Date = new Date(),
): string {
  if (session.status === "completed") {
    return "bg-green-50 border-green-100";
  }
  if (session.scheduledTime < now && session.status !== "completed") {
    return "bg-orange-100 border-orange-200";
  }
  return "bg-orange-50 border-orange-100";
}

export function getVolunteerSessionLocationIcon(
  location: string | undefined,
): string {
  switch (location) {
    case "video":
      return "🎥";
    case "phone":
      return "📱";
    case "in_person":
      return "🤝";
    default:
      return "📅";
  }
}
