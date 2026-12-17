import { useState } from "react";
import { X } from "lucide-react";
import Button from "../ui/Button";
import {
  buildVolunteerGoogleCalendarLink,
  formatVolunteerSessionTime,
  getVolunteerSessionLocationIcon,
  getVolunteerSessionStatusClass,
} from "../../utils/volunteerDashboardUtils";
import VolunteerSessionCompletionModal from "./VolunteerSessionCompletionModal";
import type { VolunteerDashboardSession } from "../../types/volunteerDashboard.types";

interface VolunteerSessionModalProps {
  title: string;
  sessions: readonly VolunteerDashboardSession[];
  onClose: () => void;
  showCompletionButton?: boolean;
  readOnly?: boolean;
  partnerName?: string;
}

export function VolunteerSessionModal({
  title,
  sessions,
  onClose,
  showCompletionButton = false,
  readOnly = false,
  partnerName,
}: VolunteerSessionModalProps) {
  const [sessionToComplete, setSessionToComplete] =
    useState<VolunteerDashboardSession | null>(null);
  const now = new Date();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="w-full max-w-md rounded-lg border border-orange-200 bg-white p-4"
      >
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
          <p className="py-4 text-center text-orange-500">
            אין מפגשים זמינים להצגה.
          </p>
        ) : (
          <div className="max-h-[60vh] space-y-4 overflow-y-auto pr-2">
            {sessions.map((session) => (
              <div
                key={session.id}
                className={`rounded-md p-3 text-sm transition-colors ${getVolunteerSessionStatusClass(session, now)}`}
              >
                <div className="flex items-center justify-between font-medium text-orange-800">
                  <span>{formatVolunteerSessionTime(session.scheduledTime)}</span>
                  {session.status === "completed" && (
                    <span className="rounded-full bg-green-100 px-2 py-1 text-xs text-green-600">
                      הושלם
                    </span>
                  )}
                </div>

                <div className="mt-1 text-orange-600">
                  {getVolunteerSessionLocationIcon(session.location)}{" "}
                  {session.location === "video"
                    ? "שיחת וידאו"
                    : session.location === "phone"
                      ? "שיחת טלפון"
                      : "פגישה פיזית"}
                  {" • "}{session.durationMinutes ?? 0} דקות
                </div>

                {session.notes && (
                  <div className="mt-2 rounded bg-white/50 p-2 text-orange-500">
                    <strong>הערות:</strong> {session.notes}
                  </div>
                )}
                {session.sessionSummary && (
                  <div className="mt-2 rounded bg-white/50 p-2 text-orange-500">
                    <strong>סיכום:</strong> {session.sessionSummary}
                  </div>
                )}

                {!readOnly && session.scheduledTime > now && (
                  <a
                    href={buildVolunteerGoogleCalendarLink(session, partnerName)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-flex h-9 items-center justify-center rounded-md border border-orange-200 bg-orange-50 px-4 py-2 text-sm font-medium text-orange-700 transition-colors hover:bg-orange-100 hover:text-orange-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-950 focus-visible:ring-offset-2"
                  >
                    🗓️ הוסף ליומן גוגל
                  </a>
                )}

                {showCompletionButton &&
                  session.scheduledTime < now &&
                  session.status !== "completed" && (
                    <div className="mt-2">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setSessionToComplete(session)}
                        className="w-full border-orange-400 text-orange-600 hover:bg-orange-50"
                      >
                        סמן כהושלם והוסף סיכום
                      </Button>
                    </div>
                  )}
              </div>
            ))}
          </div>
        )}

        {sessionToComplete && (
          <VolunteerSessionCompletionModal
            session={sessionToComplete}
            onClose={() => setSessionToComplete(null)}
            onSubmit={() => setSessionToComplete(null)}
          />
        )}
      </div>
    </div>
  );
}
