import axios from "axios";
import { expect, test, vi } from "vitest";
import {
  getAILifeAdvice,
  getAIMatchingSuggestions,
  getAIMatchingSuggestionsWithRetry,
  testGroqConnection,
} from "../utils/aiService";

vi.mock("axios");

test("disabled AI rejects advice, matching and connection checks without contacting Groq", async () => {
  for (const request of [
    () => getAILifeAdvice([{ role: "user", content: "test" }]),
    () => getAIMatchingSuggestions("test"),
    () => getAIMatchingSuggestionsWithRetry("test"),
    testGroqConnection,
  ]) {
    await expect(request()).rejects.toThrow("AI is disabled.");
  }
  expect(axios.post).not.toHaveBeenCalled();
});
