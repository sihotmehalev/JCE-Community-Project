import { memo } from "react";
import { Link } from "react-router";

import Card from "../components/ui/card";
import CardContent from "../components/ui/CardContent";
import CustomAlert from "../components/ui/CustomAlert";

import { useLogin } from "../hooks/useLogin";

import PasswordField from "../components/auth/login/PasswordField";

import { readFormField, LOGIN_FIELDS } from "../consts/loginFields";

import { INPUT_CLASS_NAME } from "../utils/requesterFormData";

import type { SubmitEvent, MouseEvent, SVGProps } from "react";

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

interface LoginFormProps {
  loading: boolean;
  onLogin: (email: string, password: string) => void;
  onResetPassword: (email: string) => void;
}

// Memoized so showing or dismissing an alert does not re-render the form.
const LoginForm = memo(function LoginForm({
  loading,
  onLogin,
  onResetPassword,
}: LoginFormProps) {
  const handleSubmit = (event: SubmitEvent<HTMLFormElement>): void => {
    event.preventDefault();
    const form = event.currentTarget;
    onLogin(
      readFormField(form, LOGIN_FIELDS.email),
      readFormField(form, LOGIN_FIELDS.password),
    );
  };

  return (
    <form className="space-y-5" onSubmit={handleSubmit}>
      <EmailField />
      <div className="max-w-[300px] mx-auto">
        <PasswordField />
        <ForgotPasswordButton
          disabled={loading}
          onResetPassword={onResetPassword}
        />
      </div>
      <LoginSubmitButton loading={loading} />
    </form>
  );
});

const OrDivider = memo(function OrDivider() {
  return (
    <div className="relative flex py-5 items-center">
      <div className="flex-grow border-t border-orange-200"></div>
      <span className="flex-shrink mx-4 text-orange-700 text-sm">או</span>
      <div className="flex-grow border-t border-orange-200"></div>
    </div>
  );
});

const LINK_CLASS_NAME =
  "text-orange-600 hover:text-orange-700 underline font-medium";

const RegisterLinks = memo(function RegisterLinks() {
  return (
    <p className="mt-6 text-center text-sm text-orange-700">
      אין לך חשבון עדיין? <br />
      <Link to="/register-requester" className={LINK_CLASS_NAME}>
        הרשמה כפונה
      </Link>
      <br />
      <Link to="/register-volunteer" className={LINK_CLASS_NAME}>
        הרשמה כמתנדב
      </Link>
    </p>
  );
});

interface GoogleSignInButtonProps {
  disabled: boolean;
  onSignIn: () => void;
}

const GoogleSignInButton = memo(function GoogleSignInButton({
  disabled,
  onSignIn,
}: GoogleSignInButtonProps) {
  return (
    <div className="max-w-[300px] mx-auto">
      <button
        type="button"
        onClick={() => onSignIn()}
        disabled={disabled}
        className="w-full flex items-center justify-center px-4 py-3 rounded-lg font-medium text-gray-700 bg-white border-2 border-gray-300 hover:bg-gray-100 focus:ring-2 focus:ring-gray-400/50 focus:ring-offset-2 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <GoogleIcon className="w-5 h-5 ml-1" />
        התחבר עם גוגל
      </button>
    </div>
  );
});
interface LoginSubmitButtonProps {
  loading: boolean;
}

const LoginSubmitButton = memo(function LoginSubmitButton({
  loading,
}: LoginSubmitButtonProps) {
  return (
    <div className="max-w-[300px] mx-auto pt-2">
      <button
        type="submit"
        disabled={loading}
        className="w-full px-4 py-3 rounded-lg font-medium text-white shadow-lg bg-gradient-to-r from-orange-400 via-orange-500 to-orange-600 hover:from-orange-500 hover:via-orange-600 hover:to-orange-700 focus:ring-2 focus:ring-orange-400/50 focus:ring-offset-2 transform hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {loading ? "מתחבר..." : "התחבר"}
      </button>
    </div>
  );
});

const EmailField = memo(function EmailField() {
  return (
    <div className="max-w-[300px] mx-auto">
      <div className="relative">
        <label htmlFor="email" className="text-orange-700">
          אימייל
        </label>
        <input
          type="email"
          id="email"
          name={LOGIN_FIELDS.email}
          placeholder="אימייל"
          required
          className={INPUT_CLASS_NAME}
        />
      </div>
    </div>
  );
});

interface ForgotPasswordButtonProps {
  disabled: boolean;
  onResetPassword: (email: string) => void;
}

const ForgotPasswordButton = memo(function ForgotPasswordButton({
  disabled,
  onResetPassword,
}: ForgotPasswordButtonProps) {
  const handleClick = (event: MouseEvent<HTMLButtonElement>): void => {
    const { form } = event.currentTarget;
    onResetPassword(form ? readFormField(form, LOGIN_FIELDS.email) : "");
  };

  return (
    <div className="text-right mt-2">
      <button
        type="button"
        onClick={handleClick}
        disabled={disabled}
        className="text-sm text-orange-700 hover:underline focus:outline-none disabled:opacity-50"
      >
        שכחתי סיסמה
      </button>
    </div>
  );
});

const GoogleIcon = (props: SVGProps<SVGSVGElement>) => {
  return (
    <svg viewBox="0 0 48 48" {...props}>
      <path
        fill="#FFC107"
        d="M43.611,20.083H42V20H24v8h11.303c-1.649,4.657-6.08,8-11.303,8c-6.627,0-12-5.373-12-12s5.373-12,12-12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C12.955,4,4,12.955,4,24s8.955,20,20,20s20-8.955,20-20C44,22.659,43.862,21.35,43.611,20.083z"
      />
      <path
        fill="#FF3D00"
        d="M6.306,14.691l6.571,4.819C14.655,15.108,18.961,12,24,12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C16.318,4,9.656,8.337,6.306,14.691z"
      />
      <path
        fill="#4CAF50"
        d="M24,44c5.166,0,9.86-1.977,13.409-5.192l-6.19-5.238C29.211,35.091,26.715,36,24,36c-5.202,0-9.619-3.317-11.283-7.946l-6.522,5.025C9.505,39.556,16.227,44,24,44z"
      />
      <path
        fill="#1976D2"
        d="M43.611,20.083H42V20H24v8h11.303c-0.792,2.237-2.231,4.166-4.087,5.571l6.19,5.238C42.021,35.596,44,30.138,44,24C44,22.659,43.862,21.35,43.611,20.083z"
      />
    </svg>
  );
};
