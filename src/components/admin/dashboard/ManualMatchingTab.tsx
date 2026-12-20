import { Dispatch, memo, SetStateAction, useMemo } from "react";

import Card from "../../ui/card";
import CardContent from "../../ui/CardContent";
import Button from "../../ui/Button";
import PortalAlert from "../../ui/PortalAlert";

import AdminCustomDetails from "./AdminCustomDetails";

// AI disabled: uncomment to restore AI matching suggestions.
// import AISuggestionModal from "../../modals/AISuggestionModal";

import { useManualMatching } from "../../../hooks/useManualMatching";
import { useCandidateSearch } from "../../../hooks/useCandidateSearch";

import {
  getRequesterDisplayName,
  formatAdminValue,
} from "../../../utils/matchingFormat";

import type {
  AdminFormConfig,
  AdminPerson,
  AdminSources,
  PersonRole,
} from "../../../types/admin.types";
import type { CandidateFilters as FilterValues } from "../../../types/candidateSearch.types";

type ManualMatchingTabProps = Pick<
  AdminSources,
  "requesters" | "volunteers" | "requesterFormConfig" | "volunteerFormConfig"
>;

function ManualMatchingTab({
  requesters,
  volunteers,
  requesterFormConfig,
  volunteerFormConfig,
}: ManualMatchingTabProps) {
  const matching = useManualMatching(requesters, volunteers);
  const professions = useMemo(
    () =>
      [
        ...new Set(
          volunteers
            .filter((person) => !person.personal)
            .map((person) => person.profession)
            .filter(Boolean),
        ),
      ].sort(),
    [volunteers],
  );
  const maritalStatuses = useMemo(
    () =>
      [
        ...new Set(
          [...requesters, ...volunteers]
            .map((person) => person.maritalStatus)
            .filter(Boolean),
        ),
      ].sort(),
    [requesters, volunteers],
  );

  return (
    <Card className="mt-[-2rem]">
      <CardContent>
        <h3 className="font-semibold mb-4 text-orange-700 text-center md:text-right">
          שיוך פונים למתנדבים
        </h3>
        <div className="flex flex-col lg:flex-row flex-grow gap-4">
          <MatchingPersonDetails
            role="requester"
            person={matching.requester}
            config={requesterFormConfig}
          />
          <MatchingCandidateList
            role="requester"
            people={requesters}
            selectedId={matching.requester?.id ?? null}
            onSelect={matching.selectRequester}
            disabled={matching.saving}
            maritalStatuses={maritalStatuses}
          />
          <MatchingCandidateList
            role="volunteer"
            people={volunteers}
            selectedId={matching.volunteer?.id ?? null}
            onSelect={matching.selectVolunteer}
            disabled={!matching.requester || matching.saving}
            maritalStatuses={maritalStatuses}
            professions={professions}
          />
          <MatchingPersonDetails
            role="volunteer"
            person={matching.volunteer}
            config={volunteerFormConfig}
          />
        </div>
        <div className="mt-4 flex flex-col sm:flex-row justify-center gap-2 w-full">
          <Button
            onClick={matching.createMatch}
            disabled={
              !matching.requester || !matching.volunteer || matching.saving
            }
            className="py-2 px-4 text-base sm:py-3 sm:px-6 sm:text-lg"
          >
            {matching.saving ? "יוצר התאמה..." : "צור התאמה"}
          </Button>
          {/* AI disabled: uncomment to restore the AI suggestions button.
          <Button
            variant="outline"
            disabled={!matching.requester || matching.saving}
            onClick={matching.openAI}
            className="py-2 px-4 text-base sm:py-3 sm:px-6 sm:text-lg"
          >
            הצעות AI
          </Button>
          */}
        </div>
      </CardContent>
      {/* AI disabled: uncomment to restore the AI suggestions modal.
      <AISuggestionModal
        isOpen={matching.showAI}
        onClose={matching.closeAI}
        request={matching.aiRequest}
        volunteers={volunteers}
        onSelectVolunteer={matching.selectAIVolunteer}
      />
      */}
      {matching.alert && (
        <PortalAlert {...matching.alert} onClose={matching.dismissAlert} />
      )}
    </Card>
  );
}

export default memo(ManualMatchingTab);

interface MatchingPersonDetailsProps {
  role: PersonRole;
  person: AdminPerson | undefined;
  config: AdminFormConfig;
}

const MatchingPersonDetails = memo(function MatchingPersonDetails({
  role,
  person,
  config,
}: MatchingPersonDetailsProps) {
  const requester = role === "requester";
  const rows = person
    ? [
        {
          label: "שם:",
          value: requester ? getRequesterDisplayName(person) : person.fullName,
          required: true,
        },
        { label: "גיל:", value: person.age },
        ...(requester
          ? [
              { label: "אימייל:", value: person.email, required: true },
              { label: "סיבת פנייה:", value: person.reason, required: true },
              { label: "מצב משפחתי:", value: person.maritalStatus },
              { label: "העדפות שיחה:", value: person.chatPref },
              { label: "זמנים מועדפים:", value: person.preferredTimes },
              { label: "תדירות:", value: person.frequency },
              { label: "צרכים:", value: person.needs },
              { label: "העדפות למתנדב:", value: person.volunteerPrefs },
            ]
          : [
              { label: "מקצוע:", value: person.profession, required: true },
              { label: "ניסיון:", value: person.experience },
              { label: "מוטיבציה:", value: person.motivation },
              { label: "ימים פנויים:", value: person.availableDays },
              { label: "שעות פנויות:", value: person.availableHours },
              {
                label: "התאמות פעילות:",
                value: person.activeMatchIds.length,
                required: true,
              },
            ]),
      ]
    : [];

  return (
    <section
      aria-label={requester ? "פרטי פונה" : "פרטי מתנדב"}
      className="w-full lg:w-1/4 border rounded p-4 bg-gray-50/50 h-auto lg:h-[510px] overflow-y-auto"
    >
      <h3 className="font-semibold mb-4 text-gray-700">
        {requester ? "פרטי פונה" : "פרטי מתנדב"}
      </h3>
      {person ? (
        <div className="space-y-2 text-base">
          {rows
            .filter(
              (row) =>
                row.required ||
                (Array.isArray(row.value) ? row.value.length > 0 : !!row.value),
            )
            .map((row) => (
              <p key={row.label}>
                <strong>{row.label}</strong> {formatAdminValue(row.value)}
              </p>
            ))}
          <AdminCustomDetails user={person} config={config} />
        </div>
      ) : (
        <p className="text-gray-500">
          {requester
            ? "בחר פונה כדי לראות פרטים."
            : "בחר מתנדב כדי לראות פרטים."}
        </p>
      )}
    </section>
  );
});

interface MatchingCandidateListProps {
  role: PersonRole;
  people: readonly AdminPerson[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  disabled?: boolean;
  maritalStatuses: readonly string[];
  professions?: readonly string[];
}

const MatchingCandidateList = memo(function MatchingCandidateList({
  role,
  people,
  selectedId,
  onSelect,
  disabled = false,
  maritalStatuses,
  professions,
}: MatchingCandidateListProps) {
  const { search, setSearch, filters, setFilters, candidates } =
    useCandidateSearch(people);
  const title = role === "requester" ? "פונים" : "מתנדבים";
  const placeholder = role === "requester" ? "חיפוש פונה..." : "חיפוש מתנדב...";
  return (
    <section
      aria-label={title}
      className="w-full lg:w-1/4 border rounded p-4 bg-orange-50/50"
    >
      <div className="relative w-full mb-2">
        <input
          aria-label={placeholder}
          placeholder={placeholder}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="border rounded px-2 py-1 w-full"
        />
        {search && (
          <button
            onClick={() => setSearch("")}
            className="absolute top-1/2 left-2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-600"
            title="נקה חיפוש"
          >
            &#x2715;
          </button>
        )}
      </div>
      <CandidateFilters
        filters={filters}
        onChange={setFilters}
        maritalStatuses={maritalStatuses}
        professions={professions}
      />
      <h4 className="font-bold mb-2 text-orange-700">{title}</h4>
      <ul className="space-y-2 h-[250px] lg:h-[400px] overflow-y-scroll">
        {candidates.map((person) => (
          <li key={person.id}>
            <button
              type="button"
              aria-pressed={selectedId === person.id}
              disabled={disabled}
              onClick={() => onSelect(person.id)}
              className={`w-full text-right p-2 rounded shadow disabled:opacity-50 disabled:cursor-not-allowed ${selectedId === person.id ? "border-2 border-orange-500" : "bg-white"}`}
            >
              <strong className="text-orange-800">
                {role === "requester"
                  ? getRequesterDisplayName(person)
                  : person.fullName}
              </strong>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
});

interface CandidateFiltersProps {
  filters: FilterValues;
  onChange: Dispatch<SetStateAction<FilterValues>>;
  maritalStatuses: readonly string[];
  professions?: readonly string[];
}

const CandidateFilters = ({
  filters,
  onChange,
  maritalStatuses,
  professions,
}: CandidateFiltersProps) => {
  const fields: Array<{
    name: keyof FilterValues;
    label: string;
    options: readonly string[];
  }> = [
    { name: "gender", label: "כל המגדרים", options: ["נקבה", "זכר", "אחר"] },
    ...(professions
      ? [
          {
            name: "profession" as const,
            label: "כל המקצועות",
            options: professions,
          },
        ]
      : []),
    {
      name: "ageRange",
      label: "כל הגילאים",
      options: ["0-18", "19-30", "31-50", "51+"],
    },
    { name: "maritalStatus", label: "כל מצב משפחתי", options: maritalStatuses },
  ];
  return (
    <div className="grid grid-cols-2 gap-2 mb-2">
      {fields.map(({ name, label, options }) => (
        <select
          key={name}
          aria-label={label}
          value={filters[name]}
          onChange={(event) =>
            onChange((previous) => ({
              ...previous,
              [name]: event.target.value,
            }))
          }
          className="border rounded px-2 py-1 w-full"
        >
          <option value="all">{label}</option>
          {options.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      ))}
    </div>
  );
};
