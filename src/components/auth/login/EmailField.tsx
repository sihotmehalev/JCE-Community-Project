import { memo } from "react";
import { INPUT_CLASS_NAME, LOGIN_FIELDS } from "../../../consts/loginFields";

// Uncontrolled and memoized: typing never re-renders React components.
export const EmailField = memo(function EmailField() {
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
