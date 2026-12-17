import { render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { EmergencyContacts } from "../components/EmergencyButton/EmergencyContacts";

describe("EmergencyContacts", () => {
  test("shows professional support and the active volunteer phone", () => {
    render(
      <EmergencyContacts
        activeMatch={{
          id: "match-1",
          volunteer: {
            id: "volunteer-1",
            fullName: "Avi Volunteer",
            phone: "0501234567",
          },
        }}
      />,
    );

    expect(screen.getByText('ער"ן - עזרה ראשונה נפשית')).toBeInTheDocument();
    expect(screen.getByText('סה"ר - סיוע והקשבה ברשת')).toBeInTheDocument();
    expect(screen.getByText("Avi Volunteer")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /0501234567/ })).toHaveAttribute(
      "href",
      "tel:0501234567",
    );
    expect(screen.getByRole("link", { name: "🌐 לאתר" })).toHaveAttribute(
      "href",
      "https://sahar.org.il/",
    );
  });

  test("does not show a volunteer contact without an active match", () => {
    render(<EmergencyContacts activeMatch={null} />);

    expect(screen.queryByText("המתנדב/ת שלך")).not.toBeInTheDocument();
    expect(screen.getByText("עזרה מקצועית")).toBeInTheDocument();
  });
});
