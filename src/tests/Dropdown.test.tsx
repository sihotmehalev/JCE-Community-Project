import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi } from "vitest";
import  Dropdown  from "../components/ui/Dropdown";

describe("Dropdown", () => {
  test("opens the menu, selects an item, and closes it", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(
      <Dropdown
        title="ניהול משתמשים"
        activeTab="users"
        tabsInDropdown={["users", "volunteers"]}
      >
        <button className="item-class" onClick={onSelect}>
          כל המשתמשים
        </button>
      </Dropdown>,
    );

    const trigger = screen.getByRole("button", { name: "ניהול משתמשים" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).toHaveClass("bg-orange-600");

    await user.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");

    const menuItem = screen.getByRole("button", { name: "כל המשתמשים" });
    expect(menuItem).toHaveClass("w-full", "text-right", "item-class");
    await user.click(menuItem);

    expect(onSelect).toHaveBeenCalledOnce();
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  test("closes when clicking outside", async () => {
    const user = userEvent.setup();
    render(
      <>
        <Dropdown title="אפשרויות">
          <button>פריט</button>
        </Dropdown>
        <button>מחוץ לתפריט</button>
      </>,
    );

    await user.click(screen.getByRole("button", { name: "אפשרויות" }));
    expect(screen.getByRole("menu")).toBeInTheDocument();

    fireEvent.mouseDown(screen.getByRole("button", { name: "מחוץ לתפריט" }));
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });
});
