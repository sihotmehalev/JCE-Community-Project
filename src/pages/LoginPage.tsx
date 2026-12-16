import Card from "../components/ui/card";
import CardContent from "../components/ui/CardContent";
import CustomAlert from "../components/ui/CustomAlert";

import GoogleSignInButton from "../components/auth/login/GoogleSignInButton";
import LoginForm from "../components/auth/login/LoginForm";
import  OrDivider  from "../components/auth/login/OrDivider";
import  RegisterLinks  from "../components/auth/login/RegisterLinks";

import { useLogin } from "../hooks/useLogin";

export default function LoginPage() {
  const {
    loading,
    alert,
    loginWithEmail,
    loginWithGoogle,
    resetPassword,
    dismissAlert,
  } = useLogin();

  return (
    <div className="flex items-center justify-center p-6">
      <Card className="w-[400px] bg-gradient-to-br from-white to-orange-50/80">
        <CardContent>
          <h2 className="text-2xl font-bold text-center mb-8 text-orange-800">
            התחברות
          </h2>
          <LoginForm
            loading={loading}
            onLogin={loginWithEmail}
            onResetPassword={resetPassword}
          />
          <OrDivider />
          <GoogleSignInButton disabled={loading} onSignIn={loginWithGoogle} />
          <RegisterLinks />
        </CardContent>
      </Card>
      {alert && (
        <CustomAlert
          message={alert.message}
          type={alert.type}
          onClose={dismissAlert}
        />
      )}
    </div>
  );
}
