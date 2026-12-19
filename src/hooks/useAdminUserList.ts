import { useCallback, useEffect, useMemo, useState } from "react";

import { collection, onSnapshot, query, where, type Unsubscribe } from "firebase/firestore";
import { db } from "../config/firebaseConfig";

import { usePagination } from "./usePagination";

import type { AdminPerson } from "../types/admin.types";

type UserSortColumn =
  | "fullName"
  | "email"
  | "role"
  | "approved"
  | "personal"
  | "activeMatchIds"
  | "unreadMessages";
type UserFilter = string;

interface AdminUser extends AdminPerson {
  unreadMessages: number;
}

export function useAdminUserList(users: readonly AdminPerson[], isActive: boolean) {
  const [search, setSearch] = useState("");
  const [sortColumn, setSortColumn] = useState<UserSortColumn | null>(null);
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [roleFilter, setRoleFilter] = useState<UserFilter>("all");
  const [statusFilter, setStatusFilter] = useState<UserFilter>("all");
  const [personalFilter, setPersonalFilter] = useState<UserFilter>("all");
  const [activeMatchesFilter, setActiveMatchesFilter] = useState<UserFilter>("all");
  const [unreadCounts, setUnreadCounts] = useState<Record<string, number>>({});

  useEffect(() => {
    if (!isActive) return;
    setSortColumn("unreadMessages");
    setSortOrder("desc");
  }, [isActive]);

  useEffect(() => {
    const unsubscribers: Unsubscribe[] = [];
    try {
      for (const user of users) {
        if (!user.conversationsWithAdminId) continue;
        const messages = collection(
          db,
          "conversations",
          user.conversationsWithAdminId,
          "messages",
        );
        const unreadMessages = query(
          messages,
          where("senderId", "==", user.id),
          where("seenByOther", "==", false),
        );
        unsubscribers.push(onSnapshot(
          unreadMessages,
          snapshot => setUnreadCounts(previous => ({ ...previous, [user.id]: snapshot.size })),
          error => console.error(`Error fetching unread count for user ${user.id}:`, error),
        ));
      }
    } catch (error) {
      unsubscribers.forEach(unsubscribe => unsubscribe());
      console.error("Error subscribing to admin user unread counts:", error);
    }
    return () => unsubscribers.forEach(unsubscribe => unsubscribe());
  }, [users]);

  const filteredAndSortedUsers = useMemo(() => {
    const term = search.trim().toLowerCase();
    return users
      .map<AdminUser>(user => ({ ...user, unreadMessages: unreadCounts[user.id] ?? 0 }))
      .filter(user =>
        (roleFilter === "all" || user.role === roleFilter) &&
        (statusFilter === "all" || user.derivedDisplayStatus === statusFilter) &&
        (personalFilter === "all" || String(user.personal) === personalFilter) &&
        (activeMatchesFilter === "all" ||
          (activeMatchesFilter === "hasMatches" && !!(user.activeMatchId || user.activeMatchIds.length)) ||
          (activeMatchesFilter === "noMatches" && !user.activeMatchId && !user.activeMatchIds.length))
      )
      .filter(user =>
        !term || user.fullName.toLowerCase().includes(term) || user.email.toLowerCase().includes(term),
      )
      .sort((a, b) => {
        if (!sortColumn) return 0;
        const value = (user: AdminUser): string | number | boolean => {
          switch (sortColumn) {
            case "activeMatchIds":
              return user.activeMatchIds.length;
            case "unreadMessages":
              return user.unreadMessages;
            case "fullName":
              return user.fullName;
            case "email":
              return user.email;
            case "role":
              return user.role;
            case "approved":
              return user.approved;
            case "personal":
              return user.personal;
          }
        };
        const aValue = value(a);
        const bValue = value(b);
        const comparison = typeof aValue === "string" && typeof bValue === "string"
          ? aValue.localeCompare(bValue)
          : Number(aValue) - Number(bValue);
        return sortOrder === "asc" ? comparison : -comparison;
      });
  }, [
    users,
    unreadCounts,
    search,
    roleFilter,
    statusFilter,
    personalFilter,
    activeMatchesFilter,
    sortColumn,
    sortOrder,
  ]);

  const { page, pageCount, pageItems, setPage } = usePagination(filteredAndSortedUsers, 10);
  useEffect(() => {
    setPage(1);
  }, [search, roleFilter, statusFilter, personalFilter, activeMatchesFilter, setPage]);

  const handleSort = useCallback((column: UserSortColumn) => {
    setSortOrder(previous =>
      sortColumn === column && previous === "asc" ? "desc" : "asc",
    );
    setSortColumn(column);
  }, [sortColumn]);

  return {
    search,
    setSearch,
    sortColumn,
    sortOrder,
    handleSort,
    roleFilter,
    setRoleFilter,
    statusFilter,
    setStatusFilter,
    personalFilter,
    setPersonalFilter,
    activeMatchesFilter,
    setActiveMatchesFilter,
    users: filteredAndSortedUsers,
    page,
    pageCount,
    pageUsers: pageItems,
    setPage,
  };
}
