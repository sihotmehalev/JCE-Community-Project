import { memo, useCallback, useMemo } from "react";

import Card from "../../ui/card";
import CardContent from "../../ui/CardContent";
import Button from "../../ui/Button";
import CustomAlert from "../../ui/CustomAlert";

import AdminCustomDetails from "./AdminCustomDetails";
import ApprovalPagination from "./ApprovalPagination";

import {
  approveMatchRequest,
  declineMatchRequest,
} from "../../../api/adminApprovalApi";

import {
  formatAdminValue,
  getRequesterDisplayName,
} from "../../../utils/matchingFormat";

import { useApprovalAction } from "../../../hooks/useApprovalAction";
import { usePagination } from "../../../hooks/usePagination";

import type {
  AdminFormConfig,
  AdminPerson,
  AdminRecord,
} from "../../../types/admin.types";
import type { ApprovalActionFeedback } from "../../../types/approvalAction.type";

const PAGE_SIZE = 2;

const APPROVE_FEEDBACK: ApprovalActionFeedback = {
  successMessage: "הבקשה אושרה והתאמה נוצרה בהצלחה!",
  errorMessage: "שגיאה באישור הבקשה",
  errorLogMessage: "Error approving request:",
};

const DECLINE_FEEDBACK: ApprovalActionFeedback = {
  successMessage: "הבקשה נדחתה.",
  successType: "info",
  errorMessage: "שגיאה בדחיית הבקשה",
  errorLogMessage: "Error declining request:",
};

const getCreatedAtMillis = (value: unknown): number => {
  if (typeof value !== "object" || value === null || !("toDate" in value))
    return 0;
  const toDate = value.toDate;
  if (typeof toDate !== "function") return 0;
  const date: unknown = toDate.call(value);
  return date instanceof Date ? date.getTime() : 0;
};

interface MatchApprovalsTabProps {
  requests: readonly AdminRecord[];
  requesterFormConfig: AdminFormConfig;
  volunteerFormConfig: AdminFormConfig;
  requesters: readonly AdminPerson[];
  volunteers: readonly AdminPerson[];
}

export default function MatchApprovalsTab({
  requests,
  requesterFormConfig,
  volunteerFormConfig,
  requesters,
  volunteers,
}: MatchApprovalsTabProps) {
  const sortedRequests = useMemo(
    () =>
      [...requests].sort(
        (a, b) =>
          getCreatedAtMillis(a.createdAt) - getCreatedAtMillis(b.createdAt),
      ),
    [requests],
  );
  const {
    page,
    pageCount,
    pageItems: pageRequests,
    setPage,
  } = usePagination(sortedRequests, PAGE_SIZE);
  const { saving, alert, runAction, clearAlert } = useApprovalAction();

  const handleApprove = useCallback(
    (request: AdminRecord) => {
      void runAction(() => {
        const { requesterInfo, volunteerInfo } = request;
        if (!requesterInfo || !volunteerInfo) {
          throw new Error("Approval request is missing a participant profile");
        }
        return approveMatchRequest(request, requesterInfo, volunteerInfo);
      }, APPROVE_FEEDBACK);
    },
    [runAction],
  );

  const handleDecline = useCallback(
    ({ id, requesterId, volunteerId }: AdminRecord) => {
      void runAction(() => {
        const requester = requesters.find(
          (person) => person.id === requesterId,
        );
        const volunteer = volunteers.find(
          (person) => person.id === volunteerId,
        );
        return declineMatchRequest(id, requester, volunteer);
      }, DECLINE_FEEDBACK);
    },
    [requesters, volunteers, runAction],
  );

  return (
    <>
      <Card>
        <CardContent>
          <h3 className="font-semibold mb-4 text-orange-700">
            התאמות ממתינות לאישור
          </h3>
          {sortedRequests.length === 0 ? (
            <p className="text-orange-600/80">אין התאמות ממתינות.</p>
          ) : (
            <div className="space-y-4">
              {pageRequests.map((request) => (
                <MatchApprovalCard
                  key={request.id}
                  request={request}
                  requesterFormConfig={requesterFormConfig}
                  volunteerFormConfig={volunteerFormConfig}
                  saving={saving}
                  onApprove={handleApprove}
                  onDecline={handleDecline}
                />
              ))}
              <ApprovalPagination
                page={page}
                pageCount={pageCount}
                onPageChange={setPage}
              />
            </div>
          )}
        </CardContent>
      </Card>
      <CustomAlert
        message={alert?.message}
        onClose={clearAlert}
        type={alert?.type}
      />
    </>
  );
}

interface MatchApprovalCardProps {
  request: AdminRecord;
  requesterFormConfig: AdminFormConfig;
  volunteerFormConfig: AdminFormConfig;
  saving: boolean;
  onApprove: (request: AdminRecord) => void;
  onDecline: (request: AdminRecord) => void;
}

const MatchApprovalCard = memo(function MatchApprovalCard({
  request,
  requesterFormConfig,
  volunteerFormConfig,
  saving,
  onApprove,
  onDecline,
}: MatchApprovalCardProps) {
  const { requesterInfo, volunteerInfo } = request;
  const requesterName =
    requesterInfo?.fullName ?? request.requesterId ?? "פונה";
  const volunteerName =
    volunteerInfo?.fullName ?? request.volunteerId ?? "מתנדב";

  return (
    <div
      role="group"
      aria-label={`${requesterName} - ${volunteerName}`}
      className="flex flex-col md:flex-row md:justify-between md:items-start border rounded p-4 bg-orange-50/50"
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 flex-grow">
        <RequesterDetails person={requesterInfo} config={requesterFormConfig} />
        <VolunteerDetails person={volunteerInfo} config={volunteerFormConfig} />
      </div>
      <div className="flex flex-row md:flex-col gap-2 mt-4 md:mt-0 md:ml-4 flex-shrink-0">
        <Button
          variant="outline"
          disabled={saving}
          onClick={() => onApprove(request)}
        >
          אשר התאמה
        </Button>
        <Button
          variant="outline"
          disabled={saving}
          onClick={() => onDecline(request)}
        >
          דחה התאמה
        </Button>
      </div>
    </div>
  );
});

interface ParticipantDetailsProps {
  person: AdminPerson | undefined;
  config: AdminFormConfig;
}

const RequesterDetails = memo(function RequesterDetails({
  person: requester,
  config,
}: ParticipantDetailsProps) {
  return (
    <div>
      <h4 className="font-semibold text-orange-800 mb-2">פרטי הפונה</h4>
      <MatchDetail label="שם" value={getRequesterDisplayName(requester)} />
      <MatchDetail label="אימייל" value={requester?.email} />
      <MatchDetail label="גיל" value={requester?.age} />
      {requester?.gender && (
        <MatchDetail label="מגדר" value={requester.gender} />
      )}
      <MatchDetail
        label="סיבת פנייה"
        value={formatAdminValue(requester?.reason)}
      />
      <AdminCustomDetails
        user={requester}
        config={config}
        title="מידע מותאם אישית (פונה):"
      />
    </div>
  );
});

const VolunteerDetails = memo(function VolunteerDetails({
  person: volunteer,
  config,
}: ParticipantDetailsProps) {
  return (
    <div>
      <h4 className="font-semibold text-orange-800 mb-2">פרטי המתנדב</h4>
      <MatchDetail label="שם" value={volunteer?.fullName} />
      <MatchDetail label="אימייל" value={volunteer?.email} />
      <MatchDetail label="מקצוע" value={volunteer?.profession} />
      <MatchDetail
        label="התאמות פעילות"
        value={volunteer?.activeMatchIds?.length ?? 0}
      />
      <AdminCustomDetails
        user={volunteer}
        config={config}
        title="מידע מותאם אישית (מתנדב):"
      />
    </div>
  );
});

function MatchDetail({
  label,
  value,
}: {
  label: string;
  value: string | number | undefined;
}) {
  return (
    <p className="text-sm text-orange-600">
      <strong>{label}:</strong> {value}
    </p>
  );
}
