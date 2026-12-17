import { useMemo } from "react";
import Card from "../../ui/card";
import CardContent from "../../ui/CardContent";
import Button from "../../ui/Button";
import CustomAlert from "../../ui/CustomAlert";
import AdminCustomDetails from "./AdminCustomDetails";
import ApprovalPagination from "./ApprovalPagination";
import { approveVolunteer, declineVolunteer } from "../../../api/adminApprovalApi";
import { formatAdminValue } from "../../../utils/matchingFormat";
import { useApprovalAction } from "../../../hooks/useApprovalAction";
import { usePagination } from "../../../hooks/usePagination";
import type { AdminFormConfig, AdminPerson } from "../../../types/admin.types";

interface VolunteerApprovalsTabProps {
  volunteers: readonly AdminPerson[];
  formConfig: AdminFormConfig;
}

const PAGE_SIZE = 3;

export default function VolunteerApprovalsTab({
  volunteers,
  formConfig,
}: VolunteerApprovalsTabProps) {
  const pendingVolunteers = useMemo(
    () => volunteers
      .filter(volunteer => volunteer.approved === "pending")
      .sort((a, b) => (a.createdAt?.toDate().getTime() ?? 0) - (b.createdAt?.toDate().getTime() ?? 0)),
    [volunteers],
  );
  const { page, pageCount, pageItems: pageVolunteers, setPage } = usePagination(pendingVolunteers, PAGE_SIZE);
  const { saving, alert, runAction, clearAlert } = useApprovalAction();

  const updateVolunteerApproval = (id: string, approve: boolean) => {
    const feedback = approve
      ? {
        successMessage: "מתנדב אושר בהצלחה!",
        errorMessage: "שגיאה באישור המתנדב",
        errorLogMessage: "Error approving volunteer:",
      }
      : {
        successMessage: "מתנדב נדחה בהצלחה.",
        successType: "info" as const,
        errorMessage: "שגיאה בדחיית המתנדב",
        errorLogMessage: "Error declining volunteer:",
      };
    void runAction(
      () => approve ? approveVolunteer(id) : declineVolunteer(id),
      feedback,
    );
  };

  return (
    <>
      <Card>
        <CardContent>
          <h3 className="font-semibold mb-4 text-orange-700">מתנדבים ממתינים לאישור</h3>
          {pendingVolunteers.length === 0 ? (
            <p className="text-orange-600/80">אין מתנדבים בהמתנה.</p>
          ) : (
            <div className="space-y-2">
              {pageVolunteers.map(volunteer => (
                <div
                  key={volunteer.id}
                  role="group"
                  aria-label={volunteer.fullName}
                  className="flex flex-col md:flex-row md:justify-between md:items-start bg-orange-50/50 p-3 rounded border border-orange-100"
                >
                  <div className="flex-grow">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 w-full">
                      <div>
                        <h4 className="font-semibold text-orange-800 mb-2">פרטי מתנדב</h4>
                        <p className="text-sm text-orange-600"><strong>שם:</strong> {volunteer.fullName}</p>
                        <p className="text-sm text-orange-600"><strong>אימייל:</strong> {volunteer.email}</p>
                        <p className="text-sm text-orange-600"><strong>מקצוע:</strong> {volunteer.profession}</p>
                        {volunteer.age && <p className="text-sm text-orange-600"><strong>גיל:</strong> {volunteer.age}</p>}
                        {volunteer.gender && <p className="text-sm text-orange-600"><strong>מגדר:</strong> {volunteer.gender}</p>}
                        {volunteer.location !== undefined && volunteer.location !== null && (
                          <p className="text-sm text-orange-600"><strong>מיקום:</strong> {formatAdminValue(volunteer.location)}</p>
                        )}
                      </div>
                      <div>
                        <h4 className="font-semibold text-orange-800 mb-2">פרטים נוספים</h4>
                        {volunteer.experience !== undefined && volunteer.experience !== null && (
                          <p className="text-sm text-orange-600"><strong>ניסיון:</strong> {formatAdminValue(volunteer.experience)}</p>
                        )}
                        {volunteer.maritalStatus && <p className="text-sm text-orange-600"><strong>מצב משפחתי:</strong> {volunteer.maritalStatus}</p>}
                        {volunteer.motivation !== undefined && volunteer.motivation !== null && (
                          <p className="text-sm text-orange-600"><strong>מוטיבציה:</strong> {formatAdminValue(volunteer.motivation)}</p>
                        )}
                        {volunteer.strengths !== undefined && volunteer.strengths !== null && (
                          <p className="text-sm text-orange-600"><strong>חוזקות:</strong> {formatAdminValue(volunteer.strengths)}</p>
                        )}
                        {Array.isArray(volunteer.availableDays) && volunteer.availableDays.length > 0 && (
                          <p className="text-sm text-orange-600"><strong>ימים פנויים:</strong> {formatAdminValue(volunteer.availableDays)}</p>
                        )}
                        {Array.isArray(volunteer.availableHours) && volunteer.availableHours.length > 0 && (
                          <p className="text-sm text-orange-600"><strong>שעות פנויות:</strong> {formatAdminValue(volunteer.availableHours)}</p>
                        )}
                        <AdminCustomDetails user={volunteer} config={formConfig} title="מידע מותאם אישית:" />
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-row md:flex-col gap-2 mt-4 md:mt-0 md:ml-4 flex-shrink-0">
                    <Button
                      variant="outline"
                      disabled={saving}
                      onClick={() => void updateVolunteerApproval(volunteer.id, true)}
                    >
                      אשר מתנדב
                    </Button>
                    <Button
                      variant="outline"
                      disabled={saving}
                      onClick={() => void updateVolunteerApproval(volunteer.id, false)}
                    >
                      דחה מתנדב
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
