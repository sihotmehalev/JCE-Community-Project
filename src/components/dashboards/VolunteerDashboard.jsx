import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import { db } from "../../config/firebaseConfig";
import { createNotification } from "./volunteerDashboardApi";
import {
  collection,
  doc,
  addDoc,
  getDoc,
  getDocs,
  updateDoc,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp,
  writeBatch,
} from "firebase/firestore";
import { Button } from "../ui/Button";
import LoadingSpinner from "../ui/LoadingSpinner";
import ChatPanel from "../ui/ChatPanel";
import CustomAlert from "../ui/CustomAlert";
import ChatButton from "../ui/ChatButton";
import { generateRandomId } from "../../utils/firebaseHelpers";
import { useVolunteerDashboard } from "./useVolunteerDashboard";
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

  const [activeMatchId, setActiveMatchId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMsg, setNewMsg] = useState("");
  const unsubChat = useRef(null);
  const [showAdminChatPanel, setShowAdminChatPanel] = useState(false);
  const [adminMessages, setAdminMessages] = useState([]);
  const [adminNewMsg, setAdminNewMsg] = useState("");

  const closeAdminChat = useCallback(() => {
    setShowAdminChatPanel(false);
    setAdminMessages([]);
    setAdminNewMsg("");
  }, []);

  const openChat = useCallback(async (matchId) => {
    if (!user) return;
    closeAdminChat();
    setActiveMatchId(matchId);
    
    // Mark all messages from requester as seen
    const messagesRef = collection(db, "conversations", matchId, "messages");
    const messagesSnapshot = await getDocs(messagesRef);
    
    const batch = writeBatch(db);
    messagesSnapshot.docs.forEach(messageDoc => {
      const messageData = messageDoc.data();
      if (messageData.senderId !== user.uid && !messageData.seenByOther) {
        // Mark messages from requester as seen by volunteer
        batch.update(messageDoc.ref, { seenByOther: true });
      }
    });
    await batch.commit();
    
    unsubChat.current?.();
    unsubChat.current = onSnapshot(
      query(collection(db, "conversations", matchId, "messages"), orderBy("createdAt", "asc")),
      (snap) => setMessages(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
    );
  }, [closeAdminChat, user]);

  const closeChat = () => {
    setActiveMatchId(null);
    unsubChat.current?.();
    unsubChat.current = null;
    setMessages([]);
  };

  useEffect(() => {
    const chatWithMatchId = searchParams.get("chatWith");
    if (
      chatWithMatchId &&
      matches.some((match) => match.id === chatWithMatchId) &&
      activeMatchId !== chatWithMatchId
    ) {
      void openChat(chatWithMatchId);
    }
  }, [activeMatchId, matches, openChat, searchParams]);

  const sendMessage = async () => {
    if (!newMsg.trim() || !activeMatchId || !user) return;
    const currentMatch = matches.find(m => m.id === activeMatchId);
    if (!currentMatch) {
      console.error("Could not find active match data to send notification.");
      return;
    }
    try {
      await addDoc(
        collection(db, "conversations", activeMatchId, "messages"),
        {
          text: newMsg.trim(),
          senderId: user.uid,
          createdAt: serverTimestamp(),
          seenByOther: false,
        }
      );
      await createNotification(
        currentMatch.requesterId,
        `הודעה חדשה מ־${volProfile?.fullName || "מתנדב"}`,
        `/requester-dashboard?chatWith=${activeMatchId}`
      );
      setNewMsg("");
    } catch (error) {
      console.error("Error sending message or notification:", error);
      setAlertMessage({ message: "שגיאה בשליחת ההודעה", type: "error" });
    }
  };

  const openAdminChat = async () => {
    if (!user) return;
    if (unsubChat.current) closeChat();
  
    setAdminMessages([]);
    let convoId = "";
    try {
      const userDoc = await getDoc(doc(db, "Users", "Info", "Volunteers", user.uid));
      convoId = userDoc.data().conversationsWithAdminId;
      if (!convoId) {
        convoId = generateRandomId();
        await updateDoc(doc(db, "Users", "Info", "Volunteers", user.uid), {
          conversationsWithAdminId: convoId,
        });
      }
      
      // Mark all messages from admin as seen
      const messagesRef = collection(db, "conversations", convoId, "messages");
      const messagesSnapshot = await getDocs(messagesRef);
      
      const batch = writeBatch(db);
      messagesSnapshot.docs.forEach(messageDoc => {
        const messageData = messageDoc.data();
        if (messageData.senderId === "1" && !messageData.seenByOther) {
          // Mark messages from admin as seen by volunteer
          batch.update(messageDoc.ref, { seenByOther: true });
        }
      });
      await batch.commit();
      
      const msgs = await getDocs(
        query(
          collection(db, "conversations", convoId, "messages"),
          orderBy("timestamp")
        )
      );
      setAdminMessages(msgs.docs.map((d) => ({ id: d.id, ...d.data() })));
      
    } catch (error) {
      console.error("Error opening admin chat:", error);
      setAlertMessage({message: "אירעה שגיאה בפתיחת הצ'אט. אנא נסה שוב", type: "error"});
    }
    setShowAdminChatPanel(true);
    setAdminNewMsg("");
  };

  const sendAdminMessage = async () => {
    if (!adminNewMsg.trim() || !user) return;
    const userDoc = await getDoc(doc(db, "Users", "Info", "Volunteers", user.uid));
    const convoId = userDoc.data().conversationsWithAdminId;
    if (!convoId) {
      setAlertMessage({message: "אירעה שגיאה בשליחת ההודעה. אנא נסה שוב", type: "error"});
      return;
    }
    await addDoc(
      collection(db, "conversations", convoId, "messages"),
      {
        text: adminNewMsg.trim(),
        senderId: user.uid,
        timestamp: serverTimestamp(),
        seenByOther: false,
      }
    );
    setAdminMessages(prev => [...prev, { text: adminNewMsg.trim(), senderId: user.uid, timestamp: serverTimestamp(), seenByOther: false }]);
    setAdminNewMsg("");
  };  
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
