import { useState, type SubmitEvent } from "react";
import { X } from "lucide-react";
import Button from "../ui/Button";
import { completeVolunteerSession } from "../../api/volunteerDashboardApi";
import type { VolunteerDashboardSession } from "../../types/volunteerDashboard.types";

interface VolunteerSessionCompletionModalProps {
  session: VolunteerDashboardSession;
  onClose: () => void;
  onSubmit: () => void;
}

export default function VolunteerSessionCompletionModal({
  session,
  onClose,
  onSubmit,
}: VolunteerSessionCompletionModalProps) {
  const [summary, setSummary] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      await completeVolunteerSession(session.id, summary);
      onSubmit();
    } catch (submitError) {
      console.error("Error completing session:", submitError);
      setError("אירעה שגיאה בעדכון המפגש. אנא נסה שוב.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="סיכום מפגש"
        className="w-full max-w-md rounded-lg border border-orange-200 bg-white p-6 shadow-lg"
      >
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-xl font-semibold text-orange-800">סיכום מפגש</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="סגור סיכום מפגש"
            className="text-orange-400 hover:text-orange-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 rounded-md bg-red-50 p-2 text-red-600"
          >
            {error}
          </div>
        )}

        <form
          onSubmit={(event) => void handleSubmit(event)}
          className="space-y-4"
        >
          <div>
            <label
              htmlFor="volunteer-session-summary"
              className="mb-1 block text-sm font-medium text-orange-700"
            >
              סיכום קצר של המפגש (יוצג למנהל בלבד)
            </label>
            <textarea
              id="volunteer-session-summary"
              value={summary}
              onChange={(event) => setSummary(event.target.value)}
              rows={4}
              className="w-full rounded-md border border-orange-200 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-400"
              placeholder="מה עלה במפגש? האם יש דברים שחשוב שהמנהל יידע?"
            />
          </div>

          <div className="flex gap-2 pt-2">
            <Button
              type="submit"
              disabled={isSubmitting}
              className={isSubmitting ? "cursor-not-allowed opacity-50" : ""}
            >
              {isSubmitting ? "מעדכן..." : "שמור סיכום וסמן כהושלם"}
            </Button>
            <Button type="button" variant="outline" onClick={onClose}>
              ביטול
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
