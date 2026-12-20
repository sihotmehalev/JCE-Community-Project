// AI disabled: uncomment to restore the AI advice tab.
// import { Sparkles } from "lucide-react";
import Button from "../ui/Button";
import EmergencyButton from "../EmergencyButton/EmergencyButton";
import LoadingSpinner from "../ui/LoadingSpinner";
import Card from "../ui/card";
import ChatPanel from "../ui/ChatPanel";
import CustomAlert from "../ui/CustomAlert";
import ChatButton from "../ui/ChatButton";
// AI disabled:
// import LifeAdvice from "./LifeAdvice";
import RequesterAdminApprovalCard from "./RequesterAdminApprovalCard";
import RequesterEmptyState from "./RequesterEmptyState";
import RequesterMatchCard from "./RequesterMatchCard";
import RequesterVolunteerCard from "./RequesterVolunteerCard";
import { useRequesterDashboard } from "../../hooks/useRequesterDashboard";

export default function RequesterDashboard() {
  const dashboard = useRequesterDashboard();
  const {
    authChecked,
    user,
    loading,
    requestProfile,
    // AI disabled:
    // requesterFormConfig,
    personal,
    sortedVolunteers,
    adminApprovalRequests,
    activeMatch,
    activeMatchId,
    messages,
    newMsg,
    setNewMsg,
    requestLoading,
    pendingRequests,
    activeTab,
    setActiveTab,
    alertMessage,
    setAlertMessage,
    showAdminChatPanel,
    adminMessages,
    adminNewMsg,
    setAdminNewMsg,
    userStatus,
    statusColorClass,
  } = dashboard;

  if (!authChecked || loading || !user) {
    return <LoadingSpinner />;
  }

  return (
    <div className="p-4 sm:p-6">
      <div className="mb-6 flex flex-col items-start gap-3 sm:flex-row sm:items-center">
        <h1 className="flex-grow text-2xl font-bold text-orange-800 sm:text-3xl">
          שלום {typeof requestProfile?.fullName === "string"
            ? requestProfile.fullName.split(" ")[0]
            : ""} 👋
        </h1>
        <p className={`mb-2 text-sm font-semibold sm:mb-0 sm:text-base ${statusColorClass}`}>
          סטטוס: {userStatus}
        </p>
        <Button
          type="button"
          variant="outline"
          className="mr-0 w-full sm:mr-2 sm:w-auto"
          onClick={() => { window.location.href = "/profile"; }}
        >
          הפרופיל שלי
        </Button>
        <ChatButton
          conversationId={requestProfile?.conversationsWithAdminId ?? ""}
          onClick={dashboard.openAdminChat}
          currentUserId={requestProfile?.id || user.uid}
          otherUserId="1"
          variant="outline"
          className="mr-2"
        >
          צאט עם מנהל
        </ChatButton>
        <div className="flex-1" />
        <div className="mt-2 flex items-center gap-2 sm:mt-0">
          <span className="text-sm text-orange-700">פנייה ישירה למתנדב</span>
          <button
            type="button"
            aria-label="פנייה ישירה למתנדב"
            aria-pressed={personal}
            onClick={() => void dashboard.flipPersonal()}
            className={`relative inline-flex h-6 w-11 items-center rounded-full outline-none ring-2 ring-orange-400 ring-offset-2 transition-colors ${
              personal ? "border-orange-400 bg-orange-600" : "border-orange-400 bg-gray-200"
            }`}
          >
            <span className={`inline-block h-4 w-4 transform rounded-full border-2 border-orange-400 bg-white transition-transform ${
              personal ? "-translate-x-1" : "-translate-x-6"
            }`} />
          </button>
          <span className="text-sm text-orange-700">ללא העדפה</span>
        </div>
      </div>

      <Card className="mb-6">
        <div className="flex border-b border-gray-200">
          {!activeMatch && personal && (
            <div className="flex w-full flex-wrap sm:w-auto">
              <button
                type="button"
                aria-pressed={activeTab === "available"}
                onClick={() => setActiveTab("available")}
                className={`flex-1 p-2 text-center text-xs font-medium focus:outline-none sm:p-4 sm:text-sm ${
                  activeTab === "available"
                    ? "border-b-2 border-orange-500 text-orange-600"
                    : "text-gray-500 hover:text-gray-700"
                }`}
              >
                מתנדבים זמינים ({sortedVolunteers.length})
              </button>
              <button
                type="button"
                aria-pressed={activeTab === "pending"}
                onClick={() => setActiveTab("pending")}
                className={`flex-1 p-2 text-center text-xs font-medium focus:outline-none sm:p-4 sm:text-sm ${
                  activeTab === "pending"
                    ? "border-b-2 border-orange-500 text-orange-600"
                    : "text-gray-500 hover:text-gray-700"
                }`}
              >
                בקשות ממתינות לאישור מנהל ({adminApprovalRequests.length})
              </button>
            </div>
          )}
          <button
            type="button"
            aria-pressed={activeTab === "current"}
            onClick={() => setActiveTab("current")}
            className={`flex-1 p-4 text-center text-sm font-medium focus:outline-none ${
              activeTab === "current"
                ? "border-b-2 border-orange-500 text-orange-600"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            השיבוץ הנוכחי שלי ({activeMatch ? 1 : 0})
          </button>
          {/* AI disabled: uncomment to restore the AI advice tab button.
          <button
            type="button"
            aria-pressed={activeTab === "lifeAdvice"}
            onClick={() => setActiveTab("lifeAdvice")}
            className={`flex flex-1 items-center justify-center gap-2 p-4 text-sm font-medium transition-all duration-200 ease-in-out focus:outline-none ${
              activeTab === "lifeAdvice"
                ? "mx-1 border-b-2 border-purple-500 text-purple-500"
                : "text-gray-500 hover:bg-orange-50/50 hover:text-gray-700"
            }`}
          >
            <Sparkles className="h-4 w-4 text-purple-500" />
            ייעוץ מהלב AI
          </button>
          */}
        </div>
      </Card>

      <div className="mt-6">
        {activeTab === "available" && personal && (
          <div className="space-y-4">
            {activeMatch ? (
              <div className="rounded-lg border border-orange-200 bg-orange-100 p-4 text-center text-orange-700">
                <p className="font-medium">
                  יש לך כבר שיבוץ פעיל עם מתנדב/ת. אין אפשרות לפנות למתנדבים נוספים.
                </p>
              </div>
            ) : sortedVolunteers.length > 0 ? (
              sortedVolunteers.map(volunteer => (
                <RequesterVolunteerCard
                  key={volunteer.id}
                  volunteer={volunteer}
                  onRequest={() => void dashboard.requestVolunteer(volunteer.id)}
                  isRecommended={(volunteer.compatibilityScore ?? 0) >= 50}
                  compatibilityScore={volunteer.compatibilityScore ?? 0}
                  requestLoading={requestLoading}
                  pendingRequests={pendingRequests}
                  cancelRequest={requestId => void dashboard.cancelRequest(requestId)}
                />
              ))
            ) : (
              <RequesterEmptyState text="אין מתנדבים זמינים כרגע" />
            )}
          </div>
        )}

        {activeTab === "pending" && (
          <div className="space-y-4">
            {adminApprovalRequests.length > 0
              ? adminApprovalRequests.map(request => (
                <RequesterAdminApprovalCard key={request.id} request={request} />
              ))
              : <RequesterEmptyState text="אין בקשות הממתינות לאישור" />}
          </div>
        )}

        {activeTab === "current" && (
          <div className="space-y-4">
            {activeMatch
              ? (
                <RequesterMatchCard
                  match={activeMatch}
                  onOpenChat={dashboard.openChat}
                  onCloseChat={dashboard.closeChat}
                  activeMatchId={activeMatchId}
                />
              )
              : <RequesterEmptyState text="אין שיבוץ נוכחי" />}
          </div>
        )}

        {/* AI disabled: uncomment to restore the AI advice view.
        {activeTab === "lifeAdvice" && requestProfile && (
          <LifeAdvice userData={requestProfile} requesterFormConfig={requesterFormConfig} />
        )}
        */}
      </div>

      <EmergencyButton activeMatch={activeMatch} />

      <ChatPanel
        isOpen={Boolean(activeMatchId && activeMatch)}
        onClose={dashboard.closeChat}
        messages={messages}
        newMsg={newMsg}
        setNewMsg={setNewMsg}
        onSend={dashboard.sendMessage}
        chatPartnerName={activeMatch?.volunteer.fullName || "שיחה"}
        currentUserId={user.uid}
      />

      <ChatPanel
        isOpen={showAdminChatPanel}
        onClose={dashboard.closeAdminChat}
        messages={adminMessages}
        newMsg={adminNewMsg}
        setNewMsg={setAdminNewMsg}
        onSend={dashboard.sendAdminMessage}
        chatPartnerName="מנהל"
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
