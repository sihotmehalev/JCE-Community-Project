import { memo, useState } from "react";

import { Eye, EyeOff } from "lucide-react";

import { INPUT_CLASS_NAME, LOGIN_FIELDS } from "../../../consts/loginFields";

const PASSWORD_INPUT_CLASS_NAME = `${INPUT_CLASS_NAME} pl-10`;

// Owns its visibility state, so toggling re-renders only this field.
export const PasswordField = memo(function PasswordField() {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <label htmlFor="password" className="text-orange-700">
        סיסמה
      </label>
      <input
        type={visible ? "text" : "password"}
        id="password"
        name={LOGIN_FIELDS.password}
        placeholder="סיסמה"
        required
        className={PASSWORD_INPUT_CLASS_NAME}
        autoComplete="current-password"
      />
      <button
        type="button"
        onClick={() => setVisible((prev) => !prev)}
        aria-label={visible ? "הסתר סיסמה" : "הצג סיסמה"}
        className="absolute inset-y-12 left-0 pl-3 flex items-center text-gray-500 opacity-40 hover:opacity-80 transition-opacity duration-200"
      >
        {visible ? <EyeOff size={20} /> : <Eye size={20} />}
      </button>
    </div>
  );
});
export default PasswordField;
