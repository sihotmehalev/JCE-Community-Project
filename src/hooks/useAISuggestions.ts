import { useCallback, useEffect, useState } from "react";

import {
  generateAIPrompt,
  type AIMatchingRequest,
  type AvailableVolunteer,
} from "../utils/firebaseHelpers";
import {
  getAIMatchingSuggestionsWithRetry,
  testGroqConnection,
} from "../utils/aiService";

import type { AdminPerson, AdminRecord } from "../types/admin.types";
import {
  getAISuggestionErrorMessage,
  parseAIResponse,
  type ParsedAISuggestion,
} from "../utils/aiSuggestionUtils";

interface AISuggestionsRequest extends AdminRecord {
  requesterInfo?: AdminPerson;
  messageRequest?: unknown;
}

interface AISuggestionsState {
  loading: boolean;
  suggestions: string | null;
  error: string | null;
  parsedSuggestions: ParsedAISuggestion[];
}

interface UseAISuggestionsOptions {
  isOpen: boolean;
  request: AISuggestionsRequest | null;
  volunteers: readonly AdminPerson[];
}

const INITIAL_STATE: AISuggestionsState = {
  loading: false,
  suggestions: null,
  error: null,
  parsedSuggestions: [],
};

const promptValue = (
  value: unknown,
): string | number | boolean | null | undefined => {
  if (
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean" ||
    value === null
  ) {
    return value;
  }
  return undefined;
};

const toPromptRequest = (request: AISuggestionsRequest): AIMatchingRequest => {
  return {
    requesterInfo: {
      age: promptValue(request.requesterInfo?.age),
      gender: promptValue(request.requesterInfo?.gender),
      reason: promptValue(request.requesterInfo?.reason),
    },
    messageRequest:
      typeof request.messageRequest === "string" ||
      request.messageRequest === null
        ? request.messageRequest
        : undefined,
  };
};

const toPromptVolunteer = (volunteer: AdminPerson): AvailableVolunteer => {
  const specializations = volunteer.specializations;
  return {
    age: promptValue(volunteer.age),
    gender: promptValue(volunteer.gender),
    profession: promptValue(volunteer.profession),
    experience: promptValue(volunteer.experience),
    specializations:
      typeof specializations === "string"
        ? specializations
        : Array.isArray(specializations)
          ? specializations.filter(
              (value): value is string => typeof value === "string",
            )
          : undefined,
    activeMatchIds: Array.isArray(volunteer.activeMatchIds)
      ? volunteer.activeMatchIds
      : [],
    isAvailable:
      volunteer.isAvailable === true || volunteer.isAvaliable === true,
  };
};

export function useAISuggestions({
  isOpen,
  request,
  volunteers,
}: UseAISuggestionsOptions) {
  const [state, setState] = useState<AISuggestionsState>(INITIAL_STATE);
  const [connectionTested, setConnectionTested] = useState(false);

  const fetchSuggestions = useCallback(async () => {
    if (!request?.requesterInfo) return;
    setState((previous) => ({ ...previous, loading: true, error: null }));

    try {
      const availableVolunteers = volunteers.filter(
        (volunteer) =>
          Boolean(volunteer.approved) &&
          (volunteer.isAvailable === true || volunteer.isAvaliable === true) &&
          !volunteer.personal,
      );
      if (availableVolunteers.length === 0) {
        setState((previous) => ({
          ...previous,
          loading: false,
          error: "אין מתנדבים זמינים להתאמה.",
        }));
        return;
      }

      const prompt = generateAIPrompt(
        toPromptRequest(request),
        availableVolunteers.map(toPromptVolunteer),
      );
      const response = await getAIMatchingSuggestionsWithRetry(prompt);
      setState({
        loading: false,
        suggestions: response,
        parsedSuggestions: parseAIResponse(response, availableVolunteers),
        error: null,
      });
    } catch (error) {
      setState((previous) => ({
        ...previous,
        loading: false,
        error: getAISuggestionErrorMessage(error),
      }));
      console.error("AI Suggestions Error:", error);
    }
  }, [request, volunteers]);

  const testConnection = useCallback(async () => {
    try {
      await testGroqConnection();
      setConnectionTested(true);
    } catch (error) {
      setState((previous) => ({
        ...previous,
        loading: false,
        error:
          "Unable to connect to AI service. Please check your configuration.",
      }));
      console.error("Connection test failed:", error);
    }
  }, []);

  useEffect(() => {
    if (!isOpen) {
      setState(INITIAL_STATE);
      return;
    }
    if (!request?.requesterInfo) return;
    if (connectionTested) {
      void fetchSuggestions();
    } else {
      void testConnection();
    }
  }, [connectionTested, fetchSuggestions, isOpen, request, testConnection]);

  const retryFetch = useCallback(() => {
    setState((previous) => ({ ...previous, error: null }));
    void fetchSuggestions();
  }, [fetchSuggestions]);

  return { ...state, retryFetch };
}
