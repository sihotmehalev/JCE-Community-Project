import { Modal } from "./Modal";
import { Button } from "../ui/Button";
import { formatAdminValue } from "../admin/dashboard/matchingFormat";
import type { AdminPerson, AdminRecord } from "../admin/dashboard/types";
import { useAISuggestions } from "./useAISuggestions";

interface AISuggestionModalProps {
  isOpen: boolean;
  onClose: () => void;
  request: (AdminRecord & { messageRequest?: unknown }) | null;
  volunteers: readonly AdminPerson[];
  onSelectVolunteer: (id: string) => void;
}

export default function AISuggestionModal({
  isOpen,
  onClose,
  request,
  volunteers,
  onSelectVolunteer,
}: AISuggestionModalProps) {
  const {
    loading,
    suggestions,
    error,
    parsedSuggestions,
    retryFetch,
  } = useAISuggestions({ isOpen, request, volunteers });
  const requester = request?.requesterInfo;

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      {!request || !requester ? (
        <div className="mx-auto max-w-3xl rounded-lg bg-white p-6">
          <p className="text-center text-gray-600">ממתין לפרטי בקשה...</p>
          <div className="mt-4 flex justify-end">
            <Button type="button" variant="outline" onClick={onClose}>סגור</Button>
          </div>
        </div>
      ) : (
        <div className="mx-auto max-w-3xl rounded-lg bg-white p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-bold text-orange-800">
              הצעות התאמה חכמות - Groq AI
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="סגור חלון הצעות AI"
              className="text-gray-500 hover:text-gray-700"
            >
              ✕
            </button>
          </div>

          {loading && (
            <div role="status" className="py-8 text-center">
              <div className="mx-auto h-12 w-12 animate-spin rounded-full border-b-2 border-orange-600" />
              <p className="mt-4 text-orange-600">מנתח נתונים ומחפש התאמות אופטימליות...</p>
              <p className="mt-2 text-sm text-gray-500">משתמש ב-Groq Mixtral AI</p>
            </div>
          )}

          {error && (
            <div role="alert" className="mb-4 rounded border border-red-200 bg-red-50 p-4">
              <p className="font-semibold text-red-800">שגיאה</p>
              <p className="text-red-700">{error}</p>
              <Button
                type="button"
                variant="outline"
                onClick={retryFetch}
                className="mt-3 border-red-300 text-red-700 hover:bg-red-100"
              >
                נסה שוב
              </Button>
            </div>
          )}

          {!loading && !error && parsedSuggestions.length > 0 && (
            <div className="space-y-4">
              <div className="rounded border border-orange-200 bg-orange-50 p-4">
                <h3 className="mb-2 font-semibold text-orange-800">סיכום הבקשה:</h3>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <p><strong>גיל הפונה:</strong> {formatAdminValue(requester.age)}</p>
                  <p><strong>מגדר:</strong> {formatAdminValue(requester.gender)}</p>
                  <p className="col-span-2">
                    <strong>סיבת פנייה:</strong> {formatAdminValue(requester.reason)}
                  </p>
                  <p className="col-span-2">
                    <strong>תיאור:</strong> {formatAdminValue(request.messageRequest)}
                  </p>
                </div>
              </div>
              <h3 className="font-semibold text-orange-700">המלצות AI:</h3>

              {parsedSuggestions.map((suggestion, index) => (
                <div
                  key={suggestion.volunteer.id}
                  data-testid="ai-suggestion"
                  className={`rounded-lg border p-4 ${
                    index === 0 ? "border-green-300 bg-green-50" : "bg-gray-50"
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="mb-2 flex items-center gap-2">
                        <span className={`font-semibold ${
                          index === 0 ? "text-green-700" : "text-orange-800"
                        }`}>
                          {index === 0 ? "🏆 המלצה מובילה" : `המלצה #${index + 1}`}
                        </span>
                      </div>

                      <div className="mb-3 grid grid-cols-2 gap-2 text-sm">
                        <p>
                          <strong>שם:</strong>{" "}
                          <span data-testid="ai-suggestion-name">
                            {suggestion.volunteer.fullName || "מתנדב לא ידוע"}
                          </span>
                        </p>
                        <p><strong>גיל:</strong> {formatAdminValue(suggestion.volunteer.age)}</p>
                        <p><strong>מקצוע:</strong> {formatAdminValue(suggestion.volunteer.profession)}</p>
                        <p><strong>ניסיון:</strong> {formatAdminValue(suggestion.volunteer.experience)}</p>
                        <p className="col-span-2">
                          <strong>התאמות פעילות:</strong>{" "}
                          {Array.isArray(suggestion.volunteer.activeMatchIds)
                            ? suggestion.volunteer.activeMatchIds.length
                            : 0}
                        </p>
                      </div>

                      {suggestion.reasoning && (
                        <div className="mt-2 rounded border border-gray-200 bg-white p-3">
                          <p className="mb-1 text-sm font-semibold text-gray-700">נימוק AI:</p>
                          <p className="text-sm text-gray-600">{suggestion.reasoning}</p>
                        </div>
                      )}
                    </div>

                    <Button
                      type="button"
                      onClick={() => {
                        onSelectVolunteer(suggestion.volunteer.id);
                        onClose();
                      }}
                      className={`ml-4 text-white ${
                        index === 0
                          ? "bg-green-600 hover:bg-green-700"
                          : "bg-orange-600 hover:bg-orange-700"
                      }`}
                    >
                      בחר
                    </Button>
                  </div>
                </div>
              ))}

              <details className="mt-6 text-sm text-gray-600">
                <summary className="cursor-pointer font-semibold hover:text-gray-800">
                  הצג תשובה גולמית מ-AI
                </summary>
                <pre className="mt-2 whitespace-pre-wrap rounded bg-gray-100 p-3 text-xs">
                  {suggestions}
                </pre>
              </details>
            </div>
          )}

          {!loading && !error && parsedSuggestions.length === 0 && suggestions && (
            <div className="py-8 text-center">
              <p className="text-orange-600">לא הצלחנו לזהות המלצות ברורות.</p>
              <Button type="button" onClick={retryFetch} className="mt-4">
                נסה שוב
              </Button>
            </div>
          )}

          <div className="mt-6 flex items-center justify-between border-t pt-4">
            <div className="text-xs text-gray-500">Powered by Groq AI (Mixtral 8x7B)</div>
            <Button type="button" variant="outline" onClick={onClose}>סגור</Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
