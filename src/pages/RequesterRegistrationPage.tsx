import CustomAlert from "../components/ui/CustomAlert";
import RegisterLayout from "../components/layout/RegisterLayout";
import { RequesterRegistrationFields } from "../components/auth/requester-registration/RequesterRegistrationFields";
import { useRequesterRegistration } from "../components/auth/requester-registration/useRequesterRegistration";

export default function RequesterRegistrationPage() {
  const {
    alert,
    adminConfig,
    adminConfigLoading,
    loading,
    handleSubmit,
    dismissAlert,
  } = useRequesterRegistration();

  return (
    <>
      <RegisterLayout
        title="הרשמה כפונה"
        onSubmit={handleSubmit}
        loading={loading || adminConfigLoading}
      >
        <RequesterRegistrationFields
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
