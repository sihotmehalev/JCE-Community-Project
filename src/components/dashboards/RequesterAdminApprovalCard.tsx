import type { RequestVolunteerRequest } from "../../types/requesterDashboard.types";

interface RequesterAdminApprovalCardProps {
  request: RequestVolunteerRequest;
}

export default function RequesterAdminApprovalCard({
  request,
}: RequesterAdminApprovalCardProps) {
  const { volunteer } = request;

  return (
    <div className="rounded-lg border border-orange-100 bg-orange-100 p-4">
      <p className="mb-1 text-lg font-semibold text-orange-800">
        {volunteer?.fullName || "מתנדב/ת"}
      </p>
      <p className="mb-2 text-sm text-orange-700">תחום: {volunteer?.profession ?? "—"}</p>
      <p className="mb-3 text-orange-700">ניסיון: {volunteer?.experience ?? "—"}</p>
      <p className="text-sm font-medium text-orange-600">ממתין לאישור מנהל</p>
    </div>
  );
}
