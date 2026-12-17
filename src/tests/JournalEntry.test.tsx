import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vitest";
import { JournalEntry } from "../components/EmergencyButton/JournalEntry";

test("keeps journal text in the local entry field", async () => {
  const user = userEvent.setup();
  render(<JournalEntry />);

  const entry = screen.getByPlaceholderText("כתוב כאן...");
  await user.type(entry, "מה שעובר עליי עכשיו");

  expect(entry).toHaveValue("מה שעובר עליי עכשיו");
});
