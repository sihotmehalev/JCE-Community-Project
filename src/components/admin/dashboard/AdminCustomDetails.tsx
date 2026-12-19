import { formatAdminValue } from "../../../utils/matchingFormat";

import type { AdminFormConfig, AdminPerson } from "../../../types/admin.types";

interface AdminCustomDetailsProps {
  user: AdminPerson | undefined;
  config: AdminFormConfig;
  title?: string;
}

export default function AdminCustomDetails({ user, config, title = "מידע נוסף:" }: AdminCustomDetailsProps) {
  if (!user) return null;
  const fields = config.customFields.filter(field => Object.hasOwn(user, field.name));
  if (fields.length === 0) return null;
  return (
    <div className="mt-3 pt-3 border-t border-orange-200">
      <h5 className="font-semibold text-orange-700 mb-1">{title}</h5>
      <div className="space-y-1">
        {fields.map(field => (
          <p key={field.name} className="text-sm text-orange-600">
            <strong>{field.label}:</strong> {formatAdminValue(user[field.name])}
          </p>
        ))}
      </div>
    </div>
  );
}
