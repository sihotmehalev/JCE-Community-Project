import { useCallback, useEffect, useRef, useState } from "react";

import {
  addDoc,
  arrayUnion,
  collection,
  doc,
  increment,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from "firebase/firestore";

import { db } from "../config/firebaseConfig";

import {
  createNotification,
  fetchRequester,
} from "../api/volunteerDashboardApi";

import { useAuth } from "./useAuth";

import type {
  VolunteerDashboardAlert,
  VolunteerDashboardMatch,
  VolunteerDashboardProfile,
  VolunteerDashboardRequest,
  VolunteerDashboardScheduleInput,
  VolunteerDashboardTab,
  VolunteerRequestAction,
} from "../types/volunteerDashboard.types";

export function useVolunteerDashboard() {
  const { status, user } = useAuth();
  const authChecked = status === "ready";
  const [loading, setLoading] = useState(true);
  const [volProfile, setVolProfile] = useState<VolunteerDashboardProfile>({});
  const [personal, setPersonal] = useState(true);
  const [isAvailable, setIsAvailable] = useState(true);
  const [direct, setDirect] = useState<VolunteerDashboardRequest[]>([]);
  const [pool, setPool] = useState<VolunteerDashboardRequest[]>([]);
  const [matches, setMatches] = useState<VolunteerDashboardMatch[]>([]);
  const [adminApprovalRequests, setAdminApprovalRequests] =
    useState<VolunteerDashboardRequest[]>([]);
  const [activeTab, setActiveTab] =
    useState<VolunteerDashboardTab>("directRequests");
  const [alertMessage, setAlertMessage] =
    useState<VolunteerDashboardAlert | null>(null);

  const unsubDirect = useRef<Unsubscribe | null>(null);
  const unsubPool = useRef<Unsubscribe | null>(null);
  const unsubMatch = useRef<Unsubscribe | null>(null);
  const unsubAdminApproval = useRef<Unsubscribe | null>(null);

  useEffect(() => {
    setActiveTab(personal ? "directRequests" : "activeMatches");
  }, [personal]);

  useEffect(() => {
    if (!authChecked || !user) return;

    setLoading(true);
    const volunteerRef = doc(db, "Users", "Info", "Volunteers", user.uid);
    let active = true;
    const unsubscribe = onSnapshot(
      volunteerRef,
      (snapshot) => {
        if (!active) return;
        const data = snapshot.data();
        if (data) {
          setVolProfile(data);
          setPersonal(data.personal ?? true);
          setIsAvailable(data.isAvailable ?? true);
        }
        setLoading(false);
      },
      (error) => {
        console.error("Volunteer doc error:", error);
        if (active) setLoading(false);
      },
    );
    return () => {
      active = false;
      unsubscribe();
    };
  }, [authChecked, user]);

  useEffect(() => {
    if (loading || !user) return;

    let active = true;
    unsubMatch.current?.();
    unsubMatch.current = onSnapshot(
      query(
        collection(db, "Matches"),
        where("volunteerId", "==", user.uid),
        where("status", "==", "active"),
      ),
      async (snapshot) => {
        try {
          const results = await Promise.all(snapshot.docs.map(async (matchDoc) => {
            const data = matchDoc.data();
            if (typeof data.requesterId !== "string") return null;
            const requester = await fetchRequester(data.requesterId);
            return requester
              ? {
                id: matchDoc.id,
                ...data,
                requesterId: data.requesterId,
                volunteerId: user.uid,
                requester,
              }
              : null;
          }));
          if (active) {
            setMatches(results.filter(
              (match): match is VolunteerDashboardMatch => match !== null,
            ));
          }
        } catch (error) {
          console.error("Error loading volunteer matches:", error);
          if (active) {
            setAlertMessage({ message: "שגיאה בטעינת השיבוצים", type: "error" });
          }
        }
      },
      (error) => {
        console.error("Error listening to volunteer matches:", error);
        if (active) {
          setAlertMessage({ message: "שגיאה בטעינת השיבוצים", type: "error" });
        }
      },
    );

    if (personal) {
      unsubDirect.current = onSnapshot(
        query(
          collection(db, "Requests"),
          where("volunteerId", "==", user.uid),
          where("status", "==", "waiting_for_first_approval"),
        ),
        async (snapshot) => {
          try {
            const requests = await Promise.all(snapshot.docs.map(async (requestDoc) => {
              const data = requestDoc.data();
              const declinedVolunteers = Array.isArray(data.declinedVolunteers)
                ? data.declinedVolunteers
                : [];
              if (declinedVolunteers.includes(user.uid)) return null;

              const requester = await fetchRequester(
                typeof data.requesterId === "string" ? data.requesterId : undefined,
              );
              return requester?.personal === true
                ? { id: requestDoc.id, ...data, requester }
                : null;
            }));
            if (active) {
              setDirect(requests.filter(
                (request): request is VolunteerDashboardRequest => request !== null,
              ));
            }
          } catch (error) {
            console.error("Error loading direct volunteer requests:", error);
            if (active) {
              setAlertMessage({ message: "שגיאה בטעינת הבקשות", type: "error" });
            }
          }
        },
        (error) => {
          console.error("Error listening to direct volunteer requests:", error);
          if (active) {
            setAlertMessage({ message: "שגיאה בטעינת הבקשות", type: "error" });
          }
        },
      );

      unsubAdminApproval.current = onSnapshot(
        query(
          collection(db, "Requests"),
          where("volunteerId", "==", user.uid),
          where("status", "==", "waiting_for_admin_approval"),
        ),
        async (snapshot) => {
          try {
            const requests = await Promise.all(snapshot.docs.map(async (requestDoc) => {
              const data = requestDoc.data();
              const requester = await fetchRequester(
                typeof data.requesterId === "string" ? data.requesterId : undefined,
              );
              return requester
                ? { id: requestDoc.id, ...data, requester }
                : null;
            }));
            if (active) {
              setAdminApprovalRequests(requests.filter(
                (request): request is VolunteerDashboardRequest => request !== null,
              ));
            }
          } catch (error) {
            console.error("Error loading volunteer approval requests:", error);
            if (active) {
              setAlertMessage({ message: "שגיאה בטעינת הבקשות", type: "error" });
            }
          }
        },
        (error) => {
          console.error("Error listening to volunteer approval requests:", error);
          if (active) {
            setAlertMessage({ message: "שגיאה בטעינת הבקשות", type: "error" });
          }
        },
      );

      unsubPool.current = onSnapshot(
        query(
          collection(db, "Requests"),
          where("volunteerId", "==", null),
          where("status", "==", "waiting_for_first_approval"),
        ),
        async (snapshot) => {
          try {
            const requests = await Promise.all(snapshot.docs.map(async (requestDoc) => {
              const data = requestDoc.data();
              const declinedVolunteers = Array.isArray(data.declinedVolunteers)
                ? data.declinedVolunteers
                : [];
              if (declinedVolunteers.includes(user.uid)) return null;

              const requester = await fetchRequester(
                typeof data.requesterId === "string" ? data.requesterId : undefined,
              );
              return requester?.personal === false
                ? { id: requestDoc.id, ...data, requester }
                : null;
            }));
            if (active) {
              setPool(requests.filter(
                (request): request is VolunteerDashboardRequest => request !== null,
              ));
            }
          } catch (error) {
            console.error("Error loading open volunteer requests:", error);
            if (active) {
              setAlertMessage({ message: "שגיאה בטעינת הפונים", type: "error" });
            }
          }
        },
        (error) => {
          console.error("Error listening to open volunteer requests:", error);
          if (active) {
            setAlertMessage({ message: "שגיאה בטעינת הפונים", type: "error" });
          }
        },
      );
    } else {
      unsubDirect.current?.();
      unsubDirect.current = null;
      setDirect([]);
      unsubPool.current?.();
      unsubPool.current = null;
      setPool([]);
      unsubAdminApproval.current?.();
      unsubAdminApproval.current = null;
      setAdminApprovalRequests([]);
    }

    return () => {
      active = false;
      unsubMatch.current?.();
      unsubMatch.current = null;
      unsubDirect.current?.();
      unsubDirect.current = null;
      unsubPool.current?.();
      unsubPool.current = null;
      unsubAdminApproval.current?.();
      unsubAdminApproval.current = null;
    };
  }, [loading, personal, user]);

  const flipPersonal = useCallback(async () => {
    if (!user) return;
    const previousValue = personal;
    const nextValue = !previousValue;
    setPersonal(nextValue);
    try {
      await setDoc(
        doc(db, "Users", "Info", "Volunteers", user.uid),
        { personal: nextValue },
        { merge: true },
      );
    } catch (error) {
      console.error("Error updating volunteer preference:", error);
      setPersonal(previousValue);
      setAlertMessage({ message: "שגיאה בשמירת ההעדפה", type: "error" });
    }
  }, [personal, user]);

  const toggleAvailability = useCallback(async () => {
    if (!user) return;
    const previousValue = isAvailable;
    const nextValue = !previousValue;
    setIsAvailable(nextValue);
    try {
      await setDoc(
        doc(db, "Users", "Info", "Volunteers", user.uid),
        { isAvailable: nextValue },
        { merge: true },
      );
    } catch (error) {
      console.error("Error updating volunteer availability:", error);
      setIsAvailable(previousValue);
      setAlertMessage({ message: "שגיאה בשמירת הזמינות", type: "error" });
    }
  }, [isAvailable, user]);

  const handleRequestAction = useCallback(async (
    request: VolunteerDashboardRequest,
    action: VolunteerRequestAction,
  ) => {
    if (!user) return;
    const requestRef = doc(db, "Requests", request.id);
    try {
      if (action === "accept") {
        await updateDoc(requestRef, { status: "waiting_for_admin_approval" });
        setAlertMessage({ message: "הבקשה התקבלה בהצלחה", type: "success" });
        setDirect((current) => current.filter((item) => item.id !== request.id));
        setAdminApprovalRequests((current) => [
          ...current,
          { ...request, status: "waiting_for_admin_approval" },
        ]);
      } else if (action === "decline") {
        await updateDoc(requestRef, {
          declinedVolunteers: arrayUnion(user.uid),
          volunteerId: null,
          initiatedBy: null,
        });
        setAlertMessage({ message: "הבקשה נדחתה בהצלחה", type: "success" });
        setDirect((current) => current.filter((item) => item.id !== request.id));
      } else if (action === "take") {
        await updateDoc(requestRef, {
          volunteerId: user.uid,
          initiatedBy: user.uid,
          status: "waiting_for_admin_approval",
        });
        setAlertMessage({ message: "הבקשה נלקחה בהצלחה", type: "success" });
        setPool((current) => current.filter((item) => item.id !== request.id));
        setAdminApprovalRequests((current) => [
          ...current,
          {
            ...request,
            volunteerId: user.uid,
            initiatedBy: user.uid,
            status: "waiting_for_admin_approval",
          },
        ]);
      } else {
        await updateDoc(requestRef, {
          declinedVolunteers: arrayUnion(user.uid),
          volunteerId: null,
          initiatedBy: null,
          status: "waiting_for_first_approval",
        });
        setAlertMessage({ message: "הבקשה בוטלה בהצלחה", type: "success" });
        setAdminApprovalRequests((current) =>
          current.filter((item) => item.id !== request.id));
      }
    } catch (error) {
      console.error("Error in volunteer request action:", error);
      setAlertMessage({
        message: "אירעה שגיאה בביצוע הפעולה. אנא נסה שוב",
        type: "error",
      });
    }
  }, [user]);

  const handleScheduleSession = useCallback(async ({
    match,
    scheduledTime,
    duration,
    location,
    notes,
    onSuccess,
    onError,
  }: VolunteerDashboardScheduleInput): Promise<boolean> => {
    try {
      await addDoc(collection(db, "Sessions"), {
        matchId: match.id,
        volunteerId: match.volunteerId,
        requesterId: match.requesterId,
        scheduledTime: new Date(scheduledTime),
        status: "scheduled",
        notes,
        durationMinutes: duration,
        location,
        createdAt: serverTimestamp(),
      });

      const formattedDate = new Date(scheduledTime).toLocaleString("he-IL", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
      await createNotification(
        match.requesterId,
        `${volProfile.fullName || "המתנדב/ת"} קבע/ה פגישה חדשה בתאריך ${formattedDate}`,
        "/requester-dashboard",
      );
      await updateDoc(doc(db, "Matches", match.id), {
        totalSessions: increment(1),
      });

      setAlertMessage({ message: "המפגש נקבע בהצלחה!", type: "success" });
      onSuccess?.();
      return true;
    } catch (error) {
      console.error("Error scheduling session:", error);
      onError?.(error);
      return false;
    }
  }, [volProfile.fullName]);

  return {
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
  };
}
