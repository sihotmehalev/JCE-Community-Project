import type { AdminPerson } from "../types/admin.types";

export function formatAdminValue(value: unknown): string {
  if (Array.isArray(value)) return value.join(", ");
  if (typeof value === "boolean") return value ? "כן" : "לא";
  if (value === null || value === undefined || value === "") return "—";
  return String(value);
}

export function getRequesterDisplayName(requester: AdminPerson | undefined | null): string {
  if (!requester) return "";
  const extra = [requester.behalfName, requester.behalfDetails]
    .filter((value): value is string => typeof value === "string" && value.trim() !== "");
  return extra.length ? `${requester.fullName} (עבור: ${extra.join(", ")})` : requester.fullName;
}

export function isMatchingCandidate(person: AdminPerson): boolean {
  return person.role === "requester"
    ? !person.activeMatchId && person.personal
    : person.approved === "true" && !person.personal;
}
