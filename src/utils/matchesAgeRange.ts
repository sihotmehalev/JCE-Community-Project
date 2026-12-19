import type { AdminPerson } from "../types/admin.types";

export const matchesAgeRange = (
  age: AdminPerson["age"],
  range: string,
): boolean => {
  if (range === "all") return true;
  if (age === undefined || age === "") return false;
  const number = Number(age);
  if (!Number.isFinite(number)) return false;
  if (range.endsWith("+")) return number >= Number(range.slice(0, -1));
  const [min, max] = range.split("-").map(Number);
  return number >= min && number <= max;
};
