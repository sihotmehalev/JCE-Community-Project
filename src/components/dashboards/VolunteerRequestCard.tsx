import { useEffect, useState } from "react";
import { Calendar, Clock, Phone, User } from "lucide-react";
import   Button  from "../ui/Button";
import { fetchRequesterAdminConfig } from "../../api/volunteerDashboardApi";
import { formatVolunteerList } from "../../utils/volunteerDashboardUtils";
import type {
  SharedProfileConfig,
} from "../../types/requesterDashboard.types";
import type {
  VolunteerDashboardRequest,
  VolunteerRequestAction,
  VolunteerRequestVariant,
} from "../../types/volunteerDashboard.types";

interface VolunteerRequestCardProps {
  request: VolunteerDashboardRequest;
  variant: VolunteerRequestVariant;
  onAction: (
    request: VolunteerDashboardRequest,
    action: VolunteerRequestAction,
  ) => void | Promise<void>;
}

function formatSharedValue(value: unknown): string | null {
  if (value === null || value === undefined || value === "") return null;
  if (Array.isArray(value)) return value.join(", ");
  if (typeof value === "boolean") return value ? "כן" : "לא";
  return String(value);
}

export default function VolunteerRequestCard({
  request,
  variant,
  onAction,
}: VolunteerRequestCardProps) {
  const { requester } = request;
  const [adminConfig, setAdminConfig] = useState<SharedProfileConfig | null>(null);

  useEffect(() => {
    let active = true;
    fetchRequesterAdminConfig()
      .then((config) => {
        if (active) setAdminConfig(config);
      })
      .catch((error: unknown) => {
        console.error("Error fetching requester admin config:", error);
      });
    return () => {
      active = false;
    };
  }, []);

  const sharedFields = adminConfig?.customFields.flatMap((field) => {
    if (
      field.shareWithPartner !== true ||
      !Object.prototype.hasOwnProperty.call(requester, field.name)
    ) {
      return [];
    }
    const value = formatSharedValue(requester[field.name]);
    return value === null ? [] : [{ ...field, value }];
  }) ?? [];

  return (
    <div className="rounded-lg border border-orange-100 bg-orange-100 px-6 py-4 text-orange-700">
      <div className="mb-4 flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-orange-200">
            <User className="h-6 w-6 text-orange-600" />
          </div>
          <div>
            <h3 className="mb-1 text-xl font-bold text-orange-900">
              {requester.gender === "זכר"
                ? "פונה אנונימי"
                : requester.gender === "נקבה"
                  ? "פונה אנונימית"
                  : "פונה"}
            </h3>
            <div className="flex items-center gap-4 text-sm text-orange-700">
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-orange-400" />
                גיל: {requester.age ?? "—"}
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-orange-400" />
                מגדר: {requester.gender ?? "—"}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="mb-4">
        <div className="rounded-lg border border-orange-100 bg-white/60 p-3">
          <h4 className="mb-1 text-sm font-semibold text-orange-800">סיבת הפנייה</h4>
          <p className="leading-relaxed text-orange-700">{requester.reason ?? "—"}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="rounded-lg border border-orange-100 bg-white/60 p-3">
          <div className="mb-2 flex items-center gap-2">
            <Calendar className="h-4 w-4 text-orange-600" />
            <h4 className="text-sm font-semibold text-orange-800">תדירות</h4>
          </div>
          <p className="text-sm text-orange-700">
            {formatVolunteerList(requester.frequency)}
          </p>
        </div>

        <div className="rounded-lg border border-orange-100 bg-white/60 p-3">
          <div className="mb-2 flex items-center gap-2">
            <Clock className="h-4 w-4 text-orange-600" />
            <h4 className="text-sm font-semibold text-orange-800">זמנים מועדפים</h4>
          </div>
          <p className="text-sm text-orange-700">
            {formatVolunteerList(requester.preferredTimes)}
          </p>
        </div>

        <div className="rounded-lg border border-orange-100 bg-white/60 p-3">
          <div className="mb-2 flex items-center gap-2">
            <Phone className="h-4 w-4 text-orange-600" />
            <h4 className="text-sm font-semibold text-orange-800">העדפת שיחה</h4>
          </div>
          <p className="text-sm text-orange-700">
            {formatVolunteerList(requester.chatPref)}
          </p>
        </div>
      </div>

      {sharedFields.length > 0 && (
        <div className="mt-4 border-t border-orange-200 pt-4">
          <h4 className="mb-2 text-md font-semibold text-orange-800">
            מידע נוסף מהפונה:
          </h4>
          <div className="space-y-1 text-sm">
            {sharedFields.map((field) => (
              <p key={field.name} className="text-orange-700">
                <strong className="text-orange-800">{field.label}:</strong>{" "}
                {field.value}
              </p>
            ))}
          </div>
        </div>
      )}

      {variant === "direct" ? (
        <div className="mt-4 flex gap-2 border-t border-orange-200 pt-4">
          <Button onClick={() => void onAction(request, "accept")}>אשר</Button>
          <Button
            variant="outline"
            onClick={() => void onAction(request, "decline")}
          >
            דחה
          </Button>
        </div>
      ) : variant === "admin_approval" ? (
        <div className="mt-4 flex gap-2 border-t border-orange-200 pt-4">
          <Button
            variant="destructive"
            onClick={() => void onAction(request, "withdraw")}
          >
            בטל בקשה
          </Button>
        </div>
      ) : (
        <div className="mt-4 border-t border-orange-200 pt-4">
          <Button onClick={() => void onAction(request, "take")}>
            קח פונה זה
          </Button>
        </div>
      )}
    </div>
  );
}
