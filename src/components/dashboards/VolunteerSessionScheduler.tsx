import { useState, type SubmitEvent } from "react";
import { Calendar, Clock, MessageCircle, X } from "lucide-react";
import  Button  from "../ui/Button";
import type {
  ScheduleVolunteerSession,
  VolunteerDashboardMatch,
  VolunteerSessionLocation,
} from "../../types/volunteerDashboard.types";

interface VolunteerSessionSchedulerProps {
  match: VolunteerDashboardMatch;
  onClose: () => void;
  handleScheduleSession: ScheduleVolunteerSession;
}

const DURATION_OPTIONS = [
  { value: 30, label: "30 דקות" },
  { value: 45, label: "45 דקות" },
  { value: 60, label: "שעה" },
  { value: 90, label: "שעה וחצי" },
];

const LOCATION_OPTIONS: Array<{
  value: VolunteerSessionLocation;
  label: string;
}> = [
  { value: "video", label: "שיחת וידאו" },
  { value: "phone", label: "שיחת טלפון" },
  { value: "in_person", label: "פגישה פיזית" },
];

export default function VolunteerSessionScheduler({
  match,
  onClose,
  handleScheduleSession,
}: VolunteerSessionSchedulerProps) {
  const [scheduledTime, setScheduledTime] = useState("");
  const [duration, setDuration] = useState(60);
  const [location, setLocation] = useState<VolunteerSessionLocation>("video");
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!scheduledTime) {
      setError("נא לבחור זמן למפגש");
      return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      const succeeded = await handleScheduleSession({
        match,
        scheduledTime,
        duration,
        location,
        notes,
        onSuccess: onClose,
        onError: (submitError) => {
          setError("אירעה שגיאה בקביעת המפגש. נא לנסות שוב.");
          console.error(submitError);
        },
      });
      if (!succeeded) {
        setError("אירעה שגיאה בקביעת המפגש. נא לנסות שוב.");
      }
    } catch (submitError) {
      console.error("Error scheduling session:", submitError);
      setError("אירעה שגיאה בקביעת המפגש. נא לנסות שוב.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-md rounded-lg border border-orange-200 bg-white p-6 shadow-lg">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-xl font-semibold text-orange-800">קביעת מפגש חדש</h3>
        <button
          type="button"
          onClick={onClose}
          aria-label="סגור קביעת מפגש"
          className="text-orange-400 hover:text-orange-600"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {error && (
        <div role="alert" className="mb-4 rounded-md bg-red-50 p-2 text-red-600">
          {error}
        </div>
      )}
      <form onSubmit={(event) => void handleSubmit(event)} className="space-y-4">
        <div>
          <label
            htmlFor="volunteer-session-time"
            className="mb-1 block text-sm font-medium text-orange-700"
          >
            <Calendar className="ml-1 inline-block h-4 w-4" />
            תאריך ושעה
          </label>
          <input
            id="volunteer-session-time"
            type="datetime-local"
            value={scheduledTime}
            onChange={(event) => setScheduledTime(event.target.value)}
            className="w-full rounded-md border border-orange-200 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-400"
            required
          />
        </div>
        <div>
          <label
            htmlFor="volunteer-session-duration"
            className="mb-1 block text-sm font-medium text-orange-700"
          >
            <Clock className="ml-1 inline-block h-4 w-4" />
            משך המפגש
          </label>
          <select
            id="volunteer-session-duration"
            value={duration}
            onChange={(event) => setDuration(Number(event.target.value))}
            className="w-full rounded-md border border-orange-200 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-400"
          >
            {DURATION_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label
            htmlFor="volunteer-session-location"
            className="mb-1 block text-sm font-medium text-orange-700"
          >
            <MessageCircle className="ml-1 inline-block h-4 w-4" />
            אופן המפגש
          </label>
          <select
            id="volunteer-session-location"
            value={location}
            onChange={(event) => {
              const selectedLocation = LOCATION_OPTIONS.find(
                (option) => option.value === event.target.value,
              );
              if (selectedLocation) setLocation(selectedLocation.value);
            }}
            className="w-full rounded-md border border-orange-200 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-400"
          >
            {LOCATION_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label
            htmlFor="volunteer-session-notes"
            className="mb-1 block text-sm font-medium text-orange-700"
          >
            <MessageCircle className="ml-1 inline-block h-4 w-4" />
            הערות למפגש
          </label>
          <textarea
            id="volunteer-session-notes"
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            rows={3}
            className="w-full rounded-md border border-orange-200 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-400"
            placeholder="הערות או נושאים לדיון..."
          />
        </div>
        <div className="flex gap-2 pt-2">
          <Button
            type="submit"
            disabled={isSubmitting}
            className={isSubmitting ? "cursor-not-allowed opacity-50" : ""}
          >
            {isSubmitting ? "מעדכן..." : "קבע מפגש"}
          </Button>
          <Button type="button" variant="outline" onClick={onClose}>
            ביטול
          </Button>
        </div>
      </form>
    </div>
  );
}
