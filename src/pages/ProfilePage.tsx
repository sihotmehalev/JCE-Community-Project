import { ReactNode } from "react";

import { Edit3, Save, User, X } from "lucide-react";

import LoadingSpinner from "../components/ui/LoadingSpinner";
import ProfileAlert from "../components/profile/ProfileAlert";
import ProfileSection from "../components/profile/ProfileSection";

import Button from "../components/ui/Button";

import { useProfile } from "../hooks/useProfile";

import { LOAD_ERROR_MESSAGE } from "../consts/profileForm";
import { ROLE_BADGE_CLASS_NAMES, ROLE_LABELS } from "../consts/profileFields";

import type { UserRole } from "../types/userRole.types";

export default function ProfilePage() {
  const {
    status,
    role,
    profile,
    sections,
    isEditing,
    saving,
    message,
    startEditing,
    cancelEditing,
    dismissMessage,
    handleSubmit,
  } = useProfile();

  if (status === "loading") return <LoadingSpinner />;

  const ready = status === "ready";

  return (
    <form
      onSubmit={handleSubmit}
      className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-blue-50"
    >
      <ProfileHeader role={role}>
        {ready && (
          <ProfileActions
            isEditing={isEditing}
            saving={saving}
            onEdit={startEditing}
            onCancel={cancelEditing}
          />
        )}
      </ProfileHeader>

      <div className="px-4 lg:px-8 py-8">
        <ProfileAlert
          message={ready ? message : LOAD_ERROR_MESSAGE}
          onDismiss={dismissMessage}
        />
        {ready && (
          <fieldset disabled={saving} className="min-w-0">
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
              {sections.map((view) => (
                <ProfileSection
                  key={view.section.id}
                  view={view}
                  profile={profile}
                  isEditing={isEditing}
                />
              ))}
            </div>
          </fieldset>
        )}
      </div>
    </form>
  );
}

interface ProfileActionsProps {
  isEditing: boolean;
  saving: boolean;
  onEdit: () => void;
  onCancel: () => void;
}

const ACTION_CLASS_NAME =
  "px-6 py-3 rounded-xl font-semibold transition-all duration-200 flex items-center gap-2";

// Distinct keys make React create new buttons, so the edit click cannot turn
// into a submit when the same element would otherwise become "Save".
const ProfileActions = ({
  isEditing,
  saving,
  onEdit,
  onCancel,
}: ProfileActionsProps) => {
  if (!isEditing) {
    return (
      <Button
        key="edit"
        type="button"
        onClick={onEdit}
        className={`bg-orange-500 hover:bg-orange-600 text-white shadow-lg hover:shadow-xl ${ACTION_CLASS_NAME}`}
      >
        <Edit3 className="w-4 h-4" /> ערוך פרופיל
      </Button>
    );
  }

  return (
    <>
      <Button
        key="save"
        type="submit"
        disabled={saving}
        className={`bg-green-600 hover:bg-green-700 text-white shadow-lg hover:shadow-xl ${ACTION_CLASS_NAME}`}
      >
        <Save className="w-4 h-4" /> {saving ? "שומר..." : "שמור שינויים"}
      </Button>
      <Button
        key="cancel"
        type="button"
        variant="outline"
        onClick={onCancel}
        disabled={saving}
        className={`border-2 border-gray-300 hover:border-gray-400 hover:bg-gray-50 ${ACTION_CLASS_NAME}`}
      >
        <X className="w-4 h-4" /> בטל
      </Button>
    </>
  );
};

interface ProfileHeaderProps {
  role: UserRole | null;
  children?: ReactNode;
}

const ProfileHeader = ({ role, children }: ProfileHeaderProps) => {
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
};

interface RoleBadgeProps {
  role: UserRole;
}

const RoleBadge = ({ role }: RoleBadgeProps) => {
  return (
    <div
      className={`inline-flex items-center px-4 py-2 rounded-full text-sm font-semibold border ${ROLE_BADGE_CLASS_NAMES[role]}`}
    >
      {ROLE_LABELS[role]}
    </div>
  );
};
