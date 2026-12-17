import type { Dispatch, SetStateAction } from "react";
import type { CandidateFilters as FilterValues } from "../../../hooks/useCandidateSearch";

interface CandidateFiltersProps {
  filters: FilterValues;
  onChange: Dispatch<SetStateAction<FilterValues>>;
  maritalStatuses: readonly string[];
  professions?: readonly string[];
}

export default function CandidateFilters({ filters, onChange, maritalStatuses, professions }: CandidateFiltersProps) {
  const fields: Array<{ name: keyof FilterValues; label: string; options: readonly string[] }> = [
    { name: "gender", label: "כל המגדרים", options: ["נקבה", "זכר", "אחר"] },
    ...(professions ? [{ name: "profession" as const, label: "כל המקצועות", options: professions }] : []),
    { name: "ageRange", label: "כל הגילאים", options: ["0-18", "19-30", "31-50", "51+"] },
    { name: "maritalStatus", label: "כל מצב משפחתי", options: maritalStatuses },
  ];
  return (
    <div className="grid grid-cols-2 gap-2 mb-2">
      {fields.map(({ name, label, options }) => (
        <select
          key={name}
          aria-label={label}
          value={filters[name]}
          onChange={event => onChange(previous => ({ ...previous, [name]: event.target.value }))}
          className="border rounded px-2 py-1 w-full"
        >
          <option value="all">{label}</option>
          {options.map(option => <option key={option} value={option}>{option}</option>)}
        </select>
      ))}
    </div>
  );
}
