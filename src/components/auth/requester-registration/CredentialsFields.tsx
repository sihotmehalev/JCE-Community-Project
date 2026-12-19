import { INPUT_CLASS_NAME } from "../../../utils/requesterFormData";

import PasswordField from "../login/PasswordField";

export default function CredentialsFields() {
  return (
    <section className="space-y-4" aria-label="פרטי התחברות">
      <div>
        <label
          htmlFor="email"
          className="block text-sm font-medium text-orange-700"
        >
          אימייל
        </label>
        <input
          type="email"
          name="email"
          id="email"
          required
          autoComplete="email"
          className={INPUT_CLASS_NAME}
        />
      </div>
      <PasswordField />
    </section>
  );
}
