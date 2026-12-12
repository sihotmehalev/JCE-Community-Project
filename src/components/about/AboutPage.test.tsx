import { render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import AboutPage from "../../pages/AboutPage";

describe("AboutPage", () => {
  test("shows the project overview, support disclaimer and contact details without providers", () => {
    render(<AboutPage />);

    expect(
      screen.getByRole("heading", { level: 1, name: 'ברוכים הבאים לפרויקט "שיחות מהלב"!' }),
    ).toBeInTheDocument();
    expect(screen.getByText(/זה פרויקט תמיכה נפשית לא טיפולית/)).toBeInTheDocument();
    expect(screen.getByText(/לא מציעים טיפול ושירותים מקצועיים/)).toBeInTheDocument();
    expect(screen.getByText(/הפרויקט פתוח לכולם/)).toBeInTheDocument();
    expect(
      screen.getByText("כולנו יכולים להיות בשני הצדדים ובואו נהיה אחד בשביל השני ביחד!"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("כמו כן אפשר להתנדב בדרכים נוספות ומוזמנים לשמוע על אפשרויות ולהציע."),
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "ליצירת קשר:" })).toBeInTheDocument();
    expect(screen.getByText("055-9987759")).toBeInTheDocument();
    expect(screen.getByText("mehalev4u@gmail.com")).toBeInTheDocument();
    expect(
      screen.getByText("(בוואטסאפ, טלגרם וסמס, וניתן להשאיר הודעות בתא הקולי)"),
    ).toBeInTheDocument();
  });

  test("keeps both participation forms as safe external links", () => {
    render(<AboutPage />);

    expect(
      screen.getByRole("heading", { level: 2, name: "לקבלת תמיכה או פנייה עבור אדם אחר:" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 2, name: "להתנדבות במתן תמיכה:" }),
    ).toBeInTheDocument();

    for (const href of ["https://did.li/mehalev", "https://did.li/mitnadvim-mehalev"]) {
      const link = screen.getByRole("link", { name: href });
      expect(link).toHaveAttribute("href", href);
      expect(link).toHaveAttribute("target", "_blank");
      expect(link).toHaveAttribute("rel", "noopener noreferrer");
    }
  });
});
