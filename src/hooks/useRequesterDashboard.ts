import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { onAuthStateChanged, type User } from "firebase/auth";
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
  type Unsubscribe,
} from "firebase/firestore";
import { auth, db } from "../config/firebaseConfig";
import { ADMIN_CHAT_TARGET, notifyAdminsOfChatMessage } from "../utils/adminChatNotifications";
import { useRequestedChat } from "./useRequestedChat";
import { reportListenerError } from "../utils/firebaseErrors";
import { generateRandomId } from "../utils/firebaseHelpers";

import { fetchVolunteer } from "../api/requesterDashboardApi";

import { sortVolunteersByCompatibility } from "../utils/requesterDashboardUtils";
import type {
  DashboardAlert,
  DashboardMatch,
  DashboardMessage,
  DashboardVolunteer,
  RequestVolunteerRequest,
  RequesterProfile,
} from "../types/requesterDashboard.types";

type RequesterTab = "available" | "pending" | "current";
// AI disabled: use this type instead of the one above to restore the AI advice tab.
// type RequesterTab = "available" | "pending" | "current" | "lifeAdvice";

// AI disabled:
// interface RequesterFormConfig {
//   hideNoteField: boolean;
//   customFields: [];
// }

function toDashboardMessage(id: string, data: DocumentData): DashboardMessage {
  return {
    id,
    ...data,
    senderId: typeof data.senderId === "string" ? data.senderId : "",
  };
}

export function useRequesterDashboard() {
  const [authChecked, setAuthChecked] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [requestProfile, setRequestProfile] = useState<RequesterProfile | null>(
    null,
  );
  const [personal, setPersonal] = useState(true);
  const [availableVolunteers, setAvailableVolunteers] = useState<
    DashboardVolunteer[]
  >([]);
  const [adminApprovalRequests, setAdminApprovalRequests] = useState<
    RequestVolunteerRequest[]
  >([]);
  const [matches, setMatches] = useState<DashboardMatch[]>([]);
  const [activeMatchId, setActiveMatchId] = useState<string | null>(null);
  const [messages, setMessages] = useState<DashboardMessage[]>([]);
  const [newMsg, setNewMsg] = useState("");
  const [requestLoading, setRequestLoading] = useState(false);
  const [pendingRequests, setPendingRequests] = useState<
    RequestVolunteerRequest[]
  >([]);
  const [activeTab, setActiveTab] = useState<RequesterTab>("available");
  const [alertMessage, setAlertMessage] = useState<DashboardAlert | null>(null);
  const [declinedVolunteers, setDeclinedVolunteers] = useState<string[]>([]);
  const [showAdminChatPanel, setShowAdminChatPanel] = useState(false);
  const [adminMessages, setAdminMessages] = useState<DashboardMessage[]>([]);
  const [adminNewMsg, setAdminNewMsg] = useState("");
  // AI disabled:
  // const requesterFormConfig: RequesterFormConfig = {
  //   hideNoteField: false,
  //   customFields: [],
  // };

  const unsubVolunteers = useRef<Unsubscribe | null>(null);
  const unsubAdminApproval = useRef<Unsubscribe | null>(null);
  const unsubMatch = useRef<Unsubscribe | null>(null);
  const unsubChat = useRef<Unsubscribe | null>(null);
  const unsubPendingRequests = useRef<Unsubscribe | null>(null);

  useEffect(
    () =>
      onAuthStateChanged(auth, (currentUser) => {
        setUser(currentUser);
        setAuthChecked(true);
        if (!currentUser) window.location.replace("/login");
      }),
    [],
  );

  useEffect(() => {
    setActiveTab(personal ? "available" : "current");
    // AI disabled: use this instead of the line above so the AI tab stays open when "personal" changes.
    // setActiveTab((currentTab) =>
    //   currentTab === "lifeAdvice"
    //     ? currentTab
    //     : personal
    //       ? "available"
    //       : "current",
    // );
  }, [personal]);

  useEffect(() => {
    if (!authChecked || !user) return;
    const requesterRef = doc(db, "Users", "Info", "Requesters", user.uid);
    return onSnapshot(
      requesterRef,
      (snapshot) => {
        const data = snapshot.data();
        if (data) {
          setRequestProfile(data);
          setPersonal(data.personal ?? true);
        }
        setLoading(false);
      },
      (error) => {
        console.error("[DEBUG ERROR] Requester doc error:", error);
        setLoading(false);
      },
    );
  }, [authChecked, user]);

  const closeAdminChat = useCallback(() => {
    setShowAdminChatPanel(false);
    setAdminMessages([]);
    setAdminNewMsg("");
  }, []);

  const closeChat = useCallback(() => {
    setActiveMatchId(null);
    unsubChat.current?.();
    unsubChat.current = null;
    setMessages([]);
  }, []);

  const openChat = useCallback(
    async (matchId: string) => {
      if (!user) return;
      closeAdminChat();
      setActiveMatchId(matchId);

      const messagesRef = collection(db, "conversations", matchId, "messages");
      const snapshot = await getDocs(messagesRef);
      const batch = writeBatch(db);
      snapshot.docs.forEach((messageDoc) => {
        const message = messageDoc.data();
        if (message.senderId !== user.uid && !message.seenByOther) {
          batch.update(messageDoc.ref, { seenByOther: true });
        }
      });
      await batch.commit();

      unsubChat.current?.();
      unsubChat.current = onSnapshot(
        query(messagesRef, orderBy("createdAt", "asc")),
        (result) =>
          setMessages(
            result.docs.map((messageDoc) =>
              toDashboardMessage(messageDoc.id, messageDoc.data()),
            ),
          ),
        (error) => reportListenerError("Error listening to match chat:", error),
      );
    },
    [closeAdminChat, user],
  );

  useEffect(() => {
    if (!user) return;
    const fetchDeclined = async () => {
      try {
        const requestQuery = query(
          collection(db, "Requests"),
          where("requesterId", "==", user.uid),
          where("status", "==", "waiting_for_first_approval"),
        );
        const snapshot = await getDocs(requestQuery);
        setDeclinedVolunteers(
          snapshot.empty
            ? []
            : snapshot.docs[0].data().declinedVolunteers || [],
        );
      } catch (error) {
        console.error("Error fetching declined volunteers:", error);
      }
    };
    void fetchDeclined();
  }, [pendingRequests, user]);

  const sortedVolunteers = useMemo(() => {
    if (!requestProfile) return [];
    const filteredVolunteers = availableVolunteers.filter(
      (volunteer) => !declinedVolunteers.includes(volunteer.id),
    );
    return sortVolunteersByCompatibility(filteredVolunteers, requestProfile);
  }, [availableVolunteers, declinedVolunteers, requestProfile]);

  useEffect(() => {
    if (loading || !user) return;

    unsubMatch.current?.();
    unsubMatch.current = onSnapshot(
      query(
        collection(db, "Matches"),
        where("requesterId", "==", user.uid),
        where("status", "==", "active"),
      ),
      async (snapshot) => {
        const results = await Promise.all(
          snapshot.docs.map(async (matchDoc) => {
            const matchData = matchDoc.data();
            const volunteerId =
              typeof matchData.volunteerId === "string"
                ? matchData.volunteerId
                : "";
            const volunteer = await fetchVolunteer(volunteerId);
            return volunteer
              ? ({ id: matchDoc.id, ...matchData, volunteer } as DashboardMatch)
              : null;
          }),
        );
        setMatches(
          results.filter((match): match is DashboardMatch => match !== null),
        );
      },
      (error) => reportListenerError("Error listening to requester matches:", error),
    );

    unsubVolunteers.current?.();
    unsubAdminApproval.current?.();
    if (personal) {
      unsubVolunteers.current = onSnapshot(
        query(
          collection(db, "Users", "Info", "Volunteers"),
          where("approved", "==", "true"),
          where("isAvailable", "==", true),
        ),
        (snapshot) =>
          setAvailableVolunteers(
            snapshot.docs.map((volunteerDoc) => ({
              id: volunteerDoc.id,
              ...volunteerDoc.data(),
            })),
          ),
        (error) => reportListenerError("Error listening to available volunteers:", error),
      );
      unsubAdminApproval.current = onSnapshot(
        query(
          collection(db, "Requests"),
          where("requesterId", "==", user.uid),
          where("status", "==", "waiting_for_admin_approval"),
        ),
        async (snapshot) => {
          const requests = await Promise.all(
            snapshot.docs.map(async (requestDoc) => {
              const data = requestDoc.data();
              const volunteerId =
                typeof data.volunteerId === "string" ? data.volunteerId : "";
              const volunteer = await fetchVolunteer(volunteerId);
              return volunteer
                ? ({
                    id: requestDoc.id,
                    ...data,
                    volunteer,
                  } as RequestVolunteerRequest)
                : null;
            }),
          );
          setAdminApprovalRequests(
            requests.filter(
              (request): request is RequestVolunteerRequest => request !== null,
            ),
          );
        },
        (error) => reportListenerError("Error listening to requests awaiting admin approval:", error),
      );
    } else {
      setAvailableVolunteers([]);
      setAdminApprovalRequests([]);
    }

    return () => {
      unsubMatch.current?.();
      unsubVolunteers.current?.();
      unsubAdminApproval.current?.();
    };
  }, [loading, personal, user]);

  useEffect(() => {
    if (!user) return;
    unsubPendingRequests.current = onSnapshot(
      query(
        collection(db, "Requests"),
        where("requesterId", "==", user.uid),
        where("status", "in", [
          "waiting_for_first_approval",
          "waiting_for_admin_approval",
        ]),
      ),
      async (snapshot) => {
        const firstApproval = snapshot.docs.find(
          (requestDoc) =>
            requestDoc.data().status === "waiting_for_first_approval",
        );
        if (firstApproval) {
          setDeclinedVolunteers(firstApproval.data().declinedVolunteers || []);
        }
        const requests = await Promise.all(
          snapshot.docs.map(async (requestDoc) => {
            const data = requestDoc.data();
            const volunteerId =
              typeof data.volunteerId === "string" ? data.volunteerId : "";
            const volunteer = volunteerId
              ? await fetchVolunteer(volunteerId)
              : null;
            return {
              id: requestDoc.id,
              ...data,
              volunteer,
            } as RequestVolunteerRequest;
          }),
        );
        setPendingRequests(
          requests.filter((request) => Boolean(request.volunteerId)),
        );
      },
      (error) => reportListenerError("Error listening to pending requests:", error),
    );
    return () => unsubPendingRequests.current?.();
  }, [user]);

  const activeMatch = matches[0] ?? null;
  const userStatus = activeMatch
    ? "מותאם למתנדב"
    : pendingRequests.length > 0
      ? "ממתין לאישור"
      : "ממתין להתאמה";
  const statusColorClass = activeMatch ? "text-green-600" : "text-orange-600";

  const flipPersonal = useCallback(async () => {
    if (!user) return;
    const nextValue = !personal;
    setPersonal(nextValue);
    await setDoc(
      doc(db, "Users", "Info", "Requesters", user.uid),
      { personal: nextValue },
      { merge: true },
    );
  }, [personal, user]);

  const requestVolunteer = useCallback(
    async (volunteerId: string) => {
      if (!user) return;
      setRequestLoading(true);
      try {
        const volunteerDoc = await getDoc(
          doc(db, "Users", "Info", "Volunteers", volunteerId),
        );
        if (
          !volunteerDoc.exists() ||
          !volunteerDoc.data().isAvailable ||
          volunteerDoc.data().approved !== "true"
        ) {
          setAlertMessage({
            message: "המתנדב/ת אינו/ה זמין/ה כעת",
            type: "error",
          });
          return;
        }

        const volunteerData = volunteerDoc.data();
        const requestsRef = collection(db, "Requests");
        const requestsQuery = query(
          requestsRef,
          where("requesterId", "==", user.uid),
          where("status", "==", "waiting_for_first_approval"),
        );
        const snapshot = await getDocs(requestsQuery);
        const status =
          volunteerData.personal === false
            ? "waiting_for_admin_approval"
            : "waiting_for_first_approval";
        const payload = {
          volunteerId,
          initiatedBy: user.uid,
          status,
          updatedAt: serverTimestamp(),
        };

        if (!snapshot.empty) {
          await updateDoc(snapshot.docs[0].ref, payload);
        } else {
          console.warn(
            "No existing 'waiting_for_first_approval' request found for user. " +
              "This is unexpected. Creating a new one as a fallback.",
          );
          await addDoc(requestsRef, {
            ...payload,
            requesterId: user.uid,
            matchId: null,
            reason: requestProfile?.reason || "",
            needs: requestProfile?.needs || "",
            createdAt: serverTimestamp(),
            declinedVolunteers: [],
          });
        }
        setAlertMessage({
          message: "הבקשה נשלחה בהצלחה וממתינה לאישור",
          type: "success",
        });
      } catch (error) {
        console.error("Error requesting volunteer:", error);
        setAlertMessage({
          message: "אירעה שגיאה בשליחת הבקשה. אנא נסה שוב",
          type: "error",
        });
      } finally {
        setRequestLoading(false);
      }
    },
    [requestProfile, user],
  );

  const cancelRequest = useCallback(async (requestId: string) => {
    setRequestLoading(true);
    try {
      const requestRef = doc(db, "Requests", requestId);
      const requestDoc = await getDoc(requestRef);
      if (!requestDoc.exists()) {
        setAlertMessage({ message: "הבקשה לא נמצאה במערכת", type: "error" });
        return;
      }
      await updateDoc(requestRef, {
        volunteerId: null,
        initiatedBy: null,
        status: "waiting_for_first_approval",
        updatedAt: serverTimestamp(),
      });
      setAlertMessage({ message: "הבקשה בוטלה בהצלחה", type: "success" });
    } catch (error) {
      console.error("Error canceling request:", error);
      setAlertMessage({
        message: "אירעה שגיאה בביטול הבקשה. אנא נסה שוב",
        type: "error",
      });
    } finally {
      setRequestLoading(false);
    }
  }, []);

  const sendMessage = useCallback(async () => {
    if (!newMsg.trim() || !activeMatch || !user) return;
    try {
      await addDoc(
        collection(db, "conversations", activeMatch.id, "messages"),
        {
          text: newMsg.trim(),
          senderId: user.uid,
          createdAt: serverTimestamp(),
          seenByOther: false,
        },
      );
      if (activeMatch.volunteerId) {
        await addDoc(collection(db, "notifications"), {
          userId: activeMatch.volunteerId,
          message: `הודעה חדשה מ־${requestProfile?.fullName || "פונה"}`,
          link: `/volunteer-dashboard?chatWith=${activeMatch.id}`,
          createdAt: serverTimestamp(),
          read: false,
        });
      }
      setNewMsg("");
    } catch (error) {
      console.error("Error sending message or notification:", error);
      setAlertMessage({ message: "שגיאה בשליחת ההודעה", type: "error" });
    }
  }, [activeMatch, newMsg, requestProfile?.fullName, user]);

  const openAdminChat = useCallback(async () => {
    if (!user) return;
    if (unsubChat.current) closeChat();
    setAdminMessages([]);
    try {
      const userDoc = await getDoc(
        doc(db, "Users", "Info", "Requesters", user.uid),
      );
      let conversationId = userDoc.data()?.conversationsWithAdminId;
      if (!conversationId) {
        conversationId = generateRandomId();
        await updateDoc(doc(db, "Users", "Info", "Requesters", user.uid), {
          conversationsWithAdminId: conversationId,
        });
      }

      const messagesRef = collection(
        db,
        "conversations",
        conversationId,
        "messages",
      );
      const snapshot = await getDocs(messagesRef);
      const batch = writeBatch(db);
      snapshot.docs.forEach((messageDoc) => {
        const data = messageDoc.data();
        if (data.senderId === "1" && !data.seenByOther) {
          batch.update(messageDoc.ref, { seenByOther: true });
        }
      });
      await batch.commit();

      const orderedMessages = await getDocs(
        query(messagesRef, orderBy("timestamp")),
      );
      setAdminMessages(
        orderedMessages.docs.map((messageDoc) =>
          toDashboardMessage(messageDoc.id, messageDoc.data()),
        ),
      );
    } catch (error) {
      console.error("Error opening admin chat:", error);
      setAlertMessage({
        message: "אירעה שגיאה בפתיחת הצ'אט. אנא נסה שוב",
        type: "error",
      });
    }
    setShowAdminChatPanel(true);
    setAdminNewMsg("");
  }, [closeChat, user]);

  // Notification links ask for the admin chat or for a match chat by its id.
  const openRequestedChat = useCallback(
    (target: string) => {
      if (target === ADMIN_CHAT_TARGET) {
        void openAdminChat();
        return true;
      }
      if (!matches.some((match) => match.id === target)) return false;
      void openChat(target);
      return true;
    },
    [matches, openAdminChat, openChat],
  );
  useRequestedChat(user !== null, openRequestedChat);

  const sendAdminMessage = useCallback(async () => {
    if (!adminNewMsg.trim() || !user) return;
    try {
      const userDoc = await getDoc(
        doc(db, "Users", "Info", "Requesters", user.uid),
      );
      const conversationId = userDoc.data()?.conversationsWithAdminId;
      if (typeof conversationId !== "string" || !conversationId) {
        setAlertMessage({
          message: "אירעה שגיאה בשליחת ההודעה. אנא נסה שוב",
          type: "error",
        });
        return;
      }
      const text = adminNewMsg.trim();
      await addDoc(
        collection(db, "conversations", conversationId, "messages"),
        {
          text,
          senderId: user.uid,
          timestamp: serverTimestamp(),
          seenByOther: false,
        },
      );
      setAdminMessages((previous) => [
        ...previous,
        { text, senderId: user.uid, timestamp: serverTimestamp() },
      ]);
      setAdminNewMsg("");
      await notifyAdminsOfChatMessage(user.uid, requestProfile?.fullName);
    } catch (error) {
      console.error("Error sending admin message:", error);
      setAlertMessage({
        message: "אירעה שגיאה בשליחת ההודעה. אנא נסה שוב",
        type: "error",
      });
    }
  }, [adminNewMsg, requestProfile?.fullName, user]);

  return {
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
    flipPersonal,
    requestVolunteer,
    cancelRequest,
    openChat,
    closeChat,
    sendMessage,
    openAdminChat,
    closeAdminChat,
    sendAdminMessage,
  };
}
