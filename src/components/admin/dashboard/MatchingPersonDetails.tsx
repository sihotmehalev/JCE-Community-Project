import { memo } from "react";
import AdminCustomDetails from "./AdminCustomDetails";
import { formatAdminValue, getRequesterDisplayName } from "../../../utils/matchingFormat";
import type { AdminFormConfig, AdminPerson, PersonRole } from "../../../types/admin.types";

interface MatchingPersonDetailsProps {
  role: PersonRole;
  person: AdminPerson | undefined;
  config: AdminFormConfig;
}

function MatchingPersonDetails({ role, person, config }: MatchingPersonDetailsProps) {
  const requester = role === "requester";
  const rows = person ? [
    { label: "שם:", value: requester ? getRequesterDisplayName(person) : person.fullName, required: true },
    { label: "גיל:", value: person.age },
    ...(requester ? [
      { label: "אימייל:", value: person.email, required: true },
      { label: "סיבת פנייה:", value: person.reason, required: true },
      { label: "מצב משפחתי:", value: person.maritalStatus },
      { label: "העדפות שיחה:", value: person.chatPref },
      { label: "זמנים מועדפים:", value: person.preferredTimes },
      { label: "תדירות:", value: person.frequency },
      { label: "צרכים:", value: person.needs },
      { label: "העדפות למתנדב:", value: person.volunteerPrefs },
    ] : [
      { label: "מקצוע:", value: person.profession, required: true },
      { label: "ניסיון:", value: person.experience },
      { label: "מוטיבציה:", value: person.motivation },
      { label: "ימים פנויים:", value: person.availableDays },
      { label: "שעות פנויות:", value: person.availableHours },
      { label: "התאמות פעילות:", value: person.activeMatchIds.length, required: true },
    ]),
  ] : [];

  return (
    <section aria-label={requester ? "פרטי פונה" : "פרטי מתנדב"} className="w-full lg:w-1/4 border rounded p-4 bg-gray-50/50 h-auto lg:h-[510px] overflow-y-auto">
      <h3 className="font-semibold mb-4 text-gray-700">{requester ? "פרטי פונה" : "פרטי מתנדב"}</h3>
      {person ? (
        <div className="space-y-2 text-base">
          {rows.filter(row => row.required || (Array.isArray(row.value) ? row.value.length > 0 : !!row.value)).map(row => (
            <p key={row.label}><strong>{row.label}</strong> {formatAdminValue(row.value)}</p>
          ))}
          <AdminCustomDetails user={person} config={config} />
        </div>
      ) : (
        <p className="text-gray-500">{requester ? "בחר פונה כדי לראות פרטים." : "בחר מתנדב כדי לראות פרטים."}</p>
      )}
    </section>
  );
}

export default memo(MatchingPersonDetails);
