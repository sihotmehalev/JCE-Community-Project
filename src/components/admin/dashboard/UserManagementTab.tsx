import { useCallback, useState } from "react";
import Card from "../../ui/card";
import CardContent from "../../ui/CardContent";
import Button from "../../ui/Button";
import DeleteUserModal from "../../ui/DeleteUserModal";
import ChatPanel from "../../ui/ChatPanel";
import CustomAlert from "../../ui/CustomAlert";
import AdminChatButton from "../../ui/AdminChatButton";
import type { CustomAlertType } from "../../ui/CustomAlert";
import HoverCard from "../../ui/HoverCard";
import { approveVolunteer } from "../../../api/adminApprovalApi";
import { deleteAdminUser } from "../../../api/adminUserApi";
import { useAdminChat } from "../../../hooks/useAdminChat";
import { useAdminUserList } from "../../../hooks/useAdminUserList";
import type { AdminFormConfig, AdminPerson } from "../../../types/admin.types";

interface UserManagementTabProps {
  users: readonly AdminPerson[];
  requesterFormConfig: AdminFormConfig;
  volunteerFormConfig: AdminFormConfig;
  isActive: boolean;
}

export default function UserManagementTab({
  users,
  requesterFormConfig,
  volunteerFormConfig,
  isActive,
}: UserManagementTabProps) {
  const [alert, setAlert] = useState<{
    message: string;
    type: CustomAlertType;
  } | null>(null);
  const [selectedUserForDelete, setSelectedUserForDelete] = useState<AdminPerson | null>(null);
  const [deletingUser, setDeletingUser] = useState(false);
  const reportChatError = useCallback(
    (message: string) => setAlert({ message, type: "error" }),
    [],
  );
  const chat = useAdminChat(reportChatError);
  const userList = useAdminUserList(users, isActive);

  const handleApproveVolunteer = async (id: string) => {
    try {
      await approveVolunteer(id);
      setAlert({ message: "מתנדב אושר בהצלחה!", type: "success" });
    } catch (error) {
      console.error("Error approving volunteer:", error);
      setAlert({ message: "שגיאה באישור המתנדב", type: "error" });
    }
  };

  const handleDeleteUser = async () => {
    if (!selectedUserForDelete || deletingUser) return;
    setDeletingUser(true);
    try {
      await deleteAdminUser(selectedUserForDelete);
      setSelectedUserForDelete(null);
      setAlert({ message: "המשתמש נמחק בהצלחה", type: "success" });
    } catch (error) {
      console.error("Error deleting user:", error);
      setAlert({ message: "שגיאה במחיקת המשתמש", type: "error" });
    } finally {
      setDeletingUser(false);
    }
  };

  return (
    <>
      <Card>
        <CardContent>
          <h3 className="font-semibold mb-4 text-orange-700">כל המשתמשים במערכת</h3>
          <div className="mb-4">
            <input
              type="text"
              aria-label="חיפוש משתמש לפי שם או אימייל"
              placeholder="חיפוש משתמש לפי שם או אימייל..."
              value={userList.search}
              onChange={event => userList.setSearch(event.target.value)}
              className="border rounded px-3 py-2 w-full mb-4"
            />
          </div>
          <div className="flex flex-col sm:flex-row gap-4 mb-4">
            <div className="flex flex-col">
              <label htmlFor="roleFilter" className="text-sm font-medium text-gray-700 mb-1">סנן לפי תפקיד:</label>
              <select
                id="roleFilter"
                value={userList.roleFilter}
                onChange={event => userList.setRoleFilter(event.target.value)}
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
                value={userList.statusFilter}
                onChange={event => userList.setStatusFilter(event.target.value)}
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
                value={userList.personalFilter}
                onChange={event => userList.setPersonalFilter(event.target.value)}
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
                value={userList.activeMatchesFilter}
                onChange={event => userList.setActiveMatchesFilter(event.target.value)}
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
                  <th className="border border-orange-100 p-1 sm:p-2 text-orange-800">
                    <button onClick={() => userList.handleSort("fullName")}>שם{userList.sortColumn === "fullName" && (userList.sortOrder === "asc" ? " ▲" : " ▼")}</button>
                  </th>
                  <th className="border border-orange-100 p-1 sm:p-2 text-orange-800 hidden md:table-cell">
                    <button onClick={() => userList.handleSort("email")}>אימייל{userList.sortColumn === "email" && (userList.sortOrder === "asc" ? " ▲" : " ▼")}</button>
                  </th>
                  <th className="border border-orange-100 p-1 sm:p-2 text-orange-800">
                    <button onClick={() => userList.handleSort("role")}>תפקיד{userList.sortColumn === "role" && (userList.sortOrder === "asc" ? " ▲" : " ▼")}</button>
                  </th>
                  <th className="border border-orange-100 p-1 sm:p-2 text-orange-800">
                    <button onClick={() => userList.handleSort("approved")}>סטטוס{userList.sortColumn === "approved" && (userList.sortOrder === "asc" ? " ▲" : " ▼")}</button>
                  </th>
                  <th className="border border-orange-100 p-1 sm:p-2 text-orange-800 hidden sm:table-cell">
                    <button onClick={() => userList.handleSort("personal")}>אישי{userList.sortColumn === "personal" && (userList.sortOrder === "asc" ? " ▲" : " ▼")}</button>
                  </th>
                  <th className="border border-orange-100 p-1 sm:p-2 text-orange-800 hidden sm:table-cell">
                    <button onClick={() => userList.handleSort("activeMatchIds")}>התאמות{userList.sortColumn === "activeMatchIds" && (userList.sortOrder === "asc" ? " ▲" : " ▼")}</button>
                  </th>
                  <th className="border border-orange-100 p-1 sm:p-2 text-orange-800">
                    <button onClick={() => userList.handleSort("unreadMessages")}>צ'אט{userList.sortColumn === "unreadMessages" && (userList.sortOrder === "asc" ? " ▲" : " ▼")}</button>
                  </th>
                  <th className="w-24 border border-orange-100 p-1 sm:p-2 text-orange-800">מחיקה</th>
                </tr>
              </thead>
              <tbody>
                {userList.pageUsers.map(user => (
                  <tr key={`${user.id}-${user.role}`} className="hover:bg-orange-50/50">
                    <td className="border p-2 font-bold underline text-orange-700">
                      <HoverCard
                        user={user}
                        adminConfig={user.role === "requester" ? requesterFormConfig : volunteerFormConfig}
                      >
                        {user.fullName}
                      </HoverCard>
                    </td>
                    <td className="border border-orange-100 p-1 sm:p-2 text-orange-700 hidden md:table-cell">{user.email}</td>
                    <td className="border border-orange-100 p-1 sm:p-2 text-orange-700">
                      {user.role === "volunteer" && "מתנדב"}
                      {user.role === "requester" && "פונה"}
                    </td>
                    <td className="border border-orange-100 p-1 sm:p-2 text-orange-700 w-40">
                      <div className="flex items-center justify-between min-h-[28px]">
                        {user.derivedDisplayStatus === "ממתין לאישור" && (
                          <span className="text-amber-600 font-medium text-sm">ממתין לאישור</span>
                        )}
                        {user.derivedDisplayStatus === "פעיל" && (
                          <span className="text-emerald-600 font-medium text-sm">פעיל</span>
                        )}
                        {user.derivedDisplayStatus === "נדחה" && (
                          <>
                            <span className="text-red-600 font-medium text-sm">נדחה</span>
                            <button
                              onClick={() => void handleApproveVolunteer(user.id)}
                              className="mr-1 px-2 py-1 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white rounded-md text-xs font-medium shadow-sm hover:shadow-md transition-all duration-200 whitespace-nowrap border border-emerald-400"
                              title="אישור מחדש"
                            >
                              אישור ✓
                            </button>
                          </>
                        )}
                        {user.derivedDisplayStatus === "לא פעיל" && (
                          <span className="text-slate-500 font-medium text-sm">לא פעיל</span>
                        )}
                      </div>
                    </td>
                    <td className="border border-orange-100 p-1 sm:p-2 text-center hidden sm:table-cell">
                      {user.personal ? "כן" : "לא"}
                    </td>
                    <td className="border border-orange-100 p-1 sm:p-2 text-center hidden sm:table-cell">
                      {user.role === "requester"
                        ? (user.activeMatchId ? <span className="text-green-600">כן</span> : <span className="text-red-600">לא</span>)
                        : user.activeMatchIds.length === 0
                          ? <span className="text-red-600">0</span>
                          : <span className="text-green-600">{user.activeMatchIds.length}</span>}
                    </td>
                    <td className="border border-orange-100 p-1 sm:p-2 text-center">
                      <AdminChatButton
                        conversationId={user.conversationsWithAdminId}
                        onClick={() => void chat.openChat(user)}
                        currentUserId="1"
                        otherUserId={user.id}
                        unreadCount={user.unreadMessages}
                        ariaLabel={`פתח צ'אט עם ${user.fullName}`}
                        isDisabled={user.approved === "declined"}
                      />
                    </td>
                    <td className="border border-orange-100 p-1 sm:p-2 text-center">
                      <button
                        aria-label={`מחק את ${user.fullName}`}
                        className="p-2 rounded-full text-red-600 hover:text-white hover:bg-red-600 focus:outline-none transition-colors duration-200 flex items-center justify-center mx-auto"
                        onClick={() => setSelectedUserForDelete(user)}
                        title="מחק משתמש"
                      >
                        <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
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
              onClick={() => userList.setPage(currentPage => Math.max(1, currentPage - 1))}
              disabled={userList.page === 1}
              variant="outline"
            >
              הקודם
            </Button>
            <span className="text-orange-700">עמוד {userList.page} מתוך {userList.pageCount}</span>
            <Button
              onClick={() => userList.setPage(currentPage => Math.min(userList.pageCount, currentPage + 1))}
              disabled={userList.page === userList.pageCount}
              variant="outline"
            >
              הבא
            </Button>
          </div>
        </CardContent>
      </Card>
      <DeleteUserModal
        isOpen={selectedUserForDelete !== null}
        onClose={() => {
          if (!deletingUser) setSelectedUserForDelete(null);
        }}
        user={selectedUserForDelete}
        onConfirm={() => void handleDeleteUser()}
        isDeleting={deletingUser}
      />
      <ChatPanel
        isOpen={chat.isOpen}
        onClose={chat.closeChat}
        messages={chat.messages}
        newMsg={chat.newMessage}
        setNewMsg={chat.setNewMessage}
        onSend={() => void chat.sendMessage()}
        chatPartnerName={chat.selectedUser?.fullName || "שיחה"}
        currentUserId="1"
      />
      <CustomAlert message={alert?.message} onClose={() => setAlert(null)} type={alert?.type} />
    </>
  );
}
