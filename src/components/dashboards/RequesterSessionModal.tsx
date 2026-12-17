import { X } from "lucide-react";
import type { DashboardSession } from "../../types/requesterDashboard.types";

interface RequesterSessionModalProps {
  title: string;
  sessions: readonly DashboardSession[];
  onClose: () => void;
  readOnly?: boolean;
  partnerName?: string;
}

function formatCalendarDate(date: Date): string {
  return date.toISOString().replace(/[-:]|\.\d{3}/g, "");
}

function getLocationLabel(location: string | undefined): string {
  if (location === "video") return "שיחת וידאו";
  if (location === "phone") return "שיחת טלפון";
  if (location === "in_person") return "פגישה פיזית";
  return "";
}

function generateGoogleCalendarLink(session: DashboardSession, partnerName: string): string {
  const startTime = new Date(session.scheduledTime);
  const endTime = new Date(startTime.getTime() + (session.durationMinutes ?? 0) * 60_000);
  const title = encodeURIComponent(`מפגש תמיכה עם ${partnerName}`);
  const dates = `${formatCalendarDate(startTime)}/${formatCalendarDate(endTime)}`;
  const details = encodeURIComponent(session.notes || "מפגש תמיכה שנקבע דרך המערכת");
  const location = encodeURIComponent(getLocationLabel(session.location));

  return `https://www.google.com/calendar/render?action=TEMPLATE&text=${title}`
    + `&dates=${dates}&details=${details}&location=${location}&sf=true&output=xml`;
}

export default function RequesterSessionModal({
  title,
  sessions,
  onClose,
  readOnly = false,
  partnerName = "",
}: RequesterSessionModalProps) {
  const now = new Date();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div role="dialog" aria-modal="true" aria-label={title} className="w-full max-w-md rounded-lg border border-orange-200 bg-white p-4">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-orange-800">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="סגור חלון מפגשים"
            className="text-orange-400 hover:text-orange-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {sessions.length === 0 ? (
          <p className="py-4 text-center text-orange-500">אין מפגשים זמינים להצגה.</p>
        ) : (
          <div className="max-h-[60vh] space-y-4 overflow-y-auto pr-2">
            {sessions.map(session => (
              <div
                key={session.id}
                className={`rounded-md p-3 text-sm transition-colors ${
                  session.status === "completed"
                    ? "border border-green-100 bg-green-50"
                    : "border border-orange-100 bg-orange-50"
                }`}
              >
                <div className="flex items-center justify-between font-medium text-orange-800">
                  <span>{new Date(session.scheduledTime).toLocaleString("he-IL", {
                    weekday: "long",
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}</span>
                  {session.status === "completed" && (
                    <span className="rounded-full bg-green-100 px-2 py-1 text-xs text-green-600">
                      הושלם
                    </span>
                  )}
                </div>

                <div className="mt-1 text-orange-600">
                  {session.location === "video" ? "🎥" : session.location === "phone" ? "📱" : "🤝"}
                  {" • "}{session.durationMinutes ?? 0} דקות
                </div>
                {session.notes && (
                  <div className="mt-2 rounded bg-white/50 p-2 text-orange-500">
                    <strong>הערות:</strong> {session.notes}
                  </div>
                )}
                {session.status === "completed" && session.sessionSummary && (
                  <div className="mt-2 rounded border border-orange-100 bg-white/80 p-2 text-gray-600">
                    <strong>סיכום המפגש:</strong> {session.sessionSummary}
                  </div>
                )}
                {!readOnly && session.scheduledTime > now && (
                  <a
                    href={generateGoogleCalendarLink(session, partnerName)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-flex h-9 items-center justify-center rounded-md border border-orange-200 bg-orange-50 px-4 py-2 text-sm font-medium text-orange-700 transition-colors hover:bg-orange-100 hover:text-orange-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-950 focus-visible:ring-offset-2"
                  >
                    🗓️ הוסף ליומן גוגל
                  </a>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
