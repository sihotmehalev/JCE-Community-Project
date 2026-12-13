import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { INPUT_CLASS_NAME } from "../requester-registration/requesterFormData";

export default function VolunteerCredentialsFields() {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="space-y-4">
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
          className={INPUT_CLASS_NAME}
        />
      </div>
      <div>
        <label
          htmlFor="password"
          className="block text-sm font-medium text-orange-700"
        >
          סיסמה
        </label>
        <div className="relative">
          <input
            type={showPassword ? "text" : "password"}
            name="password"
            id="password"
            required
            className={`${INPUT_CLASS_NAME} pl-10`}
          />
          <button
            type="button"
            onClick={() => setShowPassword((previous) => !previous)}
            className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-500 opacity-40 hover:opacity-80 transition-opacity duration-200"
            aria-label={showPassword ? "הסתר סיסמה" : "הצג סיסמה"}
          >
            {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
          </button>
        </div>
      </div>
    </div>
  );
}
