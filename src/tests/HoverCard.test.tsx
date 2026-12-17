import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";
import  HoverCard  from "../components/ui/HoverCard";

describe("HoverCard", () => {
  test("opens on focus in a portal and formats user and custom field values", () => {
    const { container } = render(
      <HoverCard
        user={{
          role: "requester",
          fullName: "Rina Requester",
          behalfName: "Dana",
          behalfDetails: "daughter",
          email: "rina@example.com",
          chatPref: ["טלפון", "הודעות"],
          customConsent: false,
          customNotes: null,
        }}
        adminConfig={{
          customFields: [
            { name: "customConsent", label: "הסכמה" },
            { name: "customNotes", label: "הערות נוספות" },
            { name: "missingField", label: "שדה חסר" },
          ],
        }}
      >
        Rina
      </HoverCard>,
    );

    const target = container.querySelector("span.relative.inline-block");
    expect(target).not.toBeNull();
    fireEvent.focus(target!);

    expect(screen.getByText("Rina Requester (עבור: Dana, daughter)")).toBeInTheDocument();
    expect(screen.getByText("rina@example.com")).toBeInTheDocument();
    expect(screen.getByText("טלפון, הודעות")).toBeInTheDocument();
    expect(screen.getByText("לא")).toBeInTheDocument();
    expect(screen.getByText("—")).toBeInTheDocument();
    expect(screen.queryByText("שדה חסר:")).not.toBeInTheDocument();

    fireEvent.blur(target!);
    expect(screen.queryByText("מידע נוסף:")).not.toBeInTheDocument();
  });

  test("positions to the right when there is room and updates on resize", () => {
    let bounds = {
      x: 20,
      y: 30,
      width: 80,
      height: 20,
      top: 30,
      right: 100,
      bottom: 50,
      left: 20,
      toJSON: () => ({}),
    };
    const getBoundingClientRect = vi
      .spyOn(HTMLElement.prototype, "getBoundingClientRect")
      .mockImplementation(() => bounds);
    const { container } = render(
      <HoverCard user={{ fullName: "User", email: "user@example.com" }}>
        User
      </HoverCard>,
    );
    const target = container.querySelector("span.relative.inline-block");

    fireEvent.mouseEnter(target!);
    const card = document.body.lastElementChild;
    expect(card).toHaveStyle({ top: "40px", left: "110px" });

    bounds = { ...bounds, top: 50, right: 880, left: 800 };
    fireEvent.resize(window);
    expect(card).toHaveStyle({ top: "60px", left: "570px" });
    getBoundingClientRect.mockRestore();
  });
});
