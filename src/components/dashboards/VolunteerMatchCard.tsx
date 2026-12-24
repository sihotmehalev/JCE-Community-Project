import { useEffect, useMemo, useState } from "react";
import {
  collection,
  onSnapshot,
  orderBy,
  query,
  where,
} from "firebase/firestore";
import { Plus, User } from "lucide-react";
import { db } from "../../config/firebaseConfig";
import  Button  from "../ui/Button";
import ChatButton from "../ui/ChatButton";
import {
  fetchRequesterAdminConfig,
} from "../../api/volunteerDashboardApi";
import { reportListenerError } from "../../utils/firebaseErrors";
import { getShareableProfileFields } from "../../utils/requesterDashboardUtils";
import { VolunteerSessionModal } from "./VolunteerSessionModal";
import VolunteerSessionScheduler from "./VolunteerSessionScheduler";
import type {
  SharedProfileConfig,
} from "../../types/requesterDashboard.types";
import type {
  ScheduleVolunteerSession,
  VolunteerDashboardMatch,
  VolunteerDashboardSession,
} from "../../types/volunteerDashboard.types";

interface VolunteerMatchCardProps {
  match: VolunteerDashboardMatch;
  onOpenChat: (matchId: string) => void;
  onCloseChat: () => void;
  activeMatchId: string | null;
  handleScheduleSession: ScheduleVolunteerSession;
}

function getSessionDate(value: unknown): Date | null {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }
  if (
    typeof value === "object" &&
    value !== null &&
    "toDate" in value &&
    typeof value.toDate === "function"
  ) {
    const date = value.toDate();
    return date instanceof Date && !Number.isNaN(date.getTime()) ? date : null;
  }
  return null;
}

function toVolunteerSession(
  id: string,
  data: Record<string, unknown>,
): VolunteerDashboardSession | null {
  const scheduledTime = getSessionDate(data.scheduledTime);
  if (!scheduledTime) return null;

  return {
    id,
    ...data,
    scheduledTime,
    status: typeof data.status === "string" ? data.status : undefined,
    durationMinutes:
      typeof data.durationMinutes === "number" ? data.durationMinutes : undefined,
    location: typeof data.location === "string" ? data.location : undefined,
    notes: typeof data.notes === "string" ? data.notes : undefined,
    sessionSummary:
      typeof data.sessionSummary === "string" ? data.sessionSummary : undefined,
  };
}

export default function VolunteerMatchCard({
  match,
  onOpenChat,
  onCloseChat,
  activeMatchId,
  handleScheduleSession,
}: VolunteerMatchCardProps) {
  const [sessions, setSessions] = useState<VolunteerDashboardSession[]>([]);
  const [sessionsError, setSessionsError] = useState<string | null>(null);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [showUpcomingSessionsModal, setShowUpcomingSessionsModal] = useState(false);
  const [showPastSessionsModal, setShowPastSessionsModal] = useState(false);
  const [showCompletedSessionsModal, setShowCompletedSessionsModal] = useState(false);
  const [requesterAdminConfig, setRequesterAdminConfig] =
    useState<SharedProfileConfig | null>(null);

  useEffect(() => {
    const sessionsQuery = query(
      collection(db, "Sessions"),
      where("matchId", "==", match.id),
      orderBy("scheduledTime", "asc"),
    );
    return onSnapshot(
      sessionsQuery,
      (snapshot) => {
        setSessions(snapshot.docs.flatMap((sessionDoc) => {
          const session = toVolunteerSession(sessionDoc.id, sessionDoc.data());
          return session ? [session] : [];
        }));
        setSessionsError(null);
      },
      (error) => {
        // A cancelled match revokes access just before this card is removed.
        if (!reportListenerError("Error listening to volunteer sessions:", error)) {
          setSessionsError("שגיאה בטעינת המפגשים");
        }
      },
    );
  }, [match.id]);

  useEffect(() => {
    let active = true;
    void fetchRequesterAdminConfig()
      .then((config) => {
        if (active) setRequesterAdminConfig(config);
      })
      .catch((error: unknown) => {
        console.error(
          "[MatchCard - VolunteerDashboard] Error fetching requester admin config:",
          error,
        );
        if (active) setRequesterAdminConfig({ customFields: [] });
      });
    return () => {
      active = false;
    };
  }, [match.requesterId]);

  const { upcomingSessions, pastSessions, completedSessions } = useMemo(() => {
    const now = new Date();
    return sessions.reduce<{
      upcomingSessions: VolunteerDashboardSession[];
      pastSessions: VolunteerDashboardSession[];
      completedSessions: VolunteerDashboardSession[];
    }>((result, session) => {
      if (session.status === "completed") result.completedSessions.push(session);
      else if (session.scheduledTime > now) result.upcomingSessions.push(session);
      else result.pastSessions.push(session);
      return result;
    }, {
      upcomingSessions: [],
      pastSessions: [],
      completedSessions: [],
    });
  }, [sessions]);

  const shareableFields = getShareableProfileFields(
    match.requester,
    requesterAdminConfig,
  ).filter((field) => field.value !== "—");
  const isChatOpen = activeMatchId === match.id;

  return (
    <div className="rounded-lg border border-orange-100 bg-orange-100 p-4">
      <div className="mb-4 flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-orange-200">
            <User className="h-6 w-6 text-orange-600" />
          </div>
          <div>
            <h3 className="mb-1 text-xl font-bold text-orange-900">
              {match.requester.fullName || "פונה ללא שם"}
            </h3>
            <div className="flex flex-wrap items-center gap-4 text-sm text-orange-700">
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-orange-400" />
                גיל: {match.requester.age ?? "—"}
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-orange-400" />
                מגדר: {match.requester.gender ?? "—"}
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-orange-400" />
                טלפון: {match.requester.phone ?? "—"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {shareableFields.length > 0 && (
        <div className="mt-4 border-t border-orange-200 pt-4">
          <h4 className="mb-2 text-md font-semibold text-orange-800">
            מידע נוסף מהפונה:
          </h4>
          <div className="space-y-1 text-sm">
            {shareableFields.map((field) => (
              <p key={field.key} className="text-orange-700">
                <strong className="text-orange-800">{field.label}:</strong>{" "}
                {field.value}
              </p>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <ChatButton
          conversationId={match.id}
          onClick={isChatOpen ? onCloseChat : () => onOpenChat(match.id)}
          currentUserId={match.volunteerId}
          otherUserId={match.requesterId}
          className="flex items-center gap-2"
        >
          {isChatOpen ? "סגור שיחה" : "💬 פתח שיחה"}
        </ChatButton>
        <Button
          type="button"
          variant="outline"
          onClick={() => setShowScheduleModal(true)}
          className="flex items-center gap-2"
        >
          <Plus className="h-4 w-4" />
          קבע מפגש
        </Button>
        {upcomingSessions.length > 0 && (
          <Button
            type="button"
            variant="outline"
            onClick={() => setShowUpcomingSessionsModal(true)}
            className="flex items-center gap-2"
          >
            מפגשים מתוכננים ({upcomingSessions.length})
          </Button>
        )}
        {pastSessions.length > 0 && (
          <Button
            type="button"
            variant="outline"
            onClick={() => setShowPastSessionsModal(true)}
            className="flex items-center gap-2 border-orange-500 text-orange-600 hover:bg-orange-50"
          >
            מפגשים להשלמה ({pastSessions.length})
          </Button>
        )}
        {completedSessions.length > 0 && (
          <Button
            type="button"
            variant="outline"
            onClick={() => setShowCompletedSessionsModal(true)}
            className="flex items-center gap-2"
          >
            מפגשים שהושלמו ({completedSessions.length})
          </Button>
        )}
      </div>
      {sessionsError && (
        <p role="alert" className="mt-3 text-sm text-red-600">
          {sessionsError}
        </p>
      )}

      {showScheduleModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <VolunteerSessionScheduler
            match={match}
            onClose={() => setShowScheduleModal(false)}
            handleScheduleSession={handleScheduleSession}
          />
        </div>
      )}
      {showUpcomingSessionsModal && (
        <VolunteerSessionModal
          title="מפגשים מתוכננים"
          sessions={upcomingSessions}
          onClose={() => setShowUpcomingSessionsModal(false)}
          partnerName={match.requester.fullName}
        />
      )}
      {showPastSessionsModal && (
        <VolunteerSessionModal
          title="מפגשים להשלמה"
          sessions={pastSessions}
          onClose={() => setShowPastSessionsModal(false)}
          showCompletionButton
          partnerName={match.requester.fullName}
        />
      )}
      {showCompletedSessionsModal && (
        <VolunteerSessionModal
          title="מפגשים שהושלמו"
          sessions={completedSessions}
          onClose={() => setShowCompletedSessionsModal(false)}
          readOnly
          partnerName={match.requester.fullName}
        />
      )}
    </div>
  );
}
