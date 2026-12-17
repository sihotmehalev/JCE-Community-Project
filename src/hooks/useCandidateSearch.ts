import { useMemo, useState } from "react";
import { isMatchingCandidate } from "../utils/matchingFormat";
import type { AdminPerson } from "../types/admin.types";

export interface CandidateFilters {
  gender: string;
  ageRange: string;
  maritalStatus: string;
  profession: string;
}

export function matchesAgeRange(age: AdminPerson["age"], range: string): boolean {
  if (range === "all") return true;
  if (age === undefined || age === "") return false;
  const number = Number(age);
  if (!Number.isFinite(number)) return false;
  if (range.endsWith("+")) return number >= Number(range.slice(0, -1));
  const [min, max] = range.split("-").map(Number);
  return number >= min && number <= max;
}

export function useCandidateSearch(people: readonly AdminPerson[]) {
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<CandidateFilters>({
    gender: "all", ageRange: "all", maritalStatus: "all", profession: "all",
  });
  const candidates = useMemo(() => {
    const term = search.toLowerCase();
    return people.filter(person =>
      isMatchingCandidate(person) &&
      (!term || person.fullName.toLowerCase().includes(term) || person.email.toLowerCase().includes(term)) &&
      (filters.gender === "all" || person.gender === filters.gender) &&
      (filters.maritalStatus === "all" || person.maritalStatus === filters.maritalStatus) &&
      (filters.profession === "all" || person.profession === filters.profession) &&
      matchesAgeRange(person.age, filters.ageRange),
    );
  }, [people, search, filters]);
  return { search, setSearch, filters, setFilters, candidates };
}
