import Button from "../ui/Button";
import { lifeAdviceTopics } from "../../utils/LifeAdviceTopics";
import type { AdminFormConfig } from "../../types/admin.types";
import CustomAlert from "../ui/CustomAlert";
import LoadingSpinner from "../ui/LoadingSpinner";
import { useLifeAdvice } from "../../hooks/useLifeAdvice";

interface LifeAdviceProps {
  userData: Record<string, unknown> | null | undefined;
  requesterFormConfig: Pick<AdminFormConfig, "customFields">;
}

export default function LifeAdvice({
  userData,
  requesterFormConfig,
}: LifeAdviceProps) {
  const advice = useLifeAdvice({ userData, requesterFormConfig });

  if (!userData) {
    return <LoadingSpinner />;
  }

  return (
    <div className="rounded-xl border border-orange-200 bg-gradient-to-br from-orange-50 via-rose-50 to-amber-50 p-4 shadow-xl sm:p-6 md:p-8">
      <h2 className="mb-4 text-center text-3xl font-bold text-orange-800">
        <span role="img" aria-label="heart sparkle" className="mr-2">
          💖
        </span>
        ייעוץ מהלב AI
      </h2>
      <p className="mx-auto mb-8 max-w-2xl text-center text-md leading-relaxed text-orange-700">
        כאן תוכלו לקבל ייעוץ אישי המותאם לכם ממודל בינה מלאכותית מתקדם. בחרו
        נושא מהרשימה או שאלו שאלה משלכם, וה-AI יספק לכם תובנות והכוונה. זכרו,
        זהו כלי תומך ואינו מחליף ייעוץ מקצועי.
      </p>

      <section className="mb-8 rounded-lg border border-orange-100 bg-white/70 p-6 shadow-md backdrop-blur-sm">
        <h3 className="mb-4 text-center text-xl font-semibold text-orange-700">
          התחילו עם שאלה מוכנה:
        </h3>
        <div className="mb-4">
          <label
            htmlFor="adviceTopic"
            className="mb-1 block text-sm font-medium text-orange-700"
          >
            בחר/י נושא לייעוץ מהרשימה:
          </label>
          <select
            id="adviceTopic"
            value={advice.selectedQuestionId}
            onChange={(event) =>
              advice.setSelectedQuestionId(event.currentTarget.value)
            }
            className="w-full rounded-lg border-2 border-orange-200 bg-white p-3 text-sm outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-400/20"
          >
            <option value="" disabled>
              -- בחר שאלה --
            </option>
            {lifeAdviceTopics.map((category) => (
              <optgroup label={category.category} key={category.category}>
                {category.questions.map((question) => (
                  <option key={question.id} value={question.id}>
                    {question.text}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>
        <div className="mt-4 flex justify-center">
          {!advice.loading ? (
            <Button
              type="button"
              onClick={advice.handleGetAdviceFromTemplate}
              disabled={!advice.selectedQuestionId}
              className="px-8 py-3 text-lg bg-orange-500 text-white shadow-md transition-all duration-300 ease-in-out hover:-translate-y-0.5 hover:bg-orange-600 hover:shadow-lg"
            >
              קבל/י עצה מהרשימה
            </Button>
          ) : (
            <LoadingSpinner />
          )}
        </div>
      </section>

      {advice.conversationHistory.length > 0 && (
        <div
          ref={advice.chatContainerRef}
          aria-live="polite"
          className="custom-scrollbar mb-6 mt-6 max-h-[32rem] space-y-4 overflow-y-auto rounded-xl border border-orange-100 bg-white/80 p-4 shadow-lg backdrop-blur-sm"
        >
          {advice.conversationHistory.map((message, index) => (
            <div
              key={`${message.role}-${index}`}
              className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 shadow-md md:max-w-[75%] ${
                  message.role === "user"
                    ? "rounded-br-none bg-gradient-to-br from-orange-500 to-red-500 text-white"
                    : "rounded-bl-none border border-gray-200 bg-gray-100 text-gray-800"
                }`}
              >
                <p className="whitespace-pre-wrap leading-relaxed">
                  {message.content}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      <section className="mt-4 flex flex-col gap-3 rounded-lg border border-orange-100 bg-white/70 p-4 shadow-md backdrop-blur-sm sm:p-6">
        <label
          htmlFor="customQuestion"
          className="block text-center text-lg font-semibold text-orange-700"
        >
          {advice.conversationHistory.length > 0
            ? "יש לך שאלה נוספת או שאלת המשך?"
            : "או, שאל/י שאלה משלך:"}
        </label>
        <textarea
          id="customQuestion"
          value={advice.currentInput}
          onChange={(event) =>
            advice.setCurrentInput(event.currentTarget.value)
          }
          placeholder="הקלד/י את שאלתך כאן... נסו להיות מפורטים ככל האפשר."
          rows={3}
          className="w-full rounded-lg border-2 border-orange-200 bg-white p-3 text-md shadow-inner outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-400/20"
        />
        {!advice.loading ? (
          <Button
            type="button"
            onClick={advice.handleSendCustomQuestion}
            disabled={!advice.currentInput.trim()}
            className="transform self-center px-8 py-3 text-lg bg-green-500 text-white shadow-md transition-all duration-300 ease-in-out hover:-translate-y-0.5 hover:bg-green-600 hover:shadow-lg"
          >
            שלח שאלה
          </Button>
        ) : (
          <LoadingSpinner />
        )}
      </section>

      <CustomAlert
        message={advice.alertMessage?.message}
        type={advice.alertMessage?.type}
        onClose={() => advice.setAlertMessage(null)}
      />
    </div>
  );
}
