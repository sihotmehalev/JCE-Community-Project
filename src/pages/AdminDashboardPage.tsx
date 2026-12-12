import { useState } from "react";
import DashboardNavigation from "../components/admin/dashboard/DashboardNavigation";
import LegacyAdminTabs from "../components/admin/dashboard/LegacyAdminTabs";
import ManualMatchingTab from "../components/admin/dashboard/ManualMatchingTab";
import MatchSupervisionTab from "../components/admin/dashboard/MatchSupervisionTab";
import MatchApprovalsTab from "../components/admin/dashboard/MatchApprovalsTab";
import VolunteerApprovalsTab from "../components/admin/dashboard/VolunteerApprovalsTab";
import UserManagementTab from "../components/admin/dashboard/UserManagementTab";
import { useAdminDashboardData } from "../components/admin/dashboard/useAdminDashboardData";
import type { AdminTab } from "../components/admin/dashboard/types";
import { Button } from "../components/ui/button";
import LoadingSpinner from "../components/ui/LoadingSpinner";

export default function AdminDashboardPage() {
  const [activeTab, setActiveTab] = useState<AdminTab>("matching");
  const { status, data, retry } = useAdminDashboardData();
  if (status === "loading") return <LoadingSpinner />;
  if (status === "error") {
    return (
      <div className="p-6 text-center">
        <p role="alert" className="text-red-600 mb-4">שגיאה בטעינת המידע</p>
        <Button onClick={retry}>נסה שוב</Button>
      </div>
    );
  }
  return (
    <div className="p-4 sm:p-6 space-y-6 mt-[-1rem] sm:mt-[-2rem]">
      <h2 className="text-2xl sm:text-3xl font-bold text-orange-800 text-center">לוח ניהול</h2>
      <DashboardNavigation activeTab={activeTab} onSelect={setActiveTab} data={data} />
      {/* Keep filters and selections when visiting another tab, without lifting their state. */}
      <div hidden={activeTab !== "matching"}>
        <ManualMatchingTab requesters={data.requesters} volunteers={data.volunteers} requesterFormConfig={data.requesterFormConfig} volunteerFormConfig={data.volunteerFormConfig} />
      </div>
      <div hidden={activeTab !== "volunteers"}>
        <VolunteerApprovalsTab volunteers={data.volunteers} formConfig={data.volunteerFormConfig} />
      </div>
      <div hidden={activeTab !== "approvals"}>
        <MatchApprovalsTab
          requests={data.pendingRequests}
          requesters={data.requesters}
          volunteers={data.volunteers}
          requesterFormConfig={data.requesterFormConfig}
          volunteerFormConfig={data.volunteerFormConfig}
        />
      </div>
      <div hidden={activeTab !== "matches"}>
        <MatchSupervisionTab
          matches={data.activeMatches}
          requesterFormConfig={data.requesterFormConfig}
          volunteerFormConfig={data.volunteerFormConfig}
        />
      </div>
      <div hidden={activeTab !== "users"}>
        <UserManagementTab
          users={data.allUsers}
          requesterFormConfig={data.requesterFormConfig}
          volunteerFormConfig={data.volunteerFormConfig}
          isActive={activeTab === "users"}
        />
      </div>
      <LegacyAdminTabs activeTab={activeTab} data={data} />
    </div>
  );
}
