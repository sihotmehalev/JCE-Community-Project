import CustomAlert from "../ui/CustomAlert";
import RegisterLayout from "../layout/RegisterLayout";
import VolunteerRegistrationFields from "./volunteer-registration/VolunteerRegistrationFields";
import { useVolunteerRegistration } from "./volunteer-registration/useVolunteerRegistration";

export default function RegisterVolunteerPage() {
  const {
    alert,
    adminConfig,
    adminConfigLoading,
    loading,
    handleSubmit,
    dismissAlert,
  } = useVolunteerRegistration();

  return (
    <>
      <RegisterLayout
        title="הרשמה כמתנדב"
        onSubmit={handleSubmit}
        loading={loading || adminConfigLoading}
      >
        <VolunteerRegistrationFields
          adminConfig={adminConfig}
          adminConfigLoading={adminConfigLoading}
        />
      </RegisterLayout>
      <CustomAlert
        message={alert?.message}
        onClose={dismissAlert}
        type={alert?.type}
        position="bottom"
      />
    </>
  );
}
