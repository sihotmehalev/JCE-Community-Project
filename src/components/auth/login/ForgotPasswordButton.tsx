import type { MouseEvent } from "react";
import { LOGIN_FIELDS, readFormField } from "../../../consts/loginFields";

interface ForgotPasswordButtonProps {
  disabled: boolean;
  onResetPassword: (email: string) => void;
}

export function ForgotPasswordButton({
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
}
