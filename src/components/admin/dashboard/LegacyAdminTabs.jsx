import { memo, useEffect, useState, useMemo } from "react";
import { db } from "../../../config/firebaseConfig";
import {
  collection,
  getDocs,
  updateDoc,
  doc,
  setDoc,
  writeBatch,
  query,
  where,
  getDoc,
  arrayUnion,
  increment,
  deleteDoc,
  addDoc,
  serverTimestamp,
  onSnapshot,
  orderBy
} from "firebase/firestore";
import { Card } from "../../ui/card";
import { CardContent } from "../../ui/CardContent";
import { Button } from "../../ui/button";
import { HoverCard } from "../../ui/HoverCard";
import { generateRandomId } from "../../../utils/firebaseHelpers";
import LoadingSpinner from "../../ui/LoadingSpinner";
import EventCreation from "../event-management/AdminAddEvent";
import { AdminEventList } from "../event-management/AdminEventList";
import CustomAlert from "../../ui/CustomAlert";
import { CancelMatchModal } from "../../ui/CancelMatchModal";
import { DeleteUserModal } from "../../ui/DeleteUserModal";
import ChatPanel from "../../ui/ChatPanel";
import CustomFieldEditor from "../CustomFieldEditor";
import { AdminAnalyticsTab } from "../../analytics/AnalyticsTab";
import AdminChatButton from '../../ui/AdminChatButton';
import AdminCustomDetails from "./AdminCustomDetails";
import { getRequesterDisplayName } from "./matchingFormat";
import { createNotification, sendMatchConfirmationEmail, sendMatchDeclineEmail } from "./adminNotifications";

// Temporary boundary: remaining tabs are migrated in subsequent dashboard steps.
function LegacyAdminTabs({ activeTab, data }) {
  const { requesters, volunteers, allUsers, pendingRequests, activeMatches, requesterFormConfig, volunteerFormConfig } = data;
  const [userSearch, setUserSearch] = useState("");
  const [sortColumn, setSortColumn] = useState(null);
  useEffect(() => {
    if (activeTab === "users") { setSortColumn("unreadMessages"); setSortOrder("desc"); }
  }, [activeTab]);
  const [sortOrder, setSortOrder] = useState("asc");
  const [currentPage, setCurrentPage] = useState(1);
  const [volunteerCurrentPage, setVolunteerCurrentPage] = useState(1);
  const [approvalCurrentPage, setApprovalCurrentPage] = useState(1);
  const [activeMatchCurrentPage, setActiveMatchCurrentPage] = useState(1);
  const [matchSessionCurrentPage, setMatchSessionCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [volunteersPerPage] = useState(3);
  const [approvalsPerPage] = useState(2);
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [personalFilter, setPersonalFilter] = useState("all");
  const [activeMatchesFilter, setActiveMatchesFilter] = useState("all");
  const [activeMatchSearch, setActiveMatchSearch] = useState("");
  const [matchRequesterFilter] = useState("all");
  const [matchVolunteerFilter] = useState("all");
  const [matchSortColumn, setMatchSortColumn] = useState(null);
  const [matchSortOrder, setMatchSortOrder] = useState("asc");
  const [showSessionDetails, setShowSessionDetails] = useState(false);
  const [selectedMatchForDetails, setSelectedMatchForDetails] = useState(null);
  const [matchSessions, setMatchSessions] = useState([]);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [selectedSessionForView, setSelectedSessionForView] = useState(null);
  const [alertMessage, setAlertMessage] = useState(null);
  const [showCancelMatchModal, setShowCancelMatchModal] = useState(false);
  const [showDeleteUserModal, setshowDeleteUserModal] = useState(false);
  const [selectedUserForDelete, setSelectedUserForDelete] = useState(null);
  const [showChatPanel, setShowChatPanel] = useState(false);
  const [messages, setMessages] = useState([]);
  const [newMsg, setNewMsg] = useState("");
  const [userSelectedForChat, setUserSelectedForChat] = useState(null);
  const [unreadCounts, setUnreadCounts] = useState({});
  const [showFieldEditor, setShowFieldEditor] = useState(false);
  const [editingField, setEditingField] = useState(null);
  const [editingRoleType, setEditingRoleType] = useState(null);
  useEffect(() => {
    if (allUsers.length === 0) return;

    const unsubscribers = allUsers.map(user => {
      if (!user.conversationsWithAdminId) {
        return null;
      }
      const messagesRef = collection(db, "conversations", user.conversationsWithAdminId, "messages");
      const q = query(
        messagesRef,
        where("senderId", "==", user.id),
        where("seenByOther", "==", false)
      );

      return onSnapshot(q, (snapshot) => {
        setUnreadCounts(prevCounts => ({
          ...prevCounts,
          [user.id]: snapshot.size
        }));
      }, (error) => {
        console.error(`Error fetching unread count for user ${user.id}:`, error);
      });
    }).filter(Boolean);

    return () => {
      unsubscribers.forEach(unsub => unsub());
    };
  }, [allUsers]);
  const filteredAndSortedUsers = useMemo(() => {
    return allUsers
      .map(u => ({
        ...u,
        unreadMessages: unreadCounts[u.id] || 0,
      }))
      .filter(u =>
        (roleFilter === "all" || u.role === roleFilter) &&
        (statusFilter === "all" || u.derivedDisplayStatus === statusFilter) &&
        (personalFilter === "all" || String(u.personal) === personalFilter) &&
        (activeMatchesFilter === "all" ||
          (activeMatchesFilter === "hasMatches" && (u.activeMatchId || u.activeMatchIds?.length > 0)) ||
          (activeMatchesFilter === "noMatches" && !u.activeMatchId && !(u.activeMatchIds?.length > 0)))
      )
      .filter(u =>
        userSearch.toLowerCase() === '' ||
        u.fullName.toLowerCase().includes(userSearch.toLowerCase()) ||
        u.email.toLowerCase().includes(userSearch.toLowerCase())
      )
      .sort((a, b) => {
        if (!sortColumn) return 0;
        let aValue = a[sortColumn];
        let bValue = b[sortColumn];
        if (sortColumn === 'activeMatchIds') {
          aValue = a.activeMatchIds?.length || 0;
          bValue = b.activeMatchIds?.length || 0;
        }
        if (sortColumn === 'unreadMessages') {
          aValue = a.unreadMessages || 0;
          bValue = b.unreadMessages || 0;
        }
        if (typeof aValue === 'string' && typeof bValue === 'string') {
          return sortOrder === 'asc' ? aValue.localeCompare(bValue) : bValue.localeCompare(aValue);
        } else {
          return sortOrder === 'asc' ? aValue - bValue : bValue - aValue;
        }
      });
  }, [allUsers, userSearch, roleFilter, statusFilter, personalFilter, activeMatchesFilter, sortColumn, sortOrder, unreadCounts]);
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentUsers = filteredAndSortedUsers.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(filteredAndSortedUsers.length / itemsPerPage);
  const filteredVolunteers = useMemo(() => {
    return volunteers.filter(v => v.approved === "pending")
      .sort((a, b) => (a.createdAt?.toDate() || 0) - (b.createdAt?.toDate() || 0));
  }, [volunteers]);
  const indexOfLastVolunteer = volunteerCurrentPage * volunteersPerPage;
  const indexOfFirstVolunteer = indexOfLastVolunteer - volunteersPerPage;
  const currentVolunteers = filteredVolunteers.slice(indexOfFirstVolunteer, indexOfLastVolunteer);
  const totalVolunteerPages = Math.ceil(filteredVolunteers.length / volunteersPerPage);
  const filteredPendingRequests = useMemo(() => {
    return [...pendingRequests].sort((a, b) => (a.createdAt?.toDate() || 0) - (b.createdAt?.toDate() || 0));
  }, [pendingRequests]);
  const indexOfLastApproval = approvalCurrentPage * approvalsPerPage;
  const indexOfFirstApproval = indexOfLastApproval - approvalsPerPage;
  const currentApprovals = filteredPendingRequests.slice(indexOfFirstApproval, indexOfLastApproval);
  const totalApprovalPages = Math.ceil(filteredPendingRequests.length / approvalsPerPage);
  const filteredMatchSessions = useMemo(() => matchSessions, [matchSessions]);
  const indexOfLastMatchSession = matchSessionCurrentPage * itemsPerPage;
  const indexOfFirstMatchSession = indexOfLastMatchSession - itemsPerPage;
  const currentMatchSessions = filteredMatchSessions.slice(indexOfFirstMatchSession, indexOfLastMatchSession);
  const totalMatchSessionPages = Math.ceil(filteredMatchSessions.length / itemsPerPage);
  useEffect(() => { setCurrentPage(1); }, [userSearch, roleFilter, statusFilter, personalFilter, activeMatchesFilter]);
  useEffect(() => { setActiveMatchCurrentPage(1); }, [activeMatchSearch, matchSortColumn, matchSortOrder]);
  useEffect(() => {
    if (selectedMatchForDetails && showSessionDetails) {
      setLoadingSessions(true);
      const sessionsRef = query(
        collection(db, "Sessions"),
        where("matchId", "==", selectedMatchForDetails),
        orderBy("scheduledTime")
      );
      const unsubscribe = onSnapshot(sessionsRef, (snapshot) => {
        setMatchSessions(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
        setLoadingSessions(false);
      }, (error) => {
        console.error("Error fetching sessions:", error);
        setLoadingSessions(false);
      });
      return () => unsubscribe();
    }
  }, [selectedMatchForDetails, showSessionDetails]);
  const handleSort = (columnName) => {
    setSortOrder(sortColumn === columnName && sortOrder === "asc" ? "desc" : "asc");
    setSortColumn(columnName);
  };
  const handleMatchSort = (columnName) => {
    setMatchSortOrder(matchSortColumn === columnName && matchSortOrder === "asc" ? "desc" : "asc");
    setMatchSortColumn(columnName);
  };
  const approveVolunteer = async (id) => {
    try {
      await updateDoc(doc(db, "Users", "Info", "Volunteers", id), { approved: "true" });
      await setDoc(doc(db, "Users", "Info"), { Volunteers: increment(1) }, { merge: true });
      setAlertMessage({ message: "מתנדב אושר בהצלחה!", type: "success" });
    } catch (error) {
      console.error("Error approving volunteer:", error);
      setAlertMessage({ message: "שגיאה באישור המתנדב", type: "error" });
    }
  };
  const declineVolunteer = async (id) => {
    try {
      await updateDoc(doc(db, "Users", "Info", "Volunteers", id), { approved: "declined" });
      setAlertMessage({ message: "מתנדב נדחה בהצלחה.", type: "info" });
    } catch (error) {
      console.error("Error declining volunteer:", error);
      setAlertMessage({ message: "שגיאה בדחיית המתנדב", type: "error" });
    }
  };
  const approveRequest = async (requestId, requestData) => {
    try {
      const batch = writeBatch(db);
      const matchId = generateRandomId();
      batch.set(doc(db, "Matches", matchId), {
        volunteerId: requestData.volunteerId,
        requesterId: requestData.requesterId,
        requestId,
        status: "active",
        startDate: new Date(),
        endDate: null,
        totalSessions: 0,
        notes: ""
      });
      batch.update(doc(db, "Requests", requestId), {
        status: "matched",
        matchId,
        matchedAt: new Date()
      });
      batch.update(
        doc(db, "Users", "Info", "Volunteers", requestData.volunteerId),
        { activeMatchIds: arrayUnion(matchId) }
      );
      batch.update(
        doc(db, "Users", "Info", "Requesters", requestData.requesterId),
        { activeMatchId: matchId }
      );
      await batch.commit();
      const requester = requesters.find(r => r.id === requestData.requesterId);
      const volunteer = volunteers.find(v => v.id === requestData.volunteerId);
      await createNotification(requester.id, `נוצרה עבורך התאמה חדשה עם ${volunteer?.fullName || "מתנדב/ת"}!`, "/requester-dashboard");
      await createNotification(volunteer.id, `נוצרה עבורך התאמה חדשה עם ${requester?.fullName || "פונה"}!`, "/volunteer-dashboard");
      if (requester && volunteer) {
        sendMatchConfirmationEmail(requester.fullName, volunteer.fullName, requester.email);
        sendMatchConfirmationEmail(volunteer.fullName, requester.fullName, volunteer.email);
      }
      setAlertMessage({ message: "הבקשה אושרה והתאמה נוצרה בהצלחה!", type: "success" });
    } catch (err) {
      console.error("Error approving request:", err);
      setAlertMessage({ message: "שגיאה באישור הבקשה", type: "error" });
    }
  };
  const declineRequest = async (requestId) => {
    try {
      const requestRef = doc(db, "Requests", requestId);
      const { volunteerId, requesterId } = (await getDoc(requestRef)).data();
      await updateDoc(requestRef, {
        status: "waiting_for_first_approval",
        declinedVolunteers: arrayUnion(volunteerId),
        declinedAt: new Date(),
        volunteerId: null,
        matchId: null,
        matchedAt: null
      });
      const requester = requesters.find(r => r.id === requesterId);
      const volunteer = volunteers.find(v => v.id === volunteerId);
      if (requester && volunteer) {
        sendMatchDeclineEmail(requester.fullName, volunteer.fullName, requester.email);
        sendMatchDeclineEmail(volunteer.fullName, requester.fullName, volunteer.email);
      }
      setAlertMessage({ message: "הבקשה נדחתה.", type: "info" });
    } catch (err) {
      console.error("Error declining request:", err);
      setAlertMessage({ message: "שגיאה בדחיית הבקשה", type: "error" });
    }
  };
  const cancelMatch = async (match_id) => {
    try {
      const matchDoc = await getDoc(doc(db, "Matches", match_id));
      if (!matchDoc.exists()) throw new Error("Match not found");

      const matchData = matchDoc.data();
      const vol_id = matchData.volunteerId;
      const volunteerDoc = await getDoc(doc(db, "Users", "Info", "Volunteers", vol_id));
      const updatedMatches = (volunteerDoc.data()?.activeMatchIds || []).filter(id => id !== match_id);

      await Promise.all([
        deleteDoc(doc(db, "Matches", match_id)),
        updateDoc(doc(db, "Requests", matchData.requestId), { status: "waiting_for_first_approval", volunteerId: null }),
        updateDoc(doc(db, "Users", "Info", "Requesters", matchData.requesterId), { activeMatchId: null }),
        updateDoc(doc(db, "Users", "Info", "Volunteers", vol_id), { activeMatchIds: updatedMatches })
      ]);

      setShowCancelMatchModal(false);
      setAlertMessage({ message: "ההתאמה בוטלה בהצלחה", type: "success" });
    } catch (error) {
      console.error("Error cancelling match:", error);
      setAlertMessage({ message: "שגיאה בביטול ההתאמה", type: "error" });
    }
  }
  const deleteUser = async (user) => {
    try {
      const batch = writeBatch(db);

      if (user.role === 'requester') {
        const requesterDocRef = doc(db, "Users", "Info", "Requesters", user.id);
        const requesterDocSnap = await getDoc(requesterDocRef);
        if (requesterDocSnap.exists()) {
          const { activeMatchId } = requesterDocSnap.data();
          if (activeMatchId) {
            const matchRef = doc(db, "Matches", activeMatchId);
            const matchSnap = await getDoc(matchRef);
            if (matchSnap.exists()) {
              const { volunteerId } = matchSnap.data();
              const volDoc = await getDoc(doc(db, "Users", "Info", "Volunteers", volunteerId));
              const updatedMatches = (volDoc.data()?.activeMatchIds || []).filter(id => id !== activeMatchId);
              batch.delete(doc(db, "conversations", activeMatchId));
              batch.update(doc(db, "Users", "Info", "Volunteers", volunteerId), { activeMatchIds: updatedMatches });
              batch.delete(matchRef);
            }
          }
          const requestsSnap = await getDocs(query(collection(db, "Requests"), where("requesterId", "==", user.id)));
          requestsSnap.forEach(docSnap => batch.delete(docSnap.ref));
          batch.delete(requesterDocRef);
        }
      } else if (user.role === 'volunteer') {
        const volunteerRef = doc(db, "Users", "Info", "Volunteers", user.id);
        const volunteerSnap = await getDoc(volunteerRef);
        if (volunteerSnap.exists()) {
          const { activeMatchIds = [] } = volunteerSnap.data();
          for (const matchId of activeMatchIds) {
            const matchRef = doc(db, "Matches", matchId);
            const matchSnap = await getDoc(matchRef);
            if (!matchSnap.exists()) continue;
            const { requesterId } = matchSnap.data();
            batch.delete(doc(db, "conversations", matchId));
            batch.delete(matchRef);
            batch.update(doc(db, "Users", "Info", "Requesters", requesterId), { activeMatchId: null });
            const reqQS = await getDocs(query(collection(db, "Requests"), where("requesterId", "==", requesterId)));
            reqQS.forEach(r => batch.update(r.ref, { status: "waiting_for_first_approval", volunteerId: null, matchedAt: null, matchId: null }));
          }
          batch.delete(volunteerRef);
        }
      }
      await batch.commit();
      setshowDeleteUserModal(false);
      setAlertMessage({ message: "המשתמש נמחק בהצלחה", type: "success" });
    } catch (error) {
      console.error("Error deleting user:", error);
      setAlertMessage({ message: "שגיאה במחיקת המשתמש", type: "error" });
    }
  };
  const handleToggleHideNote = async () => {
    const newConfig = { ...requesterFormConfig, hideNoteField: !requesterFormConfig.hideNoteField };
    try {
      await setDoc(doc(db, "admin_form_configs", "requester_config"), newConfig);
      setAlertMessage({ message: "הגדרת שדה 'הערה' עודכנה.", type: "success" });
    } catch (error) {
      console.error("Error updating hideNoteField:", error);
      setAlertMessage({ message: "שגיאה בעדכון הגדרת שדה 'הערה'.", type: "error" });
    }
  };
  const openFieldEditorModal = (roleType, field = null) => {
    setEditingRoleType(roleType);
    setEditingField(field);
    setShowFieldEditor(true);
  };
  const handleSaveCustomField = async (fieldData) => {
    const roleConfig = editingRoleType === 'requester' ? requesterFormConfig : volunteerFormConfig;

    if (!editingField && roleConfig.customFields.some(f => f.name === fieldData.name)) {
      setAlertMessage({ message: `שדה עם המזהה '${fieldData.name}' כבר קיים.`, type: "error" });
      return;
    }

    const updatedFields = editingField
      ? roleConfig.customFields.map(f => f.name === editingField.name ? fieldData : f)
      : [...roleConfig.customFields, fieldData];

    const newConfig = { ...roleConfig, customFields: updatedFields };

    try {
      await setDoc(doc(db, "admin_form_configs", `${editingRoleType}_config`), newConfig);

      setAlertMessage({ message: "שדה מותאם אישית נשמר בהצלחה.", type: "success" });
      setShowFieldEditor(false);
      setEditingField(null);
    } catch (error) {
      console.error("Error saving custom field:", error);
      setAlertMessage({ message: "שגיאה בשמירת שדה מותאם אישית.", type: "error" });
    }
  };
  const handleDeleteCustomField = async (roleType, fieldNameToDelete) => {
    if (!window.confirm(`האם אתה בטוח שברצונך למחוק את השדה '${fieldNameToDelete}'?`)) return;

    const roleConfig = roleType === 'requester' ? requesterFormConfig : volunteerFormConfig;

    const updatedFields = roleConfig.customFields.filter(f => f.name !== fieldNameToDelete);
    const newConfig = { ...roleConfig, customFields: updatedFields };

    try {
      await setDoc(doc(db, "admin_form_configs", `${roleType}_config`), newConfig);

      setAlertMessage({ message: "שדה מותאם אישית נמחק.", type: "success" });
    } catch (error) {
      console.error("Error deleting custom field:", error);
      setAlertMessage({ message: "שגיאה במחיקת שדה מותאם אישית.", type: "error" });
    }
  };
  const renderCustomFieldsList = (roleType, fieldsConfig) => (
    fieldsConfig.customFields.map(field => (
      <div key={field.name} className="flex flex-col sm:flex-row justify-between items-start sm:items-center p-3 border rounded-md mb-2 bg-gray-50 shadow-sm">
        <div className="flex-grow flex flex-wrap items-center mb-2 sm:mb-0">
          <span className="font-medium text-gray-700">{field.label}</span>
          <span className="text-xs text-gray-500 ml-2">({field.name})</span>
          <span className="text-xs text-gray-500 ml-2">- {field.type}</span>
          {field.required && <span className="text-red-500 text-xs ml-1">*חובה</span>}
          {field.shareWithPartner && <span className="text-xs text-blue-500 ml-2 bg-blue-100 px-1.5 py-0.5 rounded-full border border-blue-200">משותף</span>}
        </div>
        <div className="flex-shrink-0 flex gap-2 self-end sm:self-center">
          <Button variant="outline" size="sm" onClick={() => openFieldEditorModal(roleType, field)} className="text-blue-600 border-blue-300 hover:bg-blue-50">ערוך</Button>
          <Button variant="destructive" size="sm" onClick={() => handleDeleteCustomField(roleType, field.name)} className="bg-red-500 hover:bg-red-600 text-white">מחק</Button>
        </div>
      </div>
    ))
  );
  const openChat = async (chatter) => {
    setUserSelectedForChat(chatter);
    setMessages([]);
    if (chatter.conversationsWithAdminId) {
      const messagesRef = collection(db, "conversations", chatter.conversationsWithAdminId, "messages");
      const messagesSnapshot = await getDocs(messagesRef);

      const batch = writeBatch(db);
      messagesSnapshot.docs.forEach(messageDoc => {
        const messageData = messageDoc.data();
        if (messageData.senderId !== "1" && !messageData.seenByOther) {
          batch.update(messageDoc.ref, { seenByOther: true });
        }
      });
      await batch.commit();

      const msgs = await getDocs(query(collection(db, "conversations", chatter.conversationsWithAdminId, "messages"), orderBy("timestamp")));
      setMessages(msgs.docs.map((d) => ({ id: d.id, ...d.data() })));
    }
    setShowChatPanel(true);
  };
  const closeChat = () => {
    setUserSelectedForChat(null);
    setShowChatPanel(false);
    setNewMsg("");
    setMessages([]);
  };
  const sendMessage = async () => {
    if (!newMsg.trim() || !userSelectedForChat) return;
    try {
      let convoId = userSelectedForChat.conversationsWithAdminId;
      if (!convoId) {
        convoId = generateRandomId();
        const userRoleDoc = userSelectedForChat.role === "volunteer" ? "Volunteers" : "Requesters";
        await updateDoc(doc(db, "Users", "Info", userRoleDoc, userSelectedForChat.id), { conversationsWithAdminId: convoId });
        setUserSelectedForChat(prev => ({ ...prev, conversationsWithAdminId: convoId }));
      }
      const messageData = { text: newMsg.trim(), senderId: "1", timestamp: serverTimestamp(), seenByOther: false };
      await addDoc(collection(db, "conversations", convoId, "messages"), messageData);
      setMessages(prev => [...prev, messageData]);
      setNewMsg("");
    } catch (error) {
      setAlertMessage({ message: "שגיאה בשליחת ההודעה", type: "error" });
    }
  };
  return (<>{activeTab === "volunteers" && (
    <Card>
      <CardContent>
        <h3 className="font-semibold mb-4 text-orange-700">מתנדבים ממתינים לאישור</h3>
        {filteredVolunteers.length === 0 ? <p className="text-orange-600/80">אין מתנדבים בהמתנה.</p> : (
          <div className="space-y-2">
            {currentVolunteers.map(v => (
              <div key={v.id} className="flex flex-col md:flex-row md:justify-between md:items-start bg-orange-50/50 p-3 rounded border border-orange-100">
                <div className="flex-grow">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 w-full">
                    <div>
                      <h4 className="font-semibold text-orange-800 mb-2">פרטי מתנדב</h4>
                      <p className="text-sm text-orange-600"><strong>שם:</strong> {v.fullName}</p>
                      <p className="text-sm text-orange-600"><strong>אימייל:</strong> {v.email}</p>
                      <p className="text-sm text-orange-600"><strong>מקצוע:</strong> {v.profession}</p>
                      {v.age && <p className="text-sm text-orange-600"><strong>גיל:</strong> {v.age}</p>}
                      {v.gender && <p className="text-sm text-orange-600"><strong>מגדר:</strong> {v.gender}</p>}
                      {v.location && <p className="text-sm text-orange-600"><strong>מיקום:</strong> {v.location}</p>}
                    </div>
                    <div>
                      <h4 className="font-semibold text-orange-800 mb-2">פרטים נוספים</h4>
                      {v.experience && <p className="text-sm text-orange-600"><strong>ניסיון:</strong> {v.experience}</p>}
                      {v.maritalStatus && <p className="text-sm text-orange-600"><strong>מצב משפחתי:</strong> {v.maritalStatus}</p>}
                      {v.motivation && <p className="text-sm text-orange-600"><strong>מוטיבציה:</strong> {v.motivation}</p>}
                      {v.strengths && <p className="text-sm text-orange-600"><strong>חוזקות:</strong> {v.strengths}</p>}
                      {v.availableDays?.length > 0 && <p className="text-sm text-orange-600"><strong>ימים פנויים:</strong> {v.availableDays.join(", ")}</p>}
                      {v.availableHours?.length > 0 && <p className="text-sm text-orange-600"><strong>שעות פנויות:</strong> {v.availableHours.join(", ")}</p>}
                      <AdminCustomDetails user={v} config={volunteerFormConfig} title={"מידע מותאם אישית:"} />
                    </div>
                  </div>
                </div>
                <div className="flex flex-row md:flex-col gap-2 mt-4 md:mt-0 md:ml-4 flex-shrink-0">
                  <Button variant="outline" onClick={() => approveVolunteer(v.id)}>אשר מתנדב</Button>
                  <Button variant="outline" onClick={() => declineVolunteer(v.id)}>דחה מתנדב</Button>
                </div>
              </div>
            ))}
            <div className="flex justify-between items-center mt-4">
              <Button onClick={() => setVolunteerCurrentPage(p => Math.max(1, p - 1))} disabled={volunteerCurrentPage === 1} variant="outline">הקודם</Button>
              <span className="text-orange-700">עמוד {volunteerCurrentPage} מתוך {totalVolunteerPages}</span>
              <Button onClick={() => setVolunteerCurrentPage(p => Math.min(totalVolunteerPages, p + 1))} disabled={volunteerCurrentPage === totalVolunteerPages} variant="outline">הבא</Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )}{activeTab === "approvals" && (
    <Card>
      <CardContent>
        <h3 className="font-semibold mb-4 text-orange-700">התאמות ממתינות לאישור</h3>
        {filteredPendingRequests.length === 0 ? <p className="text-orange-600/80">אין התאמות ממתינות.</p> : (
          <div className="space-y-4">
            {currentApprovals.map(request => (
              <div key={request.id} className="flex flex-col md:flex-row md:justify-between md:items-start border rounded p-4 bg-orange-50/50">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 flex-grow">
                  <div>
                    <h4 className="font-semibold text-orange-800 mb-2">פרטי הפונה</h4>
                    <p className="text-sm text-orange-600"><strong>שם:</strong> {getRequesterDisplayName(request.requesterInfo)}</p>
                    <p className="text-sm text-orange-600"><strong>אימייל:</strong> {request.requesterInfo?.email}</p>
                    <p className="text-sm text-orange-600"><strong>גיל:</strong> {request.requesterInfo?.age}</p>
                    {request.requesterInfo?.gender && <p className="text-sm text-orange-600"><strong>מגדר:</strong> {request.requesterInfo.gender}</p>}
                    <p className="text-sm text-orange-600"><strong>סיבת פנייה:</strong> {request.requesterInfo?.reason}</p>
                    <AdminCustomDetails user={request.requesterInfo} config={requesterFormConfig} title={"מידע מותאם אישית (פונה):"} />
                  </div>
                  <div>
                    <h4 className="font-semibold text-orange-800 mb-2">פרטי המתנדב</h4>
                    <p className="text-sm text-orange-600"><strong>שם:</strong> {request.volunteerInfo?.fullName}</p>
                    <p className="text-sm text-orange-600"><strong>אימייל:</strong> {request.volunteerInfo?.email}</p>
                    <p className="text-sm text-orange-600"><strong>מקצוע:</strong> {request.volunteerInfo?.profession}</p>
                    <p className="text-sm text-orange-600"><strong>התאמות פעילות:</strong> {request.volunteerInfo?.activeMatchIds?.length || 0}</p>
                    <AdminCustomDetails user={request.volunteerInfo} config={volunteerFormConfig} title={"מידע מותאם אישית (מתנדב):"} />
                  </div>
                </div>
                <div className="flex flex-row md:flex-col gap-2 mt-4 md:mt-0 md:ml-4 flex-shrink-0">
                  <Button variant="outline" onClick={() => approveRequest(request.id, request)}>אשר התאמה</Button>
                  <Button variant="outline" onClick={() => declineRequest(request.id)}>דחה התאמה</Button>
                </div>
              </div>
            ))}
            <div className="flex justify-between items-center mt-4">
              <Button onClick={() => setApprovalCurrentPage(p => Math.max(1, p - 1))} disabled={approvalCurrentPage === 1} variant="outline">הקודם</Button>
              <span className="text-orange-700">עמוד {approvalCurrentPage} מתוך {totalApprovalPages}</span>
              <Button onClick={() => setApprovalCurrentPage(p => Math.min(totalApprovalPages, p + 1))} disabled={approvalCurrentPage === totalApprovalPages} variant="outline">הבא</Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )}{activeTab === "matches" && (
    <Card>
      <CardContent>
        <h3 className="font-semibold mb-4 text-orange-700">פיקוח התאמות פעילות</h3>
        {showSessionDetails ? (
          <div className="space-y-4">
            <Button onClick={() => {
              setShowSessionDetails(false);
              setSelectedMatchForDetails(null);
            }}>
              חזור לרשימת ההתאמות
            </Button>
            <h4 className="text-xl font-semibold text-orange-800">פירוט פגישות עבור התאמה</h4>
            {loadingSessions ? (
              <LoadingSpinner />
            ) : filteredMatchSessions.length === 0 ? (
              <p className="text-orange-600/80">אין פגישות זמינות עבור התאמה זו.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr className="bg-orange-50">
                      <th className="border border-orange-100 p-2 text-orange-800">תאריך ושעה</th>
                      <th className="border border-orange-100 p-2 text-orange-800">סטטוס</th>
                      <th className="border border-orange-100 p-2 text-orange-800">משך (דקות)</th>
                      <th className="border border-orange-100 p-2 text-orange-800">מיקום</th>
                      <th className="border border-orange-100 p-2 text-orange-800">הערה</th>
                      <th className="border border-orange-100 p-2 text-orange-800">סיכום</th>
                    </tr>
                  </thead>
                  <tbody>
                    {currentMatchSessions.map(session => (
                      <tr key={session.id} className="hover:bg-orange-50/50">
                        <td className="border border-orange-100 p-2 text-orange-700">
                          {session.scheduledTime ? new Date(session.scheduledTime.seconds * 1000).toLocaleString() : 'N/A'}
                        </td>
                        <td className="border border-orange-100 p-2 text-orange-700">{session.status || 'N/A'}</td>
                        <td className="border border-orange-100 p-2 text-orange-700">{session.durationMinutes || 'N/A'}</td>
                        <td className="border border-orange-100 p-2 text-orange-700">{session.location || 'N/A'}</td>
                        <td className="border border-orange-100 p-2 text-orange-700">{session.notes || 'N/A'}</td>
                        <td className="border border-orange-100 p-2 text-orange-700">
                          <span
                            className="text-blue-600 hover:underline cursor-pointer"
                            onClick={() => setSelectedSessionForView(session.sessionSummary)}
                          >
                            צפייה
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <div className="flex justify-between items-center mt-4">
              <Button
                onClick={() => setMatchSessionCurrentPage(prev => Math.max(1, prev - 1))}
                disabled={matchSessionCurrentPage === 1}
                variant="outline"
              >
                הקודם
              </Button>
              <span className="text-orange-700">
                עמוד {matchSessionCurrentPage} מתוך {totalMatchSessionPages}
              </span>
              <Button
                onClick={() => setMatchSessionCurrentPage(prev => Math.min(totalMatchSessionPages, prev + 1))}
                disabled={matchSessionCurrentPage === totalMatchSessionPages}
                variant="outline"
              >
                הבא
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div className="mb-4">
              <input
                type="text"
                placeholder="חיפוש התאמה לפי שם פונה/מתנדב..."
                value={activeMatchSearch}
                onChange={e => setActiveMatchSearch(e.target.value)}
                className="border rounded px-3 py-2 w-full"
              />
            </div>

            {activeMatches.length === 0 ? (
              <p className="text-orange-600/80">אין התאמות פעילות.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr className="bg-orange-50">
                      <th className="border border-orange-100 p-2 text-orange-800 cursor-pointer" onClick={() => handleMatchSort('requesterInfo.fullName')}>פונה{matchSortColumn === 'requesterInfo.fullName' && (matchSortOrder === 'asc' ? ' ▲' : ' ▼')}</th>
                      <th className="border border-orange-100 p-2 text-orange-800 cursor-pointer" onClick={() => handleMatchSort('volunteerInfo.fullName')}>מתנדב{matchSortColumn === 'volunteerInfo.fullName' && (matchSortOrder === 'asc' ? ' ▲' : ' ▼')}</th>
                      <th className="border border-orange-100 p-2 text-orange-800">פגישות</th>
                      <th className="border border-orange-100 p-2 text-orange-800">ביטול התאמה</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeMatches
                      .filter(match =>
                        match.requesterInfo?.fullName?.toLowerCase().includes(activeMatchSearch.toLowerCase()) ||
                        match.volunteerInfo?.fullName?.toLowerCase().includes(activeMatchSearch.toLowerCase()) ||
                        match.requestId?.toLowerCase().includes(activeMatchSearch.toLowerCase())
                      )
                      .filter(match => {
                        if (matchRequesterFilter !== "all" && match.requesterId !== matchRequesterFilter) return false;
                        if (matchVolunteerFilter !== "all" && match.volunteerId !== matchVolunteerFilter) return false;
                        return true;
                      })
                      .sort((a, b) => {
                        if (!matchSortColumn) return 0;
                        let aValue;
                        let bValue;
                        if (matchSortColumn === 'requesterInfo.fullName') {
                          aValue = a.requesterInfo?.fullName || '';
                          bValue = b.requesterInfo?.fullName || '';
                        } else if (matchSortColumn === 'volunteerInfo.fullName') {
                          aValue = a.volunteerInfo?.fullName || '';
                          bValue = b.volunteerInfo?.fullName || '';
                        } else {
                          aValue = a[matchSortColumn];
                          bValue = b[matchSortColumn];
                        }
                        if (typeof aValue === 'string' && typeof bValue === 'string') {
                          return matchSortOrder === 'asc' ? aValue.localeCompare(bValue) : bValue.localeCompare(aValue);
                        } else {
                          return matchSortOrder === 'asc' ? aValue - bValue : bValue - aValue;
                        }
                      })
                      .slice(
                        (activeMatchCurrentPage - 1) * itemsPerPage,
                        activeMatchCurrentPage * itemsPerPage
                      )
                      .map(match => (
                        <tr key={match.id} className="hover:bg-orange-50/50">
                          <td className="border p-2 font-bold underline text-orange-700">
                            {match.requesterInfo ? (
                              <HoverCard user={match.requesterInfo} adminConfig={requesterFormConfig}>
                                {match.requesterInfo.fullName || 'N/A'}
                              </HoverCard>
                            ) : (
                              'N/A'
                            )}
                          </td>
                          <td className="border p-2 font-bold underline text-orange-700">
                            {match.volunteerInfo ? (
                              <HoverCard user={match.volunteerInfo} adminConfig={volunteerFormConfig}>
                                {match.volunteerInfo.fullName || 'N/A'}
                              </HoverCard>
                            ) : (
                              'N/A'
                            )}
                          </td>
                          <td className="border border-orange-100 p-2 text-center">
                            <span
                              className="text-blue-600 hover:underline cursor-pointer"
                              onClick={() => {
                                setSelectedMatchForDetails(match.id);
                                setShowSessionDetails(true);
                              }}
                            >
                              צפייה
                            </span>
                          </td>
                          <td className="border border-orange-100 p-2 text-center">
                            <button
                              onClick={() => {
                                setSelectedMatchForDetails(match.id);
                                setShowSessionDetails(false);
                                setShowCancelMatchModal(true);
                              }}
                              className="p-2 rounded-full text-red-600 hover:text-white hover:bg-red-600 focus:outline-none transition-colors duration-200 flex items-center justify-center mx-auto"
                            >
                              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                              </svg>
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            )}
            <div className="flex justify-between items-center mt-4">
              <Button
                onClick={() => setActiveMatchCurrentPage(prev => Math.max(1, prev - 1))}
                disabled={activeMatchCurrentPage === 1}
                variant="outline"
              >
                הקודם
              </Button>
              <span className="text-orange-700">
                עמוד {activeMatchCurrentPage} מתוך {Math.ceil(activeMatches.length / itemsPerPage)}
              </span>
              <Button
                onClick={() => setActiveMatchCurrentPage(prev => Math.min(Math.ceil(activeMatches.length / itemsPerPage), prev + 1))}
                variant="outline"
              >
                הבא
              </Button>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )}{activeTab === "users" && (
    <Card>
      <CardContent>
        <h3 className="font-semibold mb-4 text-orange-700">כל המשתמשים במערכת </h3>
        <div className="mb-4">
          <input
            type="text"
            placeholder="חיפוש משתמש לפי שם או אימייל..."
            value={userSearch}
            onChange={e => setUserSearch(e.target.value)}
            className="border rounded px-3 py-2 w-full mb-4"
          />
        </div>
        <div className="flex flex-col sm:flex-row gap-4 mb-4">
          <div className="flex flex-col">
            <label htmlFor="roleFilter" className="text-sm font-medium text-gray-700 mb-1">סנן לפי תפקיד:</label>
            <select
              id="roleFilter"
              value={roleFilter}
              onChange={e => setRoleFilter(e.target.value)}
              className="border rounded px-3 py-2"
            >
              <option value="all">כל התפקידים</option>
              <option value="volunteer">מתנדב</option>
              <option value="requester">פונה</option>
              <option value="admin-first">מנהל רמה 1</option>
              <option value="admin-second">מנהל רמה 2</option>
            </select>
          </div>

          <div className="flex flex-col">
            <label htmlFor="statusFilter" className="text-sm font-medium text-gray-700 mb-1">סנן לפי סטטוס:</label>
            <select
              id="statusFilter"
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              className="border rounded px-3 py-2"
            >
              <option value="all">כל הסטטוסים</option>
              <option value="פעיל">פעיל</option>
              <option value="ממתין לאישור">ממתין לאישור</option>
              <option value="נדחה">נדחה</option>
              <option value="לא פעיל">לא פעיל</option>
            </select>
          </div>

          <div className="flex flex-col">
            <label htmlFor="personalFilter" className="text-sm font-medium text-gray-700 mb-1">סנן לפי אישי:</label>
            <select
              id="personalFilter"
              value={personalFilter}
              onChange={e => setPersonalFilter(e.target.value)}
              className="border rounded px-3 py-2"
            >
              <option value="all">הכל</option>
              <option value="true">כן</option>
              <option value="false">לא</option>
            </select>
          </div>

          <div className="flex flex-col">
            <label htmlFor="activeMatchesFilter" className="text-sm font-medium text-gray-700 mb-1">סנן לפי התאמות פעילות:</label>
            <select
              id="activeMatchesFilter"
              value={activeMatchesFilter}
              onChange={e => setActiveMatchesFilter(e.target.value)}
              className="border rounded px-3 py-2"
            >
              <option value="all">הכל</option>
              <option value="hasMatches">עם התאמות</option>
              <option value="noMatches">ללא התאמות</option>
            </select>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-orange-50">
                <th className="border border-orange-100 p-1 sm:p-2 text-orange-800 cursor-pointer" onClick={() => handleSort('fullName')}>שם{sortColumn === 'fullName' && (sortOrder === 'asc' ? ' ▲' : ' ▼')}</th>
                <th className="border border-orange-100 p-1 sm:p-2 text-orange-800 cursor-pointer hidden md:table-cell" onClick={() => handleSort('email')}>אימייל{sortColumn === 'email' && (sortOrder === 'asc' ? ' ▲' : ' ▼')}</th>
                <th className="border border-orange-100 p-1 sm:p-2 text-orange-800 cursor-pointer" onClick={() => handleSort('role')}>תפקיד{sortColumn === 'role' && (sortOrder === 'asc' ? ' ▲' : ' ▼')}</th>
                <th className="border border-orange-100 p-1 sm:p-2 text-orange-800 cursor-pointer" onClick={() => handleSort('approved')}>סטטוס{sortColumn === 'approved' && (sortOrder === 'asc' ? ' ▲' : ' ▼')}</th>
                <th className="border border-orange-100 p-1 sm:p-2 text-orange-800 cursor-pointer hidden sm:table-cell" onClick={() => handleSort('personal')}>אישי{sortColumn === 'personal' && (sortOrder === 'asc' ? ' ▲' : ' ▼')}</th>
                <th className="border border-orange-100 p-1 sm:p-2 text-orange-800 cursor-pointer hidden sm:table-cell" onClick={() => handleSort('activeMatchIds')}>התאמות{sortColumn === 'activeMatchIds' && (sortOrder === 'asc' ? ' ▲' : ' ▼')}</th>
                <th className="border border-orange-100 p-1 sm:p-2 text-orange-800 cursor-pointer" onClick={() => handleSort('unreadMessages')}>צ'אט{sortColumn === 'unreadMessages' && (sortOrder === 'asc' ? ' ▲' : ' ▼')}</th>
                <th className="w-24 border border-orange-100 p-1 sm:p-2 text-orange-800 cursor-pointer">מחיקה</th>
              </tr>
            </thead>
            <tbody>
              {currentUsers.map(u => (
                <tr key={`${u.id}-${u.role}`} className="hover:bg-orange-50/50">
                  <td className="border p-2 font-bold underline text-orange-700"><HoverCard user={u} adminConfig={u.role === 'requester' ? requesterFormConfig : volunteerFormConfig}>{u.fullName}</HoverCard></td>
                  <td className="border border-orange-100 p-1 sm:p-2 text-orange-700 hidden md:table-cell">{u.email}</td>
                  <td className="border border-orange-100 p-1 sm:p-2 text-orange-700">
                    {u.role === 'volunteer' && 'מתנדב'}
                    {u.role === 'requester' && 'פונה'}
                    {u.role === 'admin-first' && 'מנהל רמה 1'}
                    {u.role === 'admin-second' && 'מנהל רמה 2'}
                  </td>
                  <td className="border border-orange-100 p-1 sm:p-2 text-orange-700 w-40">
                    <div className="flex items-center justify-between min-h-[28px]">
                      {u.derivedDisplayStatus === "ממתין לאישור" && (
                        <span className="text-amber-600 font-medium text-sm">ממתין לאישור</span>
                      )}
                      {u.derivedDisplayStatus === "פעיל" && (
                        <span className="text-emerald-600 font-medium text-sm">פעיל</span>
                      )}
                      {u.derivedDisplayStatus === "נדחה" && (
                        <>
                          <span className="text-red-600 font-medium text-sm">נדחה</span>
                          <button
                            onClick={() => approveVolunteer(u.id)}
                            className="mr-1 px-2 py-1 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white rounded-md text-xs font-medium shadow-sm hover:shadow-md transition-all duration-200 whitespace-nowrap border border-emerald-400"
                            title="אישור מחדש"
                          >
                            אישור ✓
                          </button>
                        </>
                      )}
                      {u.derivedDisplayStatus === "לא פעיל" && (
                        <span className="text-slate-500 font-medium text-sm">לא פעיל</span>
                      )}
                    </div>
                  </td>
                  <td className="border border-orange-100 p-1 sm:p-2 text-center hidden sm:table-cell">
                    {u.personal ? 'כן' : 'לא'}
                  </td>
                  <td className="border border-orange-100 p-1 sm:p-2 text-center hidden sm:table-cell">
                    {u.role === 'requester'
                      ? (u.activeMatchId ? <span className="text-green-600">כן</span> : <span className="text-red-600">לא</span>)
                      : (u.activeMatchIds?.length || 0) === 0
                        ? <span className="text-red-600">0</span>
                        : <span className="text-green-600">{u.activeMatchIds?.length || 0}</span>
                    }
                  </td>
                  <td className="border border-orange-100 p-1 sm:p-2 text-center">
                    <AdminChatButton
                      conversationId={u.conversationsWithAdminId}
                      onClick={() => openChat(u)}
                      currentUserId="1"
                      otherUserId={u.id}
                      isDisabled={u.approved === "declined"}
                    />
                  </td>
                  <td className="border border-orange-100 p-1 sm:p-2 text-center">
                    <button
                      className="p-2 rounded-full text-red-600 hover:text-white hover:bg-red-600 focus:outline-none transition-colors duration-200 flex items-center justify-center mx-auto"
                      onClick={() => {
                        setshowDeleteUserModal(true);
                        setShowSessionDetails(false);
                        setSelectedUserForDelete(u);
                      }}
                      title="מחק משתמש"
                    >
                      <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex justify-between items-center mt-4">
          <Button
            onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
            disabled={currentPage === 1}
            variant="outline"
          >
            הקודם
          </Button>
          <span className="text-orange-700">
            עמוד {currentPage} מתוך {totalPages}
          </span>
          <Button
            onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
            disabled={currentPage === totalPages}
            variant="outline"
          >
            הבא
          </Button>
        </div>
      </CardContent>
    </Card>
  )}{activeTab === 'EventCreation' && <EventCreation />}{activeTab === 'EventList' && <AdminEventList />}{activeTab === "formCustomization" && (
    <Card className="shadow-lg">
      <CardContent className="p-6 space-y-8">
        <h3 className="text-2xl font-bold text-orange-800 text-center border-b pb-4 mb-6">שינוי תנאי הרשמה</h3>
        <div className="p-6 border border-orange-200 rounded-xl bg-orange-50/50 shadow-md">
          <h4 className="text-xl font-semibold text-orange-800 mb-4">טופס פונים</h4>
          <div className="flex items-center mb-6 p-3 bg-white rounded-lg shadow-sm">
            <input type="checkbox" id="hideNoteField" checked={requesterFormConfig.hideNoteField} onChange={handleToggleHideNote} className="h-5 w-5 text-orange-600" />
            <label htmlFor="hideNoteField" className="ml-3 text-md font-medium text-gray-700">הסתר את שדה "משהו מהלב..."</label>
          </div>
          <h5 className="text-lg font-medium text-orange-700 mb-3">שדות מותאמים אישית לפונים:</h5>
          {requesterFormConfig.customFields?.length > 0 ? renderCustomFieldsList('requester', requesterFormConfig) : <p>אין שדות מותאמים.</p>}
          <Button onClick={() => openFieldEditorModal('requester')} className="mt-4 bg-orange-500">הוסף שדה לפונים</Button>
        </div>
        <div className="p-6 border border-blue-200 rounded-xl bg-blue-50/50 shadow-md">
          <h4 className="text-xl font-semibold text-blue-800 mb-4">טופס מתנדבים</h4>
          <h5 className="text-lg font-medium text-blue-700 mb-3">שדות מותאמים אישית למתנדבים:</h5>
          {volunteerFormConfig.customFields?.length > 0 ? renderCustomFieldsList('volunteer', volunteerFormConfig) : <p>אין שדות מותאמים.</p>}
          <Button onClick={() => openFieldEditorModal('volunteer')} className="mt-4 bg-blue-500">הוסף שדה למתנדבים</Button>
        </div>
      </CardContent>
    </Card>
  )}{activeTab === "analytics" && (
    <AdminAnalyticsTab />
  )}{showFieldEditor && <CustomFieldEditor field={editingField} onSave={handleSaveCustomField} onCancel={() => { setShowFieldEditor(false); setEditingField(null); }} />}<ViewSessionSummaryModal isOpen={!!selectedSessionForView} onClose={() => setSelectedSessionForView(null)} sessionSummary={selectedSessionForView} /><CustomAlert message={alertMessage?.message} onClose={() => setAlertMessage(null)} type={alertMessage?.type} /><CancelMatchModal isOpen={showCancelMatchModal} onClose={() => setShowCancelMatchModal(false)} match={activeMatches.find(m => m.id === selectedMatchForDetails)} onConfirm={() => cancelMatch(selectedMatchForDetails)} /><DeleteUserModal isOpen={showDeleteUserModal} onClose={() => { setshowDeleteUserModal(false); setSelectedUserForDelete(null); }} user={selectedUserForDelete} onConfirm={() => deleteUser(selectedUserForDelete)} /><ChatPanel isOpen={showChatPanel} onClose={closeChat} messages={messages} newMsg={newMsg} setNewMsg={setNewMsg} onSend={sendMessage} chatPartnerName={userSelectedForChat?.fullName || 'שיחה'} currentUserId="1" /></>);
}

export default memo(LegacyAdminTabs);

const ViewSessionSummaryModal = ({ isOpen, onClose, sessionSummary }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <Card className="w-full max-w-lg bg-white p-6">
        <CardContent>
          <h2 className="text-2xl font-bold mb-4 text-orange-800">סיכום פגישה</h2>
          <p className="text-gray-700 whitespace-pre-wrap">{sessionSummary}</p>
          <div className="flex justify-end mt-6">
            <Button onClick={onClose}>סגור</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
