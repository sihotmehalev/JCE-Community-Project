import { memo } from "react";

import { EmailField } from "./EmailField";
import { ForgotPasswordButton } from "./ForgotPasswordButton";

import { LOGIN_FIELDS, readFormField } from "../../../consts/loginFields";

import LoginSubmitButton from "./LoginSubmitButton";
import PasswordField from "./PasswordField";

import type { SubmitEvent } from "react";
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

export default LoginForm;
