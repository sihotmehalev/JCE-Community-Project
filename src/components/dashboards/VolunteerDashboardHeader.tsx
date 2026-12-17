import { memo } from "react";
import  Button  from "../ui/Button";
import ChatButton from "../ui/ChatButton";
import type { VolunteerDashboardProfile } from "../../types/volunteerDashboard.types";

interface VolunteerDashboardHeaderProps {
  profile: VolunteerDashboardProfile;
  userId: string;
  isAvailable: boolean;
  personal: boolean;
  onOpenAdminChat: () => void;
  onToggleAvailability: () => void;
  onTogglePersonal: () => void;
}

export default memo(function VolunteerDashboardHeader({
  profile, userId, isAvailable, personal,
  onOpenAdminChat, onToggleAvailability, onTogglePersonal,
}: VolunteerDashboardHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 mb-6">
      <h1 className="text-2xl sm:text-3xl font-bold text-orange-800 flex-grow">
        שלום {profile.fullName?.split(" ")[0] || ""} 👋
      </h1>
      <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
        <Button
          variant="outline"
          className="w-full sm:w-auto"
          onClick={() => window.location.assign("/profile")}
        >
          הפרופיל שלי
        </Button>
        <ChatButton
          conversationId={profile.conversationsWithAdminId}
          onClick={onOpenAdminChat}
          currentUserId={profile.id || userId}
          otherUserId="1"
          variant="outline"
          className="w-full sm:w-auto"
        >
          צאט עם מנהל
        </ChatButton>
      </div>
      <div className="flex-1 hidden sm:block" />
      <div className="flex flex-col sm:flex-row items-center gap-4 mt-2 sm:mt-0 w-full sm:w-auto">
        <div className="flex items-center justify-between sm:justify-start gap-2 w-full sm:w-auto">
          <span className="text-sm text-orange-700">זמין</span>
          <button type="button" aria-label="זמין" aria-pressed={isAvailable} onClick={onToggleAvailability} className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors outline-none ring-2 ring-orange-400 ring-offset-2 border-orange-400 ${isAvailable ? "bg-green-600" : "bg-gray-200"}`}>
            <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform border-2 border-orange-400 ${isAvailable ? "-translate-x-1" : "-translate-x-6"}`} />
          </button>
          <span className="text-sm text-orange-700">לא זמין</span>
        </div>
        <div className="flex items-center justify-between sm:justify-start gap-2 w-full sm:w-auto">
          <span className="text-sm text-orange-700">בחירה עצמית</span>
          <button type="button" aria-label="בחירה עצמית" aria-pressed={personal} onClick={onTogglePersonal} className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors outline-none ring-2 ring-orange-400 ring-offset-2 border-orange-400 ${personal ? "bg-orange-600" : "bg-gray-200"}`}>
            <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform border-2 border-orange-400 ${personal ? "-translate-x-1" : "-translate-x-6"}`} />
          </button>
          <span className="text-sm text-orange-700">שיוך ע״י מנהל</span>
        </div>
      </div>
    </div>
  );
});
