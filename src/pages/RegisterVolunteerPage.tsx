import { useVolunteerRegistration } from "../components/auth/volunteer-registration/useVolunteerRegistration";
import VolunteerRegistrationFields from "../components/auth/volunteer-registration/VolunteerRegistrationFields";
import RegisterLayout from "../components/layout/RegisterLayout";
import CustomAlert from "../components/ui/CustomAlert";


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
