import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { SafeSpace } from "../components/EmergencyButton/SafeSpace";

test("shows the breathing exercise and supportive messages", () => {
  render(<SafeSpace />);

  expect(screen.getByText("תרגיל נשימה מרגיע")).toBeInTheDocument();
  expect(screen.getByText("אתה לא לבד")).toBeInTheDocument();
  expect(screen.getByText("זה יעבור")).toBeInTheDocument();
  expect(screen.getByText("אתה חזק יותר ממה שאתה חושב")).toBeInTheDocument();
});
