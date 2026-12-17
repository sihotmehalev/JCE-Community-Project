import Button from "../../ui/Button";
import Card from "../../ui/card";
import CardContent from "../../ui/CardContent";
import CustomAlert from "../../ui/CustomAlert";
import HoverCard from "../../ui/HoverCard";
import CancelMatchModal from "../../ui/CancelMatchModal";
import ApprovalPagination from "./ApprovalPagination";
import SessionSummaryModal from "./SessionSummaryModal";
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
          <h3 className="font-semibold mb-4 text-orange-700">פיקוח התאמות פעילות</h3>
          {supervision.showSessions ? (
            <div className="space-y-4">
              <Button onClick={supervision.closeSessions}>חזור לרשימת ההתאמות</Button>
              <h4 className="text-xl font-semibold text-orange-800">פירוט פגישות עבור התאמה</h4>
              {supervision.loadingSessions ? (
                <p role="status">טוען פגישות...</p>
              ) : supervision.sessionError ? (
                <p role="alert" className="text-red-600">{supervision.sessionError}</p>
              ) : supervision.sessions.length === 0 ? (
                <p className="text-orange-600/80">אין פגישות זמינות עבור התאמה זו.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm border-collapse">
                    <thead>
                      <tr className="bg-orange-50">
                        <th className="border border-orange-100 p-2 text-orange-800">תאריך ושעה</th>
                        <th className="border border-orange-100 p-2 text-orange-800">סטטוס</th>
                        <th className="border border-orange-100 p-2 text-orange-800">משך (דקות)</th>
                        <th className="border border-orange-100 p-2 text-orange-800">מיקום</th>
                        <th className="border border-orange-100 p-2 text-orange-800">הערה</th>
                        <th className="border border-orange-100 p-2 text-orange-800">סיכום</th>
                      </tr>
                    </thead>
                    <tbody>
                      {supervision.sessions.map(session => (
                        <tr key={session.id} className="hover:bg-orange-50/50">
                          <td className="border border-orange-100 p-2 text-orange-700">
                            {session.scheduledTime?.toDate().toLocaleString() ?? "N/A"}
                          </td>
                          <td className="border border-orange-100 p-2 text-orange-700">
                            {session.status ? String(session.status) : "N/A"}
                          </td>
                          <td className="border border-orange-100 p-2 text-orange-700">
                            {session.durationMinutes ? String(session.durationMinutes) : "N/A"}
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
                              onClick={() => supervision.openSessionSummary(session.sessionSummary)}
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
                page={supervision.sessionPage}
                pageCount={supervision.sessionPageCount}
                onPageChange={supervision.setSessionPage}
              />
            </div>
          ) : (
            <>
              <div className="mb-4">
                <input
                  type="text"
                  aria-label="חיפוש התאמה לפי שם פונה או מתנדב"
                  placeholder="חיפוש התאמה לפי שם פונה/מתנדב..."
                  value={supervision.search}
                  onChange={event => supervision.setSearch(event.target.value)}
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
                          <button onClick={() => supervision.handleSort("requesterInfo.fullName")}>
                            פונה{supervision.sortColumn === "requesterInfo.fullName" && (supervision.sortOrder === "asc" ? " ▲" : " ▼")}
                          </button>
                        </th>
                        <th className="border border-orange-100 p-2 text-orange-800">
                          <button onClick={() => supervision.handleSort("volunteerInfo.fullName")}>
                            מתנדב{supervision.sortColumn === "volunteerInfo.fullName" && (supervision.sortOrder === "asc" ? " ▲" : " ▼")}
                          </button>
                        </th>
                        <th className="border border-orange-100 p-2 text-orange-800">פגישות</th>
                        <th className="border border-orange-100 p-2 text-orange-800">ביטול התאמה</th>
                      </tr>
                    </thead>
                    <tbody>
                      {supervision.pageMatches.map(match => (
                        <tr key={match.id} className="hover:bg-orange-50/50">
                          <td className="border p-2 font-bold underline text-orange-700">
                            {match.requesterInfo ? (
                              <HoverCard user={match.requesterInfo} adminConfig={requesterFormConfig}>
                                {match.requesterInfo.fullName || "N/A"}
                              </HoverCard>
                            ) : "N/A"}
                          </td>
                          <td className="border p-2 font-bold underline text-orange-700">
                            {match.volunteerInfo ? (
                              <HoverCard user={match.volunteerInfo} adminConfig={volunteerFormConfig}>
                                {match.volunteerInfo.fullName || "N/A"}
                              </HoverCard>
                            ) : "N/A"}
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
                              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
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
