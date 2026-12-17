import { ROLE_BADGE_CLASS_NAMES, ROLE_LABELS } from "../../consts/profileFields";
import type { UserRole } from "../../utils/userRole";

interface RoleBadgeProps {
  role: UserRole;
}

export default function RoleBadge({ role }: RoleBadgeProps) {
  return (
    <div
      className={`inline-flex items-center px-4 py-2 rounded-full text-sm font-semibold border ${ROLE_BADGE_CLASS_NAMES[role]}`}
    >
      {ROLE_LABELS[role]}
    </div>
  );
}
