import { useSearchParams } from "react-router";
import LoadingSpinner from "../ui/LoadingSpinner";
import ChatPanel from "../ui/ChatPanel";
import CustomAlert from "../ui/CustomAlert";
import VolunteerDashboardHeader from "./VolunteerDashboardHeader";
import { useVolunteerDashboard } from "../../hooks/useVolunteerDashboard";
import { useVolunteerChat } from "../../hooks/useVolunteerChat";
import VolunteerDashboardTabs from "./VolunteerDashboardTabs";
import VolunteerMatchCard from "./VolunteerMatchCard";
import VolunteerRequestSections from "./VolunteerRequestSections";

export default function VolunteerDashboard() {
  const [searchParams] = useSearchParams();
  const {
    authChecked,
    user,
    loading,
    volProfile,
    personal,
    isAvailable,
    direct,
    pool,
    matches,
    adminApprovalRequests,
    activeTab,
    setActiveTab,
    alertMessage,
    setAlertMessage,
    flipPersonal,
    toggleAvailability,
    handleRequestAction,
    handleScheduleSession,
  } = useVolunteerDashboard();
  const {
    activeMatchId,
    messages,
    newMsg,
    setNewMsg,
    showAdminChatPanel,
    adminMessages,
    adminNewMsg,
    setAdminNewMsg,
    closeAdminChat,
    closeChat,
    openChat,
    sendMessage,
    openAdminChat,
    sendAdminMessage,
  } = useVolunteerChat({
    user,
    matches,
    volProfile,
    requestedChatId: searchParams.get("chatWith"),
    setAlertMessage,
  });

  if (!authChecked || loading || !user) {
    return <LoadingSpinner />;
  }

  return (
    <div className="p-6">
      <VolunteerDashboardHeader
        profile={volProfile}
        userId={user.uid}
        isAvailable={isAvailable}
        personal={personal}
        onOpenAdminChat={openAdminChat}
        onToggleAvailability={toggleAvailability}
        onTogglePersonal={flipPersonal}
      />
      <VolunteerDashboardTabs
        personal={personal}
        activeTab={activeTab}
        directCount={direct.length}
        poolCount={pool.length}
        adminApprovalCount={adminApprovalRequests.length}
        activeMatchCount={matches.length}
        onTabChange={setActiveTab}
      />
      <div className="mt-6">
        {activeTab === "activeMatches" ? (
          <>
            <h2 className="mb-2 text-xl font-semibold text-orange-800">
              שיבוצים פעילים
            </h2>
            {matches.length > 0 ? (
              <div className="space-y-4">
                {matches.map((match) => (
                  <VolunteerMatchCard
                    key={match.id}
                    match={match}
                    onOpenChat={openChat}
                    onCloseChat={closeChat}
                    activeMatchId={activeMatchId}
                    handleScheduleSession={handleScheduleSession}
                  />
                ))}
              </div>
            ) : (
              <p className="rounded-lg border border-orange-100 bg-orange-100 px-6 py-4 text-orange-700">
                אין שיבוצים פעילים
              </p>
            )}
          </>
        ) : (
          <VolunteerRequestSections
            personal={personal}
            activeTab={activeTab}
            directRequests={direct}
            openRequests={pool}
            adminApprovalRequests={adminApprovalRequests}
            onAction={handleRequestAction}
          />
        )}
      </div>
      <ChatPanel
        isOpen={!!activeMatchId}
        onClose={closeChat}
        messages={messages}
        newMsg={newMsg}
        setNewMsg={setNewMsg}
        onSend={sendMessage}
        chatPartnerName={matches.find(m => m.id === activeMatchId)?.requester?.fullName || 'שיחה'}
        currentUserId={user.uid}
      />
        {/* Admin Chat Panel */}
      <ChatPanel
        isOpen={showAdminChatPanel}
        onClose={closeAdminChat}
        messages={adminMessages}
        newMsg={adminNewMsg}
        setNewMsg={setAdminNewMsg}
        onSend={sendAdminMessage}
        chatPartnerName={'מנהל'}
        currentUserId={user.uid}
      />

      <CustomAlert
        message={alertMessage?.message}
        onClose={() => setAlertMessage(null)}
        type={alertMessage?.type}
      />
    </div>
  );
}
