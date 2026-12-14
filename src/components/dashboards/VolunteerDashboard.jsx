import { useSearchParams } from "react-router";
import { Button } from "../ui/Button";
import LoadingSpinner from "../ui/LoadingSpinner";
import ChatPanel from "../ui/ChatPanel";
import CustomAlert from "../ui/CustomAlert";
import ChatButton from "../ui/ChatButton";
import { useVolunteerDashboard } from "./useVolunteerDashboard";
import { useVolunteerChat } from "./useVolunteerChat";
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
  const userData = volProfile;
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
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold text-orange-800 flex-grow">
          שלום {userData?.fullName?.split(' ')[0] || ''} 👋
        </h1>
        <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
          <Button
            variant="outline"
            className="w-full sm:w-auto"
            onClick={() => window.location.href = '/profile'}
          >
            הפרופיל שלי
          </Button>
          <ChatButton
            conversationId={volProfile?.conversationsWithAdminId}
            onClick={openAdminChat}
            currentUserId={volProfile?.id || user.uid}
            otherUserId="1"
            variant="outline"
            className="w-full sm:w-auto"
          >
            צאט עם מנהל
          </ChatButton>
        </div>
        <div className="flex-1 hidden sm:block" />
        <div className="flex flex-col sm:flex-row items-center gap-4 mt-2 sm:mt-0 w-full sm:w-auto">
        {/* Availability Toggle */}
        <div className="flex items-center justify-between sm:justify-start gap-2 w-full sm:w-auto">
          <span className="text-sm text-orange-700">זמין</span>
          <button onClick={toggleAvailability} className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors outline-none ring-2 ring-orange-400 ring-offset-2 ${isAvailable ? 'bg-green-600 border-orange-400' : 'bg-gray-200 border-orange-400'}`}>
            <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform border-2 border-orange-400 ${isAvailable ? '-translate-x-1' : '-translate-x-6'}`} />
          </button>
          <span className="text-sm text-orange-700">לא זמין</span>
        </div>
        {/* Personal/Admin Toggle */}
        <div className="flex items-center justify-between sm:justify-start gap-2 w-full sm:w-auto">
          <span className="text-sm text-orange-700">בחירה עצמית</span>
          <button onClick={flipPersonal} className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors outline-none ring-2 ring-orange-400 ring-offset-2 ${personal ? 'bg-orange-600 border-orange-400' : 'bg-gray-200 border-orange-400'}`}>
            <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform border-2 border-orange-400 ${personal ? '-translate-x-1' : '-translate-x-6'}`} />
          </button>
          <span className="text-sm text-orange-700">שיוך ע״י מנהל</span>
        </div>
        </div>
      </div>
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
                    onOpenChat={() => openChat(match.id)}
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
