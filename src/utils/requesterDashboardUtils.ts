import type {
  DashboardVolunteer,
  RequesterProfile,
  SharedProfileConfig,
} from "../types/requesterDashboard.types";

function asStringArray(value: string | string[] | undefined): string[] {
  if (Array.isArray(value)) return value;
  return value ? [value] : [];
}

function extractTimePeriod(timeSlot: string): string {
  const match = timeSlot.match(/^([^(]+)/);
  return match ? match[1].trim() : timeSlot;
}

export function calculateCompatibilityScore(
  requester: RequesterProfile,
  volunteer: DashboardVolunteer,
): number {
  let score = 0;
  let maxScore = 0;

  const requesterFrequency = asStringArray(
    typeof requester.frequency === "string" || Array.isArray(requester.frequency)
      ? requester.frequency
      : undefined,
  );
  const volunteerDaysCount = volunteer.availableDays?.length ?? 0;
  if (requester.frequency && (volunteer.availableDays || volunteer.frequency)) {
    maxScore += 3;
    const validFrequencies = requesterFrequency.filter(value => value !== "אחר");
    validFrequencies.forEach(frequency => {
      if (frequency === "פעם בשבוע" && volunteerDaysCount >= 1) score += 1.5;
      if (frequency === "פעמיים בשבוע" && volunteerDaysCount >= 2) score += 1.5;
    });
  }

  const requesterTimes = asStringArray(
    typeof requester.preferredTimes === "string" || Array.isArray(requester.preferredTimes)
      ? requester.preferredTimes
      : undefined,
  );
  const volunteerHours = asStringArray(volunteer.availableHours);
  if (requester.preferredTimes && volunteer.availableHours) {
    maxScore += 4;
    const validTimes = requesterTimes.filter(value => value !== "אחר");
    const volunteerPeriods = volunteerHours.map(extractTimePeriod);
    const matchingPeriods = validTimes.filter(time =>
      volunteerPeriods.some(period => period === time),
    );
    if (matchingPeriods.length >= 2) score += 4;
  }

  return maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;
}

export function sortVolunteersByCompatibility(
  volunteers: readonly DashboardVolunteer[],
  requester: RequesterProfile,
): DashboardVolunteer[] {
  return volunteers
    .map(volunteer => ({
      ...volunteer,
      compatibilityScore: calculateCompatibilityScore(requester, volunteer),
    }))
    .sort((left, right) => (right.compatibilityScore ?? 0) - (left.compatibilityScore ?? 0));
}

export function formatRequesterDashboardValue(value: unknown): string {
  if (Array.isArray(value)) return value.join(", ");
  if (typeof value === "boolean") return value ? "כן" : "לא";
  if (value === null || value === undefined || value === "") return "—";
  return String(value);
}

export function getShareableProfileFields(
  profile: Record<string, unknown>,
  config: SharedProfileConfig | null,
): Array<{ key: string; label: string; value: string }> {
  if (!config) return [];

  return Object.entries(profile).flatMap(([key, value]) => {
    const field = config.customFields.find(
      candidate => candidate.name === key && candidate.shareWithPartner === true,
    );
    return field ? [{
      key,
      label: field.label,
      value: formatRequesterDashboardValue(value),
    }] : [];
  });
}
