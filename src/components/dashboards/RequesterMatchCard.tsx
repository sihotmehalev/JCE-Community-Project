import { useEffect, useMemo, useState } from "react";
import {
  collection,
  onSnapshot,
  orderBy,
  query,
  where,
} from "firebase/firestore";
import { User } from "lucide-react";
import { db } from "../../config/firebaseConfig";
import Button  from "../ui/Button";
import ChatButton from "../ui/ChatButton";
import { fetchVolunteerFormConfig } from "../../api/requesterDashboardApi";
import { reportListenerError } from "../../utils/firebaseErrors";
import { getShareableProfileFields } from "../../utils/requesterDashboardUtils";
import RequesterSessionModal from "./RequesterSessionModal";
import type {
  DashboardMatch,
  DashboardSession,
  SharedProfileConfig,
} from "../../types/requesterDashboard.types";

interface RequesterMatchCardProps {
  match: DashboardMatch;
  onOpenChat: (matchId: string) => void;
  onCloseChat: () => void;
  activeMatchId: string | null;
}

function toDashboardSession(id: string, data: Record<string, unknown>): DashboardSession | null {
  const timestamp = data.scheduledTime;
  const scheduledTime = timestamp instanceof Date
    ? timestamp
    : typeof timestamp === "object" && timestamp !== null && "toDate" in timestamp
      && typeof timestamp.toDate === "function"
      ? timestamp.toDate()
      : null;
  if (!scheduledTime || Number.isNaN(scheduledTime.getTime())) return null;

  return {
    id,
    ...data,
    scheduledTime,
    status: typeof data.status === "string" ? data.status : undefined,
    durationMinutes: typeof data.durationMinutes === "number" ? data.durationMinutes : undefined,
    location: typeof data.location === "string" ? data.location : undefined,
    notes: typeof data.notes === "string" ? data.notes : undefined,
    sessionSummary: typeof data.sessionSummary === "string" ? data.sessionSummary : undefined,
  };
}

export default function RequesterMatchCard({
  match,
  onOpenChat,
  onCloseChat,
  activeMatchId,
}: RequesterMatchCardProps) {
  const [sessions, setSessions] = useState<DashboardSession[]>([]);
  const [showUpcoming, setShowUpcoming] = useState(false);
  const [showPast, setShowPast] = useState(false);
  const [showCompleted, setShowCompleted] = useState(false);
  const [volunteerAdminConfig, setVolunteerAdminConfig] =
    useState<SharedProfileConfig | null>(null);

  useEffect(() => {
    const sessionsQuery = query(
      collection(db, "Sessions"),
      where("matchId", "==", match.id),
      orderBy("scheduledTime", "asc"),
    );
    return onSnapshot(sessionsQuery, snapshot => {
      setSessions(snapshot.docs.flatMap(sessionDoc => {
        const session = toDashboardSession(sessionDoc.id, sessionDoc.data());
        return session ? [session] : [];
      }));
    }, error => reportListenerError("Error listening to requester sessions:", error));
  }, [match.id]);

  useEffect(() => {
    let active = true;
    void fetchVolunteerFormConfig().then(config => {
      if (active) setVolunteerAdminConfig(config);
    }).catch(error => {
      console.error("[MatchCard - RequesterDashboard] Error fetching volunteer admin config:", error);
      if (active) setVolunteerAdminConfig({ customFields: [] });
    });
    return () => {
      active = false;
    };
  }, [match.volunteerId]);

  const { upcomingSessions, pastSessions, completedSessions } = useMemo(() => {
    const now = new Date();
    return sessions.reduce<{
      upcomingSessions: DashboardSession[];
      pastSessions: DashboardSession[];
      completedSessions: DashboardSession[];
    }>((result, session) => {
      if (session.status === "completed") result.completedSessions.push(session);
      else if (session.scheduledTime > now) result.upcomingSessions.push(session);
      else result.pastSessions.push(session);
      return result;
    }, { upcomingSessions: [], pastSessions: [], completedSessions: [] });
  }, [sessions]);

  const shareableFields = getShareableProfileFields(match.volunteer, volunteerAdminConfig);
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
              {match.volunteer.fullName || "מתנדב/ת ללא שם"}
            </h3>
            <div className="flex flex-wrap items-center gap-4 text-sm text-orange-700">
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-orange-400" />
                גיל: {match.volunteer.age ?? "—"}
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-orange-400" />
                מגדר: {match.volunteer.gender ?? "—"}
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-orange-400" />
                טלפון: {match.volunteer.phone ?? "—"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {shareableFields.length > 0 && (
        <div className="mt-4 border-t border-orange-200 pt-4">
          <h4 className="mb-2 text-md font-semibold text-orange-800">מידע נוסף מהמתנדב:</h4>
          <div className="space-y-1 text-sm">
            {shareableFields.map(field => (
              <p key={field.key} className="text-orange-700">
                <strong className="text-orange-800">{field.label}:</strong> {field.value}
              </p>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <ChatButton
          conversationId={match.id}
          onClick={isChatOpen ? onCloseChat : () => onOpenChat(match.id)}
          currentUserId={match.requesterId ?? ""}
          otherUserId={match.volunteerId ?? ""}
          variant="default"
          className="flex items-center gap-2"
        >
          {isChatOpen ? "סגור שיחה" : "💬 פתח שיחה"}
        </ChatButton>
        {upcomingSessions.length > 0 && (
          <Button type="button" variant="outline" onClick={() => setShowUpcoming(true)} className="flex items-center gap-2">
            מפגשים מתוכננים ({upcomingSessions.length})
          </Button>
        )}
        {pastSessions.length > 0 && (
          <Button type="button" variant="outline" onClick={() => setShowPast(true)} className="flex items-center gap-2">
            מפגשים שהסתיימו ({pastSessions.length})
          </Button>
        )}
        {completedSessions.length > 0 && (
          <Button type="button" variant="outline" onClick={() => setShowCompleted(true)} className="flex items-center gap-2">
            מפגשים שהושלמו ({completedSessions.length})
          </Button>
        )}
      </div>

      {showUpcoming && (
        <RequesterSessionModal
          title="מפגשים מתוכננים"
          sessions={upcomingSessions}
          onClose={() => setShowUpcoming(false)}
          partnerName={match.volunteer.fullName}
        />
      )}
      {showPast && (
        <RequesterSessionModal
          title="מפגשים שהסתיימו"
          sessions={pastSessions}
          onClose={() => setShowPast(false)}
          readOnly
          partnerName={match.volunteer.fullName}
        />
      )}
      {showCompleted && (
        <RequesterSessionModal
          title="מפגשים שהושלמו"
          sessions={completedSessions}
          onClose={() => setShowCompleted(false)}
          readOnly
          partnerName={match.volunteer.fullName}
        />
      )}
    </div>
  );
}
