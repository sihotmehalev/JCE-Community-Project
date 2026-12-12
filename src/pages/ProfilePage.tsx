import LoadingSpinner from "../components/ui/LoadingSpinner";
import ProfileActions from "../components/profile/ProfileActions";
import ProfileAlert from "../components/profile/ProfileAlert";
import ProfileHeader from "../components/profile/ProfileHeader";
import ProfileSection from "../components/profile/ProfileSection";
import { LOAD_ERROR_MESSAGE } from "../components/profile/profileForm";
import { useProfile } from "../components/profile/useProfile";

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
