import { memo } from "react";

import AdminCustomFields from "./AdminCustomFields";
import AgreementFields from "./AgreementFields";
import CredentialsFields from "./CredentialsFields";
import PersonalFields from "./PersonalFields";
import PreferencesFields from "./PreferencesFields";
import SupportFields from "./SupportFields";

import { INPUT_CLASS_NAME } from "../../../utils/requesterFormData";

import type { RequesterFormConfig } from "../../../types/requesterRegistration.types";

interface RequesterRegistrationFieldsProps {
  adminConfig: RequesterFormConfig;
  adminConfigLoading: boolean;
}
export const RequesterRegistrationFields = memo(
  function RequesterRegistrationFields({
    adminConfig,
    adminConfigLoading,
  }: RequesterRegistrationFieldsProps) {
    return (
      <div className="max-w-[400px] mx-auto space-y-4">
        <CredentialsFields />
        <PersonalFields />
        <SupportFields />
        <PreferencesFields />
        <AgreementFields />
        {!adminConfigLoading && (
          <>
            <AdminCustomFields fields={adminConfig.customFields} />
            {!adminConfig.hideNoteField && (
              <div className="space-y-1">
                <label
                  htmlFor="note"
                  className="block text-sm font-medium text-orange-700"
                >
                  משהו מהלב... (אופציונלי)
                </label>
                <textarea
                  name="note"
                  id="note"
                  placeholder="כל דבר שתרצה/י להוסיף..."
                  rows={3}
                  className={INPUT_CLASS_NAME}
                />
              </div>
            )}
          </>
        )}
      </div>
    );
  },
);
