import { memo, useCallback, useState } from "react";

import Card from "../../ui/card";
import CardContent from "../../ui/CardContent";
import Button from "../../ui/Button";
import DeleteUserModal from "../../ui/DeleteUserModal";
import ChatPanel from "../../ui/ChatPanel";
import CustomAlert from "../../ui/CustomAlert";
import AdminChatButton from "../../ui/AdminChatButton";
import HoverCard from "../../ui/HoverCard";

import { approveVolunteer } from "../../../api/adminApprovalApi";
import { deleteAdminUser } from "../../../api/adminUserApi";

import { useAdminChat } from "../../../hooks/useAdminChat";
import { useAdminUserList } from "../../../hooks/useAdminUserList";
import { useRequestedChat } from "../../../hooks/useRequestedChat";

import type { AdminFormConfig, AdminPerson } from "../../../types/admin.types";
import type { CustomAlertType } from "../../../types/customAlertType.types";

interface UserManagementTabProps {
  users: readonly AdminPerson[];
  requesterFormConfig: AdminFormConfig;
  volunteerFormConfig: AdminFormConfig;
  isActive: boolean;
  // Called when a notification link opens a user's chat, so the page can show this tab.
  onChatRequested: () => void;
}

type UserListState = ReturnType<typeof useAdminUserList>;
type UserRowData = UserListState["pageUsers"][number];
type UserSortColumn = Parameters<UserListState["handleSort"]>[0];

const USER_SORT_COLUMNS: readonly {
  key: UserSortColumn;
  label: string;
  className?: string;
}[] = [
  { key: "fullName", label: "שם" },
  { key: "email", label: "אימייל", className: "hidden md:table-cell" },
  { key: "role", label: "תפקיד" },
  { key: "approved", label: "סטטוס" },
  { key: "personal", label: "אישי", className: "hidden sm:table-cell" },
  { key: "activeMatchIds", label: "התאמות", className: "hidden sm:table-cell" },
  { key: "unreadMessages", label: "צ'אט" },
];

export default function UserManagementTab({
  users,
  requesterFormConfig,
  volunteerFormConfig,
  isActive,
  onChatRequested,
}: UserManagementTabProps) {
  const [alert, setAlert] = useState<{
    message: string;
    type: CustomAlertType;
  } | null>(null);
  const [selectedUserForDelete, setSelectedUserForDelete] =
    useState<AdminPerson | null>(null);
  const [deletingUser, setDeletingUser] = useState(false);

  const reportChatError = useCallback(
    (message: string) => setAlert({ message, type: "error" }),
    [],
  );
  const clearAlert = useCallback(() => setAlert(null), []);
  const chat = useAdminChat(reportChatError);
  const { openChat: openUserChat } = chat;
  const userList = useAdminUserList(users, isActive);

  const openRequestedChat = useCallback(
    (userId: string) => {
      const user = users.find(({ id }) => id === userId);
      if (!user) return false;
      onChatRequested();
      void openUserChat(user);
      return true;
    },
    [onChatRequested, openUserChat, users],
  );
  useRequestedChat(true, openRequestedChat);

  const handleApproveVolunteer = useCallback(async (id: string) => {
    try {
      await approveVolunteer(id);
      setAlert({ message: "מתנדב אושר בהצלחה!", type: "success" });
    } catch (error) {
      console.error("Error approving volunteer:", error);
      setAlert({ message: "שגיאה באישור המתנדב", type: "error" });
    }
  }, []);

  const handleDeleteUser = useCallback(async () => {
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
  }, [deletingUser, selectedUserForDelete]);

  const openChat = useCallback(
    (user: AdminPerson) => void openUserChat(user),
    [openUserChat],
  );
  const selectUserForDelete = useCallback(
    (user: AdminPerson) => setSelectedUserForDelete(user),
    [],
  );
  const closeDeleteModal = useCallback(() => {
    if (!deletingUser) setSelectedUserForDelete(null);
  }, [deletingUser]);

  return (
    <>
      <Card>
        <CardContent>
          <h3 className="font-semibold mb-4 text-orange-700">
            כל המשתמשים במערכת
          </h3>
          <UserFilters
            search={userList.search}
            setSearch={userList.setSearch}
            roleFilter={userList.roleFilter}
            setRoleFilter={userList.setRoleFilter}
            statusFilter={userList.statusFilter}
            setStatusFilter={userList.setStatusFilter}
            personalFilter={userList.personalFilter}
            setPersonalFilter={userList.setPersonalFilter}
            activeMatchesFilter={userList.activeMatchesFilter}
            setActiveMatchesFilter={userList.setActiveMatchesFilter}
          />
          <UserTable
            users={userList.pageUsers}
            requesterFormConfig={requesterFormConfig}
            volunteerFormConfig={volunteerFormConfig}
            sortColumn={userList.sortColumn}
            sortOrder={userList.sortOrder}
            onSort={userList.handleSort}
            page={userList.page}
            pageCount={userList.pageCount}
            setPage={userList.setPage}
            onApprove={handleApproveVolunteer}
            onOpenChat={openChat}
            onDelete={selectUserForDelete}
          />
        </CardContent>
      </Card>
      <DeleteUserModal
        isOpen={selectedUserForDelete !== null}
        onClose={closeDeleteModal}
        user={selectedUserForDelete}
        onConfirm={handleDeleteUser}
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
      <CustomAlert
        message={alert?.message}
        onClose={clearAlert}
        type={alert?.type}
      />
    </>
  );
}

interface UserFiltersProps {
  search: UserListState["search"];
  setSearch: UserListState["setSearch"];
  roleFilter: UserListState["roleFilter"];
  setRoleFilter: UserListState["setRoleFilter"];
  statusFilter: UserListState["statusFilter"];
  setStatusFilter: UserListState["setStatusFilter"];
  personalFilter: UserListState["personalFilter"];
  setPersonalFilter: UserListState["setPersonalFilter"];
  activeMatchesFilter: UserListState["activeMatchesFilter"];
  setActiveMatchesFilter: UserListState["setActiveMatchesFilter"];
}

const UserFilters = memo(function UserFilters({
  search,
  setSearch,
  roleFilter,
  setRoleFilter,
  statusFilter,
  setStatusFilter,
  personalFilter,
  setPersonalFilter,
  activeMatchesFilter,
  setActiveMatchesFilter,
}: UserFiltersProps) {
  const filters = [
    {
      id: "roleFilter",
      label: "סנן לפי תפקיד:",
      value: roleFilter,
      setValue: setRoleFilter,
      options: [
        ["all", "כל התפקידים"],
        ["volunteer", "מתנדב"],
        ["requester", "פונה"],
        ["admin-first", "מנהל רמה 1"],
        ["admin-second", "מנהל רמה 2"],
      ],
    },
    {
      id: "statusFilter",
      label: "סנן לפי סטטוס:",
      value: statusFilter,
      setValue: setStatusFilter,
      options: [
        ["all", "כל הסטטוסים"],
        ["פעיל", "פעיל"],
        ["ממתין לאישור", "ממתין לאישור"],
        ["נדחה", "נדחה"],
        ["לא פעיל", "לא פעיל"],
      ],
    },
    {
      id: "personalFilter",
      label: "סנן לפי אישי:",
      value: personalFilter,
      setValue: setPersonalFilter,
      options: [
        ["all", "הכל"],
        ["true", "כן"],
        ["false", "לא"],
      ],
    },
    {
      id: "activeMatchesFilter",
      label: "סנן לפי התאמות פעילות:",
      value: activeMatchesFilter,
      setValue: setActiveMatchesFilter,
      options: [
        ["all", "הכל"],
        ["hasMatches", "עם התאמות"],
        ["noMatches", "ללא התאמות"],
      ],
    },
  ] as const;

  return (
    <>
      <div className="mb-4">
        <input
          type="text"
          aria-label="חיפוש משתמש לפי שם או אימייל"
          placeholder="חיפוש משתמש לפי שם או אימייל..."
          value={search}
          onChange={(event) => setSearch(event.currentTarget.value)}
          className="border rounded px-3 py-2 w-full mb-4"
        />
      </div>
      <div className="flex flex-col sm:flex-row gap-4 mb-4">
        {filters.map((filter) => (
          <div className="flex flex-col" key={filter.id}>
            <label
              htmlFor={filter.id}
              className="text-sm font-medium text-gray-700 mb-1"
            >
              {filter.label}
            </label>
            <select
              id={filter.id}
              value={filter.value}
              onChange={(event) => filter.setValue(event.currentTarget.value)}
              className="border rounded px-3 py-2"
            >
              {filter.options.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        ))}
      </div>
    </>
  );
});

interface UserTableProps {
  users: readonly UserRowData[];
  requesterFormConfig: AdminFormConfig;
  volunteerFormConfig: AdminFormConfig;
  sortColumn: UserListState["sortColumn"];
  sortOrder: UserListState["sortOrder"];
  onSort: UserListState["handleSort"];
  page: UserListState["page"];
  pageCount: UserListState["pageCount"];
  setPage: UserListState["setPage"];
  onApprove: (id: string) => void;
  onOpenChat: (user: AdminPerson) => void;
  onDelete: (user: AdminPerson) => void;
}

const UserTable = memo(function UserTable({
  users,
  requesterFormConfig,
  volunteerFormConfig,
  sortColumn,
  sortOrder,
  onSort,
  page,
  pageCount,
  setPage,
  onApprove,
  onOpenChat,
  onDelete,
}: UserTableProps) {
  return (
    <>
      <div className="overflow-x-auto">
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="bg-orange-50">
              {USER_SORT_COLUMNS.map((column) => (
                <th
                  key={column.key}
                  aria-sort={
                    sortColumn === column.key
                      ? sortOrder === "asc"
                        ? "ascending"
                        : "descending"
                      : "none"
                  }
                  className={`border border-orange-100 p-1 sm:p-2 text-orange-800 ${column.className ?? ""}`}
                >
                  <button type="button" onClick={() => onSort(column.key)}>
                    {column.label}
                    {sortColumn === column.key &&
                      (sortOrder === "asc" ? " ▲" : " ▼")}
                  </button>
                </th>
              ))}
              <th className="w-24 border border-orange-100 p-1 sm:p-2 text-orange-800">
                מחיקה
              </th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <UserTableRow
                key={`${user.id}-${user.role}`}
                user={user}
                requesterFormConfig={requesterFormConfig}
                volunteerFormConfig={volunteerFormConfig}
                onApprove={onApprove}
                onOpenChat={onOpenChat}
                onDelete={onDelete}
              />
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex justify-between items-center mt-4">
        <Button
          onClick={() => setPage((currentPage) => Math.max(1, currentPage - 1))}
          disabled={page === 1}
          variant="outline"
        >
          הקודם
        </Button>
        <span className="text-orange-700">
          עמוד {page} מתוך {pageCount}
        </span>
        <Button
          onClick={() =>
            setPage((currentPage) => Math.min(pageCount, currentPage + 1))
          }
          disabled={page === pageCount}
          variant="outline"
        >
          הבא
        </Button>
      </div>
    </>
  );
});

interface UserTableRowProps {
  user: UserRowData;
  requesterFormConfig: AdminFormConfig;
  volunteerFormConfig: AdminFormConfig;
  onApprove: (id: string) => void;
  onOpenChat: (user: AdminPerson) => void;
  onDelete: (user: AdminPerson) => void;
}

const UserTableRow = memo(function UserTableRow({
  user,
  requesterFormConfig,
  volunteerFormConfig,
  onApprove,
  onOpenChat,
  onDelete,
}: UserTableRowProps) {
  return (
    <tr className="hover:bg-orange-50/50">
      <td className="border p-2 font-bold underline text-orange-700">
        <HoverCard
          user={user}
          adminConfig={
            user.role === "requester"
              ? requesterFormConfig
              : volunteerFormConfig
          }
        >
          {user.fullName}
        </HoverCard>
      </td>
      <td className="border border-orange-100 p-1 sm:p-2 text-orange-700 hidden md:table-cell">
        {user.email}
      </td>
      <td className="border border-orange-100 p-1 sm:p-2 text-orange-700">
        {user.role === "volunteer" && "מתנדב"}
        {user.role === "requester" && "פונה"}
      </td>
      <td className="border border-orange-100 p-1 sm:p-2 text-orange-700 w-40">
        <UserStatus user={user} onApprove={onApprove} />
      </td>
      <td className="border border-orange-100 p-1 sm:p-2 text-center hidden sm:table-cell">
        {user.personal ? "כן" : "לא"}
      </td>
      <td className="border border-orange-100 p-1 sm:p-2 text-center hidden sm:table-cell">
        <ActiveMatchCount user={user} />
      </td>
      <td className="border border-orange-100 p-1 sm:p-2 text-center">
        <AdminChatButton
          conversationId={user.conversationsWithAdminId}
          onClick={() => onOpenChat(user)}
          currentUserId="1"
          otherUserId={user.id}
          unreadCount={user.unreadMessages}
          ariaLabel={`פתח צ'אט עם ${user.fullName}`}
          isDisabled={user.approved === "declined"}
        />
      </td>
      <td className="border border-orange-100 p-1 sm:p-2 text-center">
        <button
          type="button"
          aria-label={`מחק את ${user.fullName}`}
          className="p-2 rounded-full text-red-600 hover:text-white hover:bg-red-600 focus:outline-none transition-colors duration-200 flex items-center justify-center mx-auto"
          onClick={() => onDelete(user)}
          title="מחק משתמש"
        >
          <svg
            className="h-5 w-5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
            />
          </svg>
        </button>
      </td>
    </tr>
  );
});

const UserStatus = memo(function UserStatus({
  user,
  onApprove,
}: {
  user: UserRowData;
  onApprove: (id: string) => void;
}) {
  return (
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
            type="button"
            onClick={() => onApprove(user.id)}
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
  );
});

function ActiveMatchCount({ user }: { user: UserRowData }) {
  if (user.role === "requester") {
    return user.activeMatchId ? (
      <span className="text-green-600">כן</span>
    ) : (
      <span className="text-red-600">לא</span>
    );
  }
  return user.activeMatchIds.length === 0 ? (
    <span className="text-red-600">0</span>
  ) : (
    <span className="text-green-600">{user.activeMatchIds.length}</span>
  );
}
