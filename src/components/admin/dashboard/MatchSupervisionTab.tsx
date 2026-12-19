import Button from "../../ui/Button";
import Card from "../../ui/card";
import CardContent from "../../ui/CardContent";
import CustomAlert from "../../ui/CustomAlert";
import HoverCard from "../../ui/HoverCard";

import ApprovalPagination from "./ApprovalPagination";

import { useMatchSupervision } from "../../../hooks/useMatchSupervision";

import type { AdminFormConfig, AdminRecord } from "../../../types/admin.types";

interface MatchSupervisionTabProps {
  matches: readonly AdminRecord[];
  requesterFormConfig: AdminFormConfig;
  volunteerFormConfig: AdminFormConfig;
}

export default function MatchSupervisionTab({
  matches,
  requesterFormConfig,
  volunteerFormConfig,
}: MatchSupervisionTabProps) {
  const supervision = useMatchSupervision(matches);

  return (
    <>
      <Card>
        <CardContent>
          <h3 className="font-semibold mb-4 text-orange-700">
            פיקוח התאמות פעילות
          </h3>
          {supervision.showSessions ? (
            <ShowSessionsComponent supervision={supervision} />
          ) : (
            <RegulerSession
              supervision={supervision}
              volunteerFormConfig={volunteerFormConfig}
              requesterFormConfig={requesterFormConfig}
              matches={matches}
            />
          )}
        </CardContent>
      </Card>
      <CancelMatchModal
        isOpen={supervision.showCancelModal}
        onClose={supervision.closeCancelModal}
        match={supervision.selectedMatch}
        isConfirming={supervision.canceling}
        onConfirm={() => void supervision.confirmCancelMatch()}
      />
      <CustomAlert
        message={supervision.cancelAlert?.message}
        onClose={supervision.clearCancelAlert}
        type={supervision.cancelAlert?.type}
      />
      <SessionSummaryModal
        summary={supervision.selectedSummary}
        onClose={supervision.closeSessionSummary}
      />
    </>
  );
}

interface ShowSessionsComponentProps {
  supervision: ReturnType<typeof useMatchSupervision>;
}

const ShowSessionsComponent = ({ supervision }: ShowSessionsComponentProps) => {
  const tableHeaders = [
    "תאריך ושעה",
    "סטטוס",
    "משך (דקות)",
    "מיקום",
    "הערה",
    "סיכום",
  ];

  const {
    closeSessions,
    loadingSessions,
    sessionError,
    sessions,
    openSessionSummary,
    sessionPage,
    sessionPageCount,
    setSessionPage,
  } = supervision;

  return (
    <div className="space-y-4">
      <Button onClick={closeSessions}>חזור לרשימת ההתאמות</Button>
      <h4 className="text-xl font-semibold text-orange-800">
        פירוט פגישות עבור התאמה
      </h4>
      {loadingSessions ? (
        <p role="status">טוען פגישות...</p>
      ) : sessionError ? (
        <p role="alert" className="text-red-600">
          {sessionError}
        </p>
      ) : sessions.length === 0 ? (
        <p className="text-orange-600/80">אין פגישות זמינות עבור התאמה זו.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr>
                {tableHeaders.map((header) => (
                  <th
                    key={header}
                    className="border border-orange-100 p-2 text-orange-800"
                  >
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sessions.map((session) => (
                <tr key={session.id} className="hover:bg-orange-50/50">
                  <td className="border border-orange-100 p-2 text-orange-700">
                    {session.scheduledTime?.toDate().toLocaleString() ?? "N/A"}
                  </td>
                  <td className="border border-orange-100 p-2 text-orange-700">
                    {session.status ? String(session.status) : "N/A"}
                  </td>
                  <td className="border border-orange-100 p-2 text-orange-700">
                    {session.durationMinutes
                      ? String(session.durationMinutes)
                      : "N/A"}
                  </td>
                  <td className="border border-orange-100 p-2 text-orange-700">
                    {session.location ? String(session.location) : "N/A"}
                  </td>
                  <td className="border border-orange-100 p-2 text-orange-700">
                    {session.notes ? String(session.notes) : "N/A"}
                  </td>
                  <td className="border border-orange-100 p-2 text-orange-700">
                    <Button
                      variant="ghost"
                      disabled={!session.sessionSummary}
                      onClick={() => openSessionSummary(session.sessionSummary)}
                    >
                      צפייה
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <ApprovalPagination
        page={sessionPage}
        pageCount={sessionPageCount}
        onPageChange={setSessionPage}
      />
    </div>
  );
};

interface RegulerSessionProps extends MatchSupervisionTabProps {
  supervision: ReturnType<typeof useMatchSupervision>;
}

const RegulerSession = ({
  supervision,
  matches,
  requesterFormConfig,
  volunteerFormConfig,
}: RegulerSessionProps) => {
  return (
    <>
      <div className="mb-4">
        <input
          type="text"
          aria-label="חיפוש התאמה לפי שם פונה או מתנדב"
          placeholder="חיפוש התאמה לפי שם פונה/מתנדב..."
          value={supervision.search}
          onChange={(event) => supervision.setSearch(event.target.value)}
          className="border rounded px-3 py-2 w-full"
        />
      </div>
      {matches.length === 0 ? (
        <p className="text-orange-600/80">אין התאמות פעילות.</p>
      ) : supervision.matches.length === 0 ? (
        <p className="text-orange-600/80">אין התאמות התואמות לחיפוש.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-orange-50">
                <th className="border border-orange-100 p-2 text-orange-800">
                  <button
                    onClick={() =>
                      supervision.handleSort("requesterInfo.fullName")
                    }
                  >
                    פונה
                    {supervision.sortColumn === "requesterInfo.fullName" &&
                      (supervision.sortOrder === "asc" ? " ▲" : " ▼")}
                  </button>
                </th>
                <th className="border border-orange-100 p-2 text-orange-800">
                  <button
                    onClick={() =>
                      supervision.handleSort("volunteerInfo.fullName")
                    }
                  >
                    מתנדב
                    {supervision.sortColumn === "volunteerInfo.fullName" &&
                      (supervision.sortOrder === "asc" ? " ▲" : " ▼")}
                  </button>
                </th>
                <th className="border border-orange-100 p-2 text-orange-800">
                  פגישות
                </th>
                <th className="border border-orange-100 p-2 text-orange-800">
                  ביטול התאמה
                </th>
              </tr>
            </thead>
            <tbody>
              {supervision.pageMatches.map((match) => (
                <tr key={match.id} className="hover:bg-orange-50/50">
                  <td className="border p-2 font-bold underline text-orange-700">
                    {match.requesterInfo ? (
                      <HoverCard
                        user={match.requesterInfo}
                        adminConfig={requesterFormConfig}
                      >
                        {match.requesterInfo.fullName || "N/A"}
                      </HoverCard>
                    ) : (
                      "N/A"
                    )}
                  </td>
                  <td className="border p-2 font-bold underline text-orange-700">
                    {match.volunteerInfo ? (
                      <HoverCard
                        user={match.volunteerInfo}
                        adminConfig={volunteerFormConfig}
                      >
                        {match.volunteerInfo.fullName || "N/A"}
                      </HoverCard>
                    ) : (
                      "N/A"
                    )}
                  </td>
                  <td className="border border-orange-100 p-2 text-center">
                    <Button
                      variant="ghost"
                      aria-label={`צפייה בפגישות עבור ${match.requesterInfo?.fullName ?? match.id}`}
                      onClick={() => supervision.openSessions(match.id)}
                    >
                      צפייה
                    </Button>
                  </td>
                  <td className="border border-orange-100 p-2 text-center">
                    <Button
                      variant="ghost"
                      aria-label={`ביטול התאמה עם ${match.requesterInfo?.fullName ?? match.id}`}
                      className="p-2 rounded-full text-red-600 hover:text-white hover:bg-red-600 focus:outline-none transition-colors duration-200 flex items-center justify-center mx-auto"
                      onClick={() => supervision.openCancelModal(match.id)}
                    >
                      <svg
                        className="h-5 w-5"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="2"
                          d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                        />
                      </svg>
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <ApprovalPagination
        page={supervision.matchPage}
        pageCount={supervision.matchPageCount}
        onPageChange={supervision.setMatchPage}
      />
    </>
  );
};

interface CancelMatchDetails {
  requesterInfo?: { fullName?: string };
  volunteerInfo?: { fullName?: string };
  startDate?: unknown;
}

interface CancelMatchModalProps {
  isOpen: boolean;
  onClose: () => void;
  match: CancelMatchDetails | undefined;
  onConfirm: () => void;
  isConfirming?: boolean;
}

const hasToDate = (value: unknown): value is { toDate: () => Date } => {
  return (
    typeof value === "object" &&
    value !== null &&
    "toDate" in value &&
    typeof value.toDate === "function"
  );
};

const formatDate = (timestamp: unknown): string => {
  if (!timestamp) return "תאריך לא זמין";
  try {
    if (!hasToDate(timestamp)) throw new TypeError("Invalid match date");
    return new Intl.DateTimeFormat("he-IL", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(timestamp.toDate());
  } catch (error) {
    console.error("Error formatting date:", error);
    return "תאריך לא תקין";
  }
};

const CancelMatchModal = ({
  isOpen,
  onClose,
  match,
  onConfirm,
  isConfirming = false,
}: CancelMatchModalProps) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 backdrop-blur-sm bg-black/30 flex items-start justify-center z-50 pt-8"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-xl w-[600px] max-h-[85vh] overflow-hidden shadow-2xl mx-4 relative border border-orange-100 flex flex-col"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="sticky top-0 bg-white py-4 px-6 border-b border-orange-100 flex justify-between items-center z-10">
          <h3 className="text-xl font-semibold text-orange-800">ביטול התאמה</h3>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors rounded-full hover:bg-gray-100 p-1"
            title="סגור"
          >
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          <div className="space-y-4">
            <div className="bg-orange-50 p-4 rounded-lg space-y-3">
              <h4 className="font-medium text-orange-800 text-right">
                פרטי ההתאמה
              </h4>
              <div className="grid grid-cols-2 gap-4 text-right">
                <div>
                  <p className="text-sm text-gray-600">פונה</p>
                  <p className="font-medium">
                    {match?.requesterInfo?.fullName}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">מתנדב</p>
                  <p className="font-medium">
                    {match?.volunteerInfo?.fullName}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">תאריך התאמה</p>
                  <p className="font-medium">{formatDate(match?.startDate)}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">סטטוס נוכחי</p>
                  <p className="font-medium">פעיל</p>
                </div>
              </div>
            </div>

            <div className="bg-red-50 p-4 rounded-lg">
              <p className="text-red-600 text-sm text-right">
                <span className="font-medium">שים לב:</span> ביטול ההתאמה יסיים
                את הקשר בין המתנדב לפונה. פעולה זו אינה ניתנת לביטול.
              </p>
            </div>
          </div>
        </div>

        <div className="sticky bottom-0 bg-white py-4 px-6 border-t border-orange-100">
          <div className="flex justify-end gap-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded transition-colors"
            >
              ביטול
            </button>
            <button
              type="button"
              onClick={onConfirm}
              disabled={isConfirming}
              className="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600 focus:ring-2 focus:ring-red-200 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isConfirming ? "מבטל התאמה..." : "אישור ביטול התאמה"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface SessionSummaryModalProps {
  summary: string | null;
  onClose: () => void;
}

const SessionSummaryModal = ({
  summary,
  onClose,
}: SessionSummaryModalProps) => {
  if (summary === null) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <Card className="w-full max-w-lg bg-white p-6">
        <CardContent>
          <h2 className="text-2xl font-bold mb-4 text-orange-800">
            סיכום פגישה
          </h2>
          <p className="text-gray-700 whitespace-pre-wrap">{summary}</p>
          <div className="flex justify-end mt-6">
            <Button onClick={onClose}>סגור</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
