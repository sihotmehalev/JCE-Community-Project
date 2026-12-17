import { memo } from "react";
import CandidateFilters from "./CandidateFilters";
import { getRequesterDisplayName } from "../../../utils/matchingFormat";
import { useCandidateSearch } from "../../../hooks/useCandidateSearch";
import type { AdminPerson, PersonRole } from "../../../types/admin.types";

interface MatchingCandidateListProps {
  role: PersonRole;
  people: readonly AdminPerson[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  disabled?: boolean;
  maritalStatuses: readonly string[];
  professions?: readonly string[];
}

function MatchingCandidateList({
  role, people, selectedId, onSelect, disabled = false, maritalStatuses, professions,
}: MatchingCandidateListProps) {
  const { search, setSearch, filters, setFilters, candidates } = useCandidateSearch(people);
  const title = role === "requester" ? "פונים" : "מתנדבים";
  const placeholder = role === "requester" ? "חיפוש פונה..." : "חיפוש מתנדב...";
  return (
    <section aria-label={title} className="w-full lg:w-1/4 border rounded p-4 bg-orange-50/50">
      <div className="relative w-full mb-2">
        <input
          aria-label={placeholder}
          placeholder={placeholder}
          value={search}
          onChange={event => setSearch(event.target.value)}
          className="border rounded px-2 py-1 w-full"
        />
        {search && (
          <button onClick={() => setSearch("")} className="absolute top-1/2 left-2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-600" title="נקה חיפוש">
            &#x2715;
          </button>
        )}
      </div>
      <CandidateFilters filters={filters} onChange={setFilters} maritalStatuses={maritalStatuses} professions={professions} />
      <h4 className="font-bold mb-2 text-orange-700">{title}</h4>
      <ul className="space-y-2 h-[250px] lg:h-[400px] overflow-y-scroll">
        {candidates.map(person => (
          <li key={person.id}>
            <button
              type="button"
              aria-pressed={selectedId === person.id}
              disabled={disabled}
              onClick={() => onSelect(person.id)}
              className={`w-full text-right p-2 rounded shadow disabled:opacity-50 disabled:cursor-not-allowed ${selectedId === person.id ? "border-2 border-orange-500" : "bg-white"}`}
            >
              <strong className="text-orange-800">{role === "requester" ? getRequesterDisplayName(person) : person.fullName}</strong>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default memo(MatchingCandidateList);
