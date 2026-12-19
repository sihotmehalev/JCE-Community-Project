import { useCallback, useEffect, useRef, useState } from "react";
import { getAILifeAdvice } from "../utils/aiService";
import { getQuestionById } from "../utils/LifeAdviceTopics";
import {
  createTailoredPrompt,
  getLifeAdviceErrorMessage,
} from "../utils/lifeAdviceUtils";

import type { AdminFormConfig } from "../types/admin.types";
import type { LifeAdviceMessage } from "../types/lifeAdviceMessage.types";

interface LifeAdviceAlert {
  message: string;
  type: "error";
}

interface UseLifeAdviceOptions {
  userData: Record<string, unknown> | null | undefined;
  requesterFormConfig: Pick<AdminFormConfig, "customFields">;
}

export function useLifeAdvice({
  userData,
  requesterFormConfig,
}: UseLifeAdviceOptions) {
  const [selectedQuestionId, setSelectedQuestionId] = useState("");
  const [currentInput, setCurrentInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [alertMessage, setAlertMessage] = useState<LifeAdviceAlert | null>(
    null,
  );
  const [conversationHistory, setConversationHistory] = useState<
    LifeAdviceMessage[]
  >([]);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  const sendQuestionToAI = useCallback(
    async (questionText: string) => {
      if (!userData) return;

      setLoading(true);
      setAlertMessage(null);

      const userMessage: LifeAdviceMessage = {
        role: "user",
        content: questionText,
      };
      const prompt =
        conversationHistory.length === 0
          ? createTailoredPrompt(questionText, userData, requesterFormConfig)
          : questionText;
      const historyForAI: LifeAdviceMessage[] = [
        ...conversationHistory,
        { role: "user", content: prompt },
      ];

      try {
        const response = await getAILifeAdvice(historyForAI);
        setConversationHistory((previous) => [
          ...previous,
          userMessage,
          { role: "assistant", content: response },
        ]);
        setCurrentInput("");
      } catch (error) {
        console.error("Error getting AI advice:", error);
        setAlertMessage({
          message: `שגיאה בקבלת עצה מה-AI: ${getLifeAdviceErrorMessage(error)}`,
          type: "error",
        });
      } finally {
        setLoading(false);
      }
    },
    [conversationHistory, requesterFormConfig, userData],
  );

  const handleGetAdviceFromTemplate = useCallback(async () => {
    if (!selectedQuestionId) {
      setAlertMessage({ message: "אנא בחר/י שאלה לקבלת עצה.", type: "error" });
      return;
    }

    const question = getQuestionById(selectedQuestionId);
    if (!question?.text) {
      setAlertMessage({
        message: "שגיאה: השאלה שנבחרה אינה חוקית.",
        type: "error",
      });
      return;
    }

    await sendQuestionToAI(question.text);
    setSelectedQuestionId("");
  }, [selectedQuestionId, sendQuestionToAI]);

  const handleSendCustomQuestion = useCallback(async () => {
    const question = currentInput.trim();
    if (!question) {
      setAlertMessage({ message: "אנא הקלד/י שאלה לשליחה.", type: "error" });
      return;
    }
    await sendQuestionToAI(question);
  }, [currentInput, sendQuestionToAI]);

  useEffect(() => {
    chatContainerRef.current?.scrollTo({
      top: chatContainerRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [conversationHistory]);

  return {
    selectedQuestionId,
    setSelectedQuestionId,
    currentInput,
    setCurrentInput,
    loading,
    alertMessage,
    setAlertMessage,
    conversationHistory,
    chatContainerRef,
    handleGetAdviceFromTemplate,
    handleSendCustomQuestion,
  };
}
