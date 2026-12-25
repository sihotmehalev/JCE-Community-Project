import { Suspense, useCallback, useState } from "react";

import DashboardNavigation from "../components/admin/dashboard/DashboardNavigation";
import FormCustomizationTab from "../components/admin/dashboard/FormCustomizationTab";
import ManualMatchingTab from "../components/admin/dashboard/ManualMatchingTab";
import MatchSupervisionTab from "../components/admin/dashboard/MatchSupervisionTab";
import MatchApprovalsTab from "../components/admin/dashboard/MatchApprovalsTab";
import VolunteerApprovalsTab from "../components/admin/dashboard/VolunteerApprovalsTab";
import UserManagementTab from "../components/admin/dashboard/UserManagementTab";
import EventCreation from "../components/admin/event-management/AdminAddEvent";
import AdminEventList from "../components/admin/event-management/AdminEventList";
import Button from "../components/ui/Button";
import LoadingSpinner from "../components/ui/LoadingSpinner";

import { useAdminDashboardData } from "../hooks/useAdminDashboardData";

import { lazyPage } from "../utils/lazyPage";

import type { AdminTab } from "../types/admin.types";

// The charting library is large and only this tab draws charts.
const AdminAnalyticsTab = lazyPage(() => import("../components/analytics/AnalyticsTab"));

export default function AdminDashboardPage() {
  const [activeTab, setActiveTab] = useState<AdminTab>("matching");
  const { status, data, retry } = useAdminDashboardData();
  const showUsersTab = useCallback(() => setActiveTab("users"), []);
  if (status === "loading") return <LoadingSpinner />;

  if (status === "error") {
    return (
      <div className="p-6 text-center">
        <p role="alert" className="text-red-600 mb-4">
          שגיאה בטעינת המידע
        </p>
        <Button onClick={retry}>נסה שוב</Button>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 space-y-6 mt-[-1rem] sm:mt-[-2rem]">
      <h2 className="text-2xl sm:text-3xl font-bold text-orange-800 text-center">
        לוח ניהול
      </h2>
      <DashboardNavigation
        activeTab={activeTab}
        onSelect={setActiveTab}
        data={data}
      />
      <div hidden={activeTab !== "EventCreation"}>
        {activeTab === "EventCreation" && <EventCreation />}
      </div>
      <div hidden={activeTab !== "EventList"}>
        {activeTab === "EventList" && <AdminEventList />}
      </div>

      <div hidden={activeTab !== "users"}>
        <UserManagementTab
          users={data.allUsers}
          requesterFormConfig={data.requesterFormConfig}
          volunteerFormConfig={data.volunteerFormConfig}
          isActive={activeTab === "users"}
          onChatRequested={showUsersTab}
        />
      </div>

      <div hidden={activeTab !== "volunteers"}>
        <VolunteerApprovalsTab
          volunteers={data.volunteers}
          formConfig={data.volunteerFormConfig}
        />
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
      {/* Keep filters and selections when visiting another tab, without lifting their state. */}
      <div hidden={activeTab !== "matching"}>
        <ManualMatchingTab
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

      <div hidden={activeTab !== "formCustomization"}>
        <FormCustomizationTab
          requesterFormConfig={data.requesterFormConfig}
          volunteerFormConfig={data.volunteerFormConfig}
        />
      </div>
      <div hidden={activeTab !== "analytics"}>
        {activeTab === "analytics" && (
          <Suspense fallback={<LoadingSpinner />}>
            <AdminAnalyticsTab />
          </Suspense>
        )}
      </div>
    </div>
  );
}
