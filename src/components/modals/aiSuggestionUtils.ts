import type { AdminPerson } from "../admin/dashboard/types";

export interface ParsedAISuggestion {
  volunteer: AdminPerson;
  reasoning: string;
  aiVolunteerNumber: number;
}

interface RawSuggestion {
  rankText: string;
  volunteerNumber: number;
  reasoning: string;
}

interface RankedSuggestion extends ParsedAISuggestion {
  rank: number;
}

const SUGGESTION_START =
  /(ההתאמה הטובה ביותר|בחירה שנייה|בחירה שלישית):?\s*מתנדב #(\d+)/i;
const REASONING_START = /נימוק:(.*)/i;
const IGNORED_LINES = /^(לאחר בדיקת הפרופילים|כל ההתאמות שלי|המלצות AI:|סיכום:)/i;

function getRank(rankText: string): number {
  if (rankText.includes("ההתאמה הטובה ביותר")) return 1;
  if (rankText.includes("בחירה שנייה")) return 2;
  if (rankText.includes("בחירה שלישית")) return 3;
  return 99;
}

export function parseAIResponse(
  response: string,
  volunteers: readonly AdminPerson[],
): ParsedAISuggestion[] {
  const rawSuggestions: RawSuggestion[] = [];
  let currentSuggestion: Omit<RawSuggestion, "reasoning"> | null = null;
  let reasoningLines: string[] = [];

  const saveCurrentSuggestion = () => {
    if (!currentSuggestion) return;
    rawSuggestions.push({
      ...currentSuggestion,
      reasoning: reasoningLines.join(" ").trim(),
    });
  };

  for (const line of response.split("\n")) {
    const headerMatch = line.match(SUGGESTION_START);
    if (headerMatch) {
      saveCurrentSuggestion();
      currentSuggestion = {
        rankText: headerMatch[1],
        volunteerNumber: Number.parseInt(headerMatch[2], 10),
      };
      reasoningLines = [];
      continue;
    }

    if (!currentSuggestion) continue;

    const reasoningMatch = line.match(REASONING_START);
    if (reasoningMatch) {
      reasoningLines.push(reasoningMatch[1].trim());
    } else if (line.trim() && !IGNORED_LINES.test(line.trim())) {
      reasoningLines.push(line.trim());
    }
  }
  saveCurrentSuggestion();

  const rankedByVolunteer = new Map<string, RankedSuggestion>();
  for (const raw of rawSuggestions) {
    const volunteer = volunteers[raw.volunteerNumber - 1];
    if (!volunteer) continue;

    const name = volunteer.fullName || `מתנדב #${raw.volunteerNumber} (ללא שם)`;
    const reasoning = raw.reasoning.replace(
      new RegExp(`מתנדב #${raw.volunteerNumber}`, "g"),
      name,
    );
    const rank = getRank(raw.rankText);
    const current = rankedByVolunteer.get(volunteer.id);
    if (!current || rank < current.rank) {
      rankedByVolunteer.set(volunteer.id, {
        volunteer,
        reasoning,
        rank,
        aiVolunteerNumber: raw.volunteerNumber,
      });
    }
  }

  return Array.from(rankedByVolunteer.values())
    .sort((left, right) => left.rank - right.rank)
    .slice(0, 3)
    .map(suggestion => {
      let reasoning = suggestion.reasoning;
      volunteers.forEach((volunteer, index) => {
        reasoning = reasoning.replace(
          new RegExp(`מתנדב #${index + 1}`, "g"),
          volunteer.fullName || "",
        );
      });
      return {
        volunteer: suggestion.volunteer,
        reasoning,
        aiVolunteerNumber: suggestion.aiVolunteerNumber,
      };
    });
}

export function getAISuggestionErrorMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : "";
  if (message.includes("API key")) {
    return "API key error. Please check your Groq configuration.";
  }
  if (message.includes("Rate limit")) {
    return "Too many requests. Please wait a moment and try again.";
  }
  return "Failed to get AI suggestions.";
}
