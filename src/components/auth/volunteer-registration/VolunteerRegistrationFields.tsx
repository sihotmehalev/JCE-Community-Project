import { memo } from "react";

import AdminCustomFields from "../requester-registration/AdminCustomFields";
import VolunteerAgreementFields from "./VolunteerAgreementFields";
import VolunteerAvailabilityFields from "./VolunteerAvailabilityFields";
import VolunteerCredentialsFields from "./VolunteerCredentialsFields";
import VolunteerMotivationFields from "./VolunteerMotivationFields";
import VolunteerPersonalFields from "./VolunteerPersonalFields";

import type { VolunteerFormConfig } from "../../../types/volunteerRegistration.types";

interface VolunteerRegistrationFieldsProps {
  adminConfig: VolunteerFormConfig;
  adminConfigLoading: boolean;
}

const VolunteerRegistrationFields = memo(
  function VolunteerRegistrationFields({
    adminConfig,
    adminConfigLoading,
  }: VolunteerRegistrationFieldsProps) {
    return (
      <div className="max-w-[400px] mx-auto space-y-4">
        <VolunteerCredentialsFields />
        <VolunteerPersonalFields />
        <VolunteerAvailabilityFields />
        <VolunteerMotivationFields />
        {!adminConfigLoading && (
          <AdminCustomFields fields={adminConfig.customFields} />
        )}
        <VolunteerAgreementFields />
      </div>
    );
  },
);

export default VolunteerRegistrationFields;
