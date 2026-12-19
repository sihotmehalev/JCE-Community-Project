import { memo, useCallback, useMemo } from "react";

import Card from "../../ui/card";
import CardContent from "../../ui/CardContent";
import Button from "../../ui/Button";
import CustomAlert from "../../ui/CustomAlert";

import AdminCustomDetails from "./AdminCustomDetails";
import ApprovalPagination from "./ApprovalPagination";

import {
  approveVolunteer,
  declineVolunteer,
} from "../../../api/adminApprovalApi";

import { formatAdminValue } from "../../../utils/matchingFormat";

import { useApprovalAction } from "../../../hooks/useApprovalAction";
import { usePagination } from "../../../hooks/usePagination";

import type { AdminFormConfig, AdminPerson } from "../../../types/admin.types";
import type { ApprovalActionFeedback } from "../../../types/approvalAction.type";

interface VolunteerApprovalsTabProps {
  volunteers: readonly AdminPerson[];
  formConfig: AdminFormConfig;
}

interface VolunteerApprovalCardProps {
  volunteer: AdminPerson;
  formConfig: AdminFormConfig;
  saving: boolean;
  onApprove: (id: string) => void;
  onDecline: (id: string) => void;
}

const PAGE_SIZE = 3;

const APPROVE_FEEDBACK: ApprovalActionFeedback = {
  successMessage: "מתנדב אושר בהצלחה!",
  errorMessage: "שגיאה באישור המתנדב",
  errorLogMessage: "Error approving volunteer:",
};

const DECLINE_FEEDBACK: ApprovalActionFeedback = {
  successMessage: "מתנדב נדחה בהצלחה.",
  successType: "info",
  errorMessage: "שגיאה בדחיית המתנדב",
  errorLogMessage: "Error declining volunteer:",
};

export default function VolunteerApprovalsTab({
  volunteers,
  formConfig,
}: VolunteerApprovalsTabProps) {
  const pendingVolunteers = useMemo(
    () =>
      volunteers
        .filter((volunteer) => volunteer.approved === "pending")
        .sort(
          (left, right) =>
            (left.createdAt?.toDate().getTime() ?? 0) -
            (right.createdAt?.toDate().getTime() ?? 0),
        ),
    [volunteers],
  );
  const {
    page,
    pageCount,
    pageItems: pageVolunteers,
    setPage,
  } = usePagination(pendingVolunteers, PAGE_SIZE);
  const { saving, alert, runAction, clearAlert } = useApprovalAction();

  const handleApprove = useCallback(
    (id: string) => {
      void runAction(() => approveVolunteer(id), APPROVE_FEEDBACK);
    },
    [runAction],
  );
  const handleDecline = useCallback(
    (id: string) => {
      void runAction(() => declineVolunteer(id), DECLINE_FEEDBACK);
    },
    [runAction],
  );

  return (
    <>
      <Card>
        <CardContent>
          <h3 className="font-semibold mb-4 text-orange-700">
            מתנדבים ממתינים לאישור
          </h3>
          {pendingVolunteers.length === 0 ? (
            <p className="text-orange-600/80">אין מתנדבים בהמתנה.</p>
          ) : (
            <div className="space-y-2">
              {pageVolunteers.map((volunteer) => (
                <VolunteerApprovalCard
                  key={volunteer.id}
                  volunteer={volunteer}
                  formConfig={formConfig}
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

const VolunteerApprovalCard = memo(function VolunteerApprovalCard({
  volunteer,
  formConfig,
  saving,
  onApprove,
  onDecline,
}: VolunteerApprovalCardProps) {
  return (
    <div
      role="group"
      aria-label={volunteer.fullName}
      className="flex flex-col md:flex-row md:justify-between md:items-start bg-orange-50/50 p-3 rounded border border-orange-100"
    >
      <VolunteerDetails volunteer={volunteer} formConfig={formConfig} />
      <div className="flex flex-row md:flex-col gap-2 mt-4 md:mt-0 md:ml-4 flex-shrink-0">
        <Button
          variant="outline"
          disabled={saving}
          onClick={() => onApprove(volunteer.id)}
        >
          אשר מתנדב
        </Button>
        <Button
          variant="outline"
          disabled={saving}
          onClick={() => onDecline(volunteer.id)}
        >
          דחה מתנדב
        </Button>
      </div>
    </div>
  );
});

const VolunteerDetails = memo(function VolunteerDetails({
  volunteer,
  formConfig,
}: {
  volunteer: AdminPerson;
  formConfig: AdminFormConfig;
}) {
  return (
    <div className="flex-grow">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 w-full">
        <div>
          <h4 className="font-semibold text-orange-800 mb-2">פרטי מתנדב</h4>
          <p className="text-sm text-orange-600">
            <strong>שם:</strong> {volunteer.fullName}
          </p>
          <p className="text-sm text-orange-600">
            <strong>אימייל:</strong> {volunteer.email}
          </p>
          <p className="text-sm text-orange-600">
            <strong>מקצוע:</strong> {volunteer.profession}
          </p>
          {volunteer.age && (
            <VolunteerDetail label="גיל" value={volunteer.age} />
          )}
          {volunteer.gender && (
            <VolunteerDetail label="מגדר" value={volunteer.gender} />
          )}
          {hasValue(volunteer.location) && (
            <VolunteerDetail label="מיקום" value={volunteer.location} />
          )}
        </div>
        <div>
          <h4 className="font-semibold text-orange-800 mb-2">פרטים נוספים</h4>
          {hasValue(volunteer.experience) && (
            <VolunteerDetail label="ניסיון" value={volunteer.experience} />
          )}
          {volunteer.maritalStatus && (
            <VolunteerDetail
              label="מצב משפחתי"
              value={volunteer.maritalStatus}
            />
          )}
          {hasValue(volunteer.motivation) && (
            <VolunteerDetail label="מוטיבציה" value={volunteer.motivation} />
          )}
          {hasValue(volunteer.strengths) && (
            <VolunteerDetail label="חוזקות" value={volunteer.strengths} />
          )}
          {hasItems(volunteer.availableDays) && (
            <VolunteerDetail
              label="ימים פנויים"
              value={volunteer.availableDays}
            />
          )}
          {hasItems(volunteer.availableHours) && (
            <VolunteerDetail
              label="שעות פנויות"
              value={volunteer.availableHours}
            />
          )}
          <AdminCustomDetails
            user={volunteer}
            config={formConfig}
            title="מידע מותאם אישית:"
          />
        </div>
      </div>
    </div>
  );
});

const VolunteerDetail = memo(function VolunteerDetail({
  label,
  value,
}: {
  label: string;
  value: unknown;
}) {
  return (
    <p className="text-sm text-orange-600">
      <strong>{label}:</strong> {formatAdminValue(value)}
    </p>
  );
});

const hasValue = (value: unknown): boolean => {
  return value !== undefined && value !== null;
};

const hasItems = (value: unknown): value is unknown[] => {
  return Array.isArray(value) && value.length > 0;
};
