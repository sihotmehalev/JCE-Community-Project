import { act, renderHook } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { useAdminUserList } from "../hooks/useAdminUserList";
import type { AdminPerson } from "../types/admin.types";

function user(id: string, fullName: string, overrides: Partial<AdminPerson> = {}): AdminPerson {
  return {
    id,
    role: "requester",
    fullName,
    email: `${id}@example.com`,
    gender: "",
    profession: "",
    maritalStatus: "",
    personal: false,
    approved: "",
    activeMatchIds: [],
    derivedDisplayStatus: "פעיל",
    ...overrides,
  };
}

describe("useAdminUserList", () => {
  test("filters by search and active matches, and sorts names in either direction", () => {
    const users = [
      user("dana", "Dana", { activeMatchId: "match-1" }),
      user("alex", "Alex"),
      user("roni", "Roni", { role: "volunteer", activeMatchIds: ["match-2"] }),
    ];
    const { result } = renderHook(() => useAdminUserList(users, false));

    act(() => {
      result.current.handleSort("fullName");
      result.current.setActiveMatchesFilter("hasMatches");
    });
    expect(result.current.users.map(person => person.fullName)).toEqual(["Dana", "Roni"]);

    act(() => result.current.handleSort("fullName"));
    expect(result.current.users.map(person => person.fullName)).toEqual(["Roni", "Dana"]);

    act(() => result.current.setSearch("roni"));
    expect(result.current.pageUsers.map(person => person.id)).toEqual(["roni"]);
  });

  test("moves to the last available page when the user list shrinks", () => {
    const users = Array.from({ length: 11 }, (_, index) =>
      user(`user-${index}`, `User ${index}`),
    );
    const { result, rerender } = renderHook(
      ({ list }) => useAdminUserList(list, false),
      { initialProps: { list: users } },
    );

    act(() => result.current.setPage(2));
    expect(result.current.page).toBe(2);

    rerender({ list: users.slice(0, 5) });
    expect(result.current.page).toBe(1);
    expect(result.current.pageCount).toBe(1);
  });
});
