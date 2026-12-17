import { describe, expect, test } from "vitest";

import { readNavigationAlert } from "../hooks/useNavigationAlert";

describe("readNavigationAlert", () => {
  test("reads the message and type passed through navigation state", () => {
    expect(readNavigationAlert({ message: "נרשמת בהצלחה!", type: "success" })).toEqual({
      message: "נרשמת בהצלחה!",
      type: "success",
    });
  });

  test("shows an unknown type as info", () => {
    expect(readNavigationAlert({ message: "שלום", type: "warning" })).toEqual({
      message: "שלום",
      type: "info",
    });
  });

  test("ignores state without both a message and a type", () => {
    expect(readNavigationAlert(null)).toBeNull();
    expect(readNavigationAlert("message")).toBeNull();
    expect(readNavigationAlert({ message: "שלום" })).toBeNull();
    expect(readNavigationAlert({ message: "", type: "success" })).toBeNull();
    expect(readNavigationAlert({ message: 42, type: "success" })).toBeNull();
  });
});
