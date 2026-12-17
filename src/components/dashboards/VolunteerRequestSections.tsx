import { Children, type ReactNode } from "react";
import VolunteerRequestCard from "./VolunteerRequestCard";
import type {
  VolunteerDashboardRequest,
  VolunteerDashboardTab,
  VolunteerRequestAction,
} from "../../types/volunteerDashboard.types";

interface VolunteerRequestSectionsProps {
  personal: boolean;
  activeTab: VolunteerDashboardTab;
  directRequests: VolunteerDashboardRequest[];
  openRequests: VolunteerDashboardRequest[];
  adminApprovalRequests: VolunteerDashboardRequest[];
  onAction: (
    request: VolunteerDashboardRequest,
    action: VolunteerRequestAction,
  ) => void | Promise<void>;
}

interface SectionProps {
  title: string;
  empty: string;
  children: ReactNode;
}

function Section({ title, empty, children }: SectionProps) {
  return (
    <>
      <h2 className="mb-2 text-xl font-semibold text-orange-800">{title}</h2>
      {Children.count(children) > 0
        ? <div className="space-y-4">{children}</div>
        : <p className="rounded-lg border border-orange-100 bg-orange-100 px-6 py-4 text-orange-700">{empty}</p>}
    </>
  );
}

export default function VolunteerRequestSections({
  personal,
  activeTab,
  directRequests,
  openRequests,
  adminApprovalRequests,
  onAction,
}: VolunteerRequestSectionsProps) {
  if (activeTab === "directRequests" && personal) {
    return (
      <Section title="בקשות ישירות" empty="אין בקשות ישירות">
        {directRequests.map((request) => (
          <VolunteerRequestCard
            key={request.id}
            request={request}
            variant="direct"
            onAction={onAction}
          />
        ))}
      </Section>
    );
  }

  if (activeTab === "openRequests" && personal) {
    return (
      <Section title="דפדוף בפונים פתוחים" empty="אין פונים זמינים">
        {openRequests.map((request) => (
          <VolunteerRequestCard
            key={request.id}
            request={request}
            variant="pool"
            onAction={onAction}
          />
        ))}
      </Section>
    );
  }

  if (activeTab === "adminApproval") {
    return (
      <Section
        title="בקשות ממתינות לאישור מנהל"
        empty="אין בקשות הממתינות לאישור"
      >
        {adminApprovalRequests.map((request) => (
          <VolunteerRequestCard
            key={request.id}
            request={request}
            variant="admin_approval"
            onAction={onAction}
          />
        ))}
      </Section>
    );
  }

  return null;
}
