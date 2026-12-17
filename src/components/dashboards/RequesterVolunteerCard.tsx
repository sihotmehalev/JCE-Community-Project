import { useEffect, useState } from "react";
import   Button  from "../ui/Button";
import { fetchVolunteerFormConfig } from "../../api/requesterDashboardApi";
import { getShareableProfileFields } from "../../utils/requesterDashboardUtils";
import type {
  DashboardVolunteer,
  RequestVolunteerRequest,
  SharedProfileConfig,
} from "../../types/requesterDashboard.types";

interface RequesterVolunteerCardProps {
  volunteer: DashboardVolunteer;
  onRequest: () => void;
  isRecommended: boolean;
  compatibilityScore: number;
  requestLoading: boolean;
  pendingRequests: readonly RequestVolunteerRequest[];
  cancelRequest: (requestId: string) => void;
}

function formatList(value: string | string[] | undefined): string {
  if (!value) return "—";
  return Array.isArray(value) ? value.join(", ") : value;
}

export default function RequesterVolunteerCard({
  volunteer,
  onRequest,
  isRecommended,
  compatibilityScore,
  requestLoading,
  pendingRequests,
  cancelRequest,
}: RequesterVolunteerCardProps) {
  const [volunteerAdminConfig, setVolunteerAdminConfig] =
    useState<SharedProfileConfig | null>(null);

  useEffect(() => {
    let active = true;
    void fetchVolunteerFormConfig().then(config => {
      if (active) setVolunteerAdminConfig(config);
    }).catch(error => {
      console.error("[VolunteerCard] Error fetching volunteer admin config:", error);
      if (active) setVolunteerAdminConfig({ customFields: [] });
    });
    return () => {
      active = false;
    };
  }, [volunteer.id]);

  const pendingRequest = pendingRequests.find(request => request.volunteerId === volunteer.id);
  const isPending = Boolean(pendingRequest);
  const hasAnyPendingRequest = pendingRequests.length > 0;
  const showOtherVolunteers = !hasAnyPendingRequest || isPending;
  const shouldShowButton = showOtherVolunteers || isPending;
  const shareableFields = getShareableProfileFields(volunteer, volunteerAdminConfig);

  return (
    <div className="rounded-lg border border-orange-100 bg-orange-100 p-4">
      {isRecommended && (
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <span className="rounded-full border border-green-200 bg-green-50 px-2 py-1 text-sm font-medium text-green-600">
            ⭐ מומלץ ({Math.round(compatibilityScore)}% התאמה)
          </span>
        </div>
      )}
      <p className="mb-1 text-lg font-semibold text-orange-800">
        {volunteer.fullName || "מתנדב/ת"}
      </p>
      <p className="mb-2 text-sm text-orange-700">
        תחום: {volunteer.profession ?? "—"}
      </p>
      <p className="mb-2 text-sm text-orange-700">
        ניסיון: {volunteer.experience ?? "—"}
      </p>

      {volunteer.availableHours && (
        <p className="mb-2 text-sm text-orange-700">
          שעות זמינות: {formatList(volunteer.availableHours)}
        </p>
      )}
      {volunteer.availableDays && (
        <p className="mb-2 text-sm text-orange-700">
          ימים זמינים: {formatList(volunteer.availableDays)}
        </p>
      )}
      {volunteer.frequency && (
        <p className="mb-3 text-sm text-orange-700">
          תדירות: {formatList(volunteer.frequency)}
        </p>
      )}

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

      {shouldShowButton && (
        isPending ? (
          <Button
            type="button"
            onClick={() => pendingRequest && cancelRequest(pendingRequest.id)}
            className={requestLoading
              ? "cursor-not-allowed bg-red-600 opacity-50 hover:bg-red-700"
              : "bg-red-600 hover:bg-red-700"}
            disabled={requestLoading}
          >
            {requestLoading ? "מבטל בקשה..." : "בטל בקשה"}
          </Button>
        ) : (
          <Button
            type="button"
            onClick={onRequest}
            className={requestLoading ? "cursor-not-allowed opacity-50" : ""}
            disabled={requestLoading}
          >
            {requestLoading ? "שולח בקשה..." : "פנה למתנדב/ת"}
          </Button>
        )
      )}
    </div>
  );
}
