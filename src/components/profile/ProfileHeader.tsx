import { User } from "lucide-react";
import RoleBadge from "./RoleBadge";
import type { ReactNode } from "react";
import type { UserRole } from "../../utils/userRole";

interface ProfileHeaderProps {
  role: UserRole | null;
  children?: ReactNode;
}

export default function ProfileHeader({ role, children }: ProfileHeaderProps) {
  return (
    <div className="sticky top-0 z-10 bg-white/80 backdrop-blur-lg border-b border-gray-200 shadow-sm">
      <div className="px-4 lg:px-8 py-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-gradient-to-br from-orange-500 to-red-500 rounded-full flex items-center justify-center shadow-lg">
              <User className="w-8 h-8 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-800 mb-1">
                הפרופיל שלי
              </h1>
              {role && <RoleBadge role={role} />}
            </div>
          </div>
          <div className="flex gap-3 items-center">{children}</div>
        </div>
      </div>
    </div>
  );
}
