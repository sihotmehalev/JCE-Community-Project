import { memo } from "react";

import Button from "../../ui/Button";
import Dropdown from "../../ui/Dropdown";

import type { AdminDashboardData, AdminTab } from "../../../types/admin.types";

interface Group {
  title: string;
  tabs: Array<{ id: AdminTab; label: string }>;
}
interface DashboardNavigationProps {
  activeTab: AdminTab;
  onSelect: (tab: AdminTab) => void;
  data: AdminDashboardData;
}

function DashboardNavigation({
  activeTab,
  onSelect,
  data,
}: DashboardNavigationProps) {
  const groups: Array<Group> = [
    {
      title: "ניהול אירועים",
      tabs: [
        { id: "EventCreation", label: "יצירת אירוע" },
        { id: "EventList", label: "רשימת אירועים" },
      ],
    },
    {
      title: "ניהול משתמשים",
      tabs: [
        { id: "users", label: `כל המשתמשים (${data.allUsers.length})` },
        {
          id: "volunteers",
          label: `מתנדבים לאישור (${data.volunteers.filter((person) => person.approved === "pending").length})`,
        },
      ],
    },
    {
      title: "התאמות",
      tabs: [
        {
          id: "approvals",
          label: `התאמות ממתינות לאישור (${data.pendingRequests.length})`,
        },
        {
          id: "matching",
          label: `התאמה כללית (${data.requesters.filter((person) => !person.activeMatchId).length})`,
        },
        { id: "matches", label: `פיקוח התאמות (${data.activeMatches.length})` },
      ],
    },
  ];
  return (
    <nav
      aria-label="לשוניות ניהול"
      className="flex gap-2 mb-4 justify-center flex-wrap"
    >
      {groups.map((group) => (
        <Dropdown
          key={group.title}
          title={group.title}
          activeTab={activeTab}
          tabsInDropdown={group.tabs.map((tab) => tab.id)}
          customButton={undefined}
        >
          {group.tabs.map((tab) => (
            <Button
              key={tab.id}
              variant={activeTab === tab.id ? "default" : "ghost"}
              onClick={() => onSelect(tab.id)}
              className="w-full text-right justify-end py-2 px-3 text-sm sm:py-3 sm:px-6 sm:text-base mb-1"
            >
              {tab.label}
            </Button>
          ))}
        </Dropdown>
      ))}
      <Button
        variant={activeTab === "formCustomization" ? "default" : "outline"}
        onClick={() => onSelect("formCustomization")}
        className="h-12 sm:h-14 px-4"
      >
        שינוי תנאי הרשמה
      </Button>
      <Button
        variant={activeTab === "analytics" ? "default" : "outline"}
        onClick={() => onSelect("analytics")}
        className="h-12 sm:h-14 px-4"
      >
        סטטיסטיקה
      </Button>
    </nav>
  );
}

export default memo(DashboardNavigation);
