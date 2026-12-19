import { useMemo, useState } from "react";

import { isMatchingCandidate } from "../utils/matchingFormat";
import { matchesAgeRange } from "../utils/matchesAgeRange";

import type { AdminPerson } from "../types/admin.types";
import type { CandidateFilters } from "../types/candidateSearch.types";

export function useCandidateSearch(people: readonly AdminPerson[]) {
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<CandidateFilters>({
    gender: "all",
    ageRange: "all",
    maritalStatus: "all",
    profession: "all",
  });
  const candidates = useMemo(() => {
    const term = search.toLowerCase();
    return people.filter(
      (person) =>
        isMatchingCandidate(person) &&
        (!term ||
          person.fullName.toLowerCase().includes(term) ||
          person.email.toLowerCase().includes(term)) &&
        (filters.gender === "all" || person.gender === filters.gender) &&
        (filters.maritalStatus === "all" ||
          person.maritalStatus === filters.maritalStatus) &&
        (filters.profession === "all" ||
          person.profession === filters.profession) &&
        matchesAgeRange(person.age, filters.ageRange),
    );
  }, [people, search, filters]);
  return { search, setSearch, filters, setFilters, candidates };
}
