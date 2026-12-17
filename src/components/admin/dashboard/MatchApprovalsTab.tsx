import { useMemo } from "react";
import Card from "../../ui/card";
import CardContent from "../../ui/CardContent";
import Button from "../../ui/Button";
import CustomAlert from "../../ui/CustomAlert";
import AdminCustomDetails from "./AdminCustomDetails";
import ApprovalPagination from "./ApprovalPagination";
import { approveMatchRequest, declineMatchRequest } from "../../../api/adminApprovalApi";
import { formatAdminValue, getRequesterDisplayName } from "../../../utils/matchingFormat";
import { useApprovalAction } from "../../../hooks/useApprovalAction";
import { usePagination } from "../../../hooks/usePagination";
import type { AdminFormConfig, AdminPerson, AdminRecord } from "../../../types/admin.types";

interface MatchApprovalsTabProps {
  requests: readonly AdminRecord[];
  requesterFormConfig: AdminFormConfig;
  volunteerFormConfig: AdminFormConfig;
  requesters: readonly AdminPerson[];
  volunteers: readonly AdminPerson[];
}

const PAGE_SIZE = 2;

function getCreatedAtMillis(value: unknown): number {
  if (typeof value !== "object" || value === null || !("toDate" in value)) return 0;
  const toDate = value.toDate;
  if (typeof toDate !== "function") return 0;
  const date: unknown = toDate.call(value);
  return date instanceof Date ? date.getTime() : 0;
}

export default function MatchApprovalsTab({
  requests,
  requesterFormConfig,
  volunteerFormConfig,
  requesters,
  volunteers,
}: MatchApprovalsTabProps) {
  const sortedRequests = useMemo(
    () => [...requests].sort((a, b) =>
      getCreatedAtMillis(a.createdAt) - getCreatedAtMillis(b.createdAt)),
    [requests],
  );
  const { page, pageCount, pageItems: pageRequests, setPage } = usePagination(sortedRequests, PAGE_SIZE);
  const { saving, alert, runAction, clearAlert } = useApprovalAction();

  const updateRequestApproval = (request: AdminRecord, approve: boolean) => {
    const feedback = approve
      ? {
        successMessage: "הבקשה אושרה והתאמה נוצרה בהצלחה!",
        errorMessage: "שגיאה באישור הבקשה",
        errorLogMessage: "Error approving request:",
      }
      : {
        successMessage: "הבקשה נדחתה.",
        successType: "info" as const,
        errorMessage: "שגיאה בדחיית הבקשה",
        errorLogMessage: "Error declining request:",
      };
    void runAction(async () => {
      if (approve) {
        if (!request.requesterInfo || !request.volunteerInfo) {
          throw new Error("Approval request is missing a participant profile");
        }
        await approveMatchRequest(request, request.requesterInfo, request.volunteerInfo);
      } else {
        const requester = requesters.find(person => person.id === request.requesterId);
        const volunteer = volunteers.find(person => person.id === request.volunteerId);
        await declineMatchRequest(request.id, requester, volunteer);
      }
    }, feedback);
  };

  return (
    <>
      <Card>
        <CardContent>
          <h3 className="font-semibold mb-4 text-orange-700">התאמות ממתינות לאישור</h3>
          {sortedRequests.length === 0 ? (
            <p className="text-orange-600/80">אין התאמות ממתינות.</p>
          ) : (
            <div className="space-y-4">
              {pageRequests.map(request => (
                <div
                  key={request.id}
                  role="group"
                  aria-label={`${request.requesterInfo?.fullName ?? request.requesterId ?? "פונה"} - ${request.volunteerInfo?.fullName ?? request.volunteerId ?? "מתנדב"}`}
                  className="flex flex-col md:flex-row md:justify-between md:items-start border rounded p-4 bg-orange-50/50"
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 flex-grow">
                    <div>
                      <h4 className="font-semibold text-orange-800 mb-2">פרטי הפונה</h4>
                      <p className="text-sm text-orange-600"><strong>שם:</strong> {getRequesterDisplayName(request.requesterInfo)}</p>
                      <p className="text-sm text-orange-600"><strong>אימייל:</strong> {request.requesterInfo?.email}</p>
                      <p className="text-sm text-orange-600"><strong>גיל:</strong> {request.requesterInfo?.age}</p>
                      {request.requesterInfo?.gender && <p className="text-sm text-orange-600"><strong>מגדר:</strong> {request.requesterInfo.gender}</p>}
                      <p className="text-sm text-orange-600"><strong>סיבת פנייה:</strong> {formatAdminValue(request.requesterInfo?.reason)}</p>
                      <AdminCustomDetails user={request.requesterInfo} config={requesterFormConfig} title="מידע מותאם אישית (פונה):" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-orange-800 mb-2">פרטי המתנדב</h4>
                      <p className="text-sm text-orange-600"><strong>שם:</strong> {request.volunteerInfo?.fullName}</p>
                      <p className="text-sm text-orange-600"><strong>אימייל:</strong> {request.volunteerInfo?.email}</p>
                      <p className="text-sm text-orange-600"><strong>מקצוע:</strong> {request.volunteerInfo?.profession}</p>
                      <p className="text-sm text-orange-600"><strong>התאמות פעילות:</strong> {request.volunteerInfo?.activeMatchIds?.length || 0}</p>
                      <AdminCustomDetails user={request.volunteerInfo} config={volunteerFormConfig} title="מידע מותאם אישית (מתנדב):" />
                    </div>
                  </div>
                  <div className="flex flex-row md:flex-col gap-2 mt-4 md:mt-0 md:ml-4 flex-shrink-0">
                    <Button
                      variant="outline"
                      disabled={saving}
                      onClick={() => void updateRequestApproval(request, true)}
                    >
                      אשר התאמה
                    </Button>
                    <Button
                      variant="outline"
                      disabled={saving}
                      onClick={() => void updateRequestApproval(request, false)}
                    >
                      דחה התאמה
                    </Button>
                  </div>
                </div>
              ))}
              <ApprovalPagination page={page} pageCount={pageCount} onPageChange={setPage} />
            </div>
          )}
        </CardContent>
      </Card>
      <CustomAlert message={alert?.message} onClose={clearAlert} type={alert?.type} />
    </>
  );
}
