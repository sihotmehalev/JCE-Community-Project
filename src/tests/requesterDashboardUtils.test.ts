import { describe, expect, test } from "vitest";
import {
  calculateCompatibilityScore,
  formatRequesterDashboardValue,
  getShareableProfileFields,
  sortVolunteersByCompatibility,
} from "../utils/requesterDashboardUtils";
import type { DashboardVolunteer, RequesterProfile } from "../types/requesterDashboard.types";

const requester: RequesterProfile = {
  frequency: ["פעם בשבוע"],
  preferredTimes: ["בוקר", "ערב"],
};

const volunteer = (
  id: string,
  availableDays: string[],
  availableHours: string[],
): DashboardVolunteer => ({
  id,
  fullName: id,
  availableDays,
  availableHours,
});

describe("requester dashboard utilities", () => {
  test("scores frequency and schedule compatibility and sorts the best fit first", () => {
    const goodFit = volunteer("good-fit", ["ראשון"], ["בוקר (09:00)", "ערב (18:00)"]);
    const partialFit = volunteer("partial-fit", ["ראשון"], ["בוקר (09:00)"]);

    expect(calculateCompatibilityScore(requester, goodFit)).toBe(79);
    expect(calculateCompatibilityScore(requester, partialFit)).toBe(21);
    expect(sortVolunteersByCompatibility([partialFit, goodFit], requester).map(person => person.id))
      .toEqual(["good-fit", "partial-fit"]);
  });

  test("ignores 'other' preferences and formats optional profile values", () => {
    expect(calculateCompatibilityScore(
      { frequency: ["אחר"], preferredTimes: ["אחר"] },
      volunteer("none", [], []),
    )).toBe(0);
    expect(formatRequesterDashboardValue(["א", "ב"])).toBe("א, ב");
    expect(formatRequesterDashboardValue(false)).toBe("לא");
    expect(formatRequesterDashboardValue(undefined)).toBe("—");
  });

  test("returns only custom profile fields explicitly shared with the requester", () => {
    expect(getShareableProfileFields(
      { hobby: "gardening", privateNote: "private" },
      {
        customFields: [
          { name: "hobby", label: "תחביב", shareWithPartner: true },
          { name: "privateNote", label: "הערה", shareWithPartner: false },
        ],
      },
    )).toEqual([{ key: "hobby", label: "תחביב", value: "gardening" }]);
  });
});
