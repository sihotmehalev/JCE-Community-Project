import type { VolunteerDashboardTab } from "../../types/volunteerDashboard.types";
import Card from "../ui/card";

interface VolunteerDashboardTabsProps {
  personal: boolean;
  activeTab: VolunteerDashboardTab;
  directCount: number;
  poolCount: number;
  adminApprovalCount: number;
  activeMatchCount: number;
  onTabChange: (tab: VolunteerDashboardTab) => void;
}

const TAB_CLASS =
  "p-2 text-center text-xs font-medium focus:outline-none sm:p-4 sm:text-sm";

function getTabClass(active: boolean): string {
  return `${TAB_CLASS} ${
    active
      ? "border-b-2 border-orange-500 text-orange-600"
      : "text-gray-500 hover:text-gray-700"
  }`;
}

export default function VolunteerDashboardTabs({
  personal,
  activeTab,
  directCount,
  poolCount,
  adminApprovalCount,
  activeMatchCount,
  onTabChange,
}: VolunteerDashboardTabsProps) {
  return (
    <Card className="mb-6">
      <div className="flex flex-wrap border-b border-gray-200">
        {personal && (
          <>
            <button
              type="button"
              aria-pressed={activeTab === "directRequests"}
              onClick={() => onTabChange("directRequests")}
              className={`flex-1 ${getTabClass(activeTab === "directRequests")}`}
            >
              בקשות ישירות ({directCount})
            </button>
            <button
              type="button"
              aria-pressed={activeTab === "openRequests"}
              onClick={() => onTabChange("openRequests")}
              className={`flex-1 ${getTabClass(activeTab === "openRequests")}`}
            >
              דפדוף בפונים ({poolCount})
            </button>
            <button
              type="button"
              aria-pressed={activeTab === "adminApproval"}
              onClick={() => onTabChange("adminApproval")}
              className={`flex-1 ${getTabClass(activeTab === "adminApproval")}`}
            >
              בקשות ממתינות לאישור מנהל ({adminApprovalCount})
            </button>
          </>
        )}
        <button
          type="button"
          aria-pressed={activeTab === "activeMatches"}
          onClick={() => onTabChange("activeMatches")}
          className={`${personal ? "flex-1" : ""} ${getTabClass(activeTab === "activeMatches")}`}
        >
          שיבוצים פעילים ({activeMatchCount})
        </button>
      </div>
    </Card>
  );
}
