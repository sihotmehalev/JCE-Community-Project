import { Heart } from "lucide-react";

import PortalAlert from "../../ui/PortalAlert";

import { useInterestToggle } from "../../../hooks/useInterestToggle";

import { INTEREST_TEXT } from "../../../consts/eventsPageContent";

interface InterestButtonProps {
  eventId: string;
  userId: string | null;
  interested: boolean;
  describedBy?: string;
}

function getLabel(pending: boolean, interested: boolean): string {
  if (pending) return INTEREST_TEXT.pending;
  return interested ? INTEREST_TEXT.unmark : INTEREST_TEXT.mark;
}

export default function InterestButton({
  eventId,
  userId,
  interested,
  describedBy,
}: InterestButtonProps) {
  const { pending, failed, toggle, dismissError } = useInterestToggle(
    eventId,
    userId,
    interested,
  );

  return (
    <>
      <button
        type="button"
        onClick={toggle}
        disabled={!userId || pending}
        aria-describedby={describedBy}
        className={`flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-200 w-full
          ${
            interested
              ? "bg-red-100 text-red-700 border border-red-200 hover:bg-red-200"
              : "bg-orange-100 text-orange-800 border border-orange-200 hover:bg-orange-200"
          }
          ${!userId ? "opacity-50 cursor-not-allowed" : ""}
          ${pending ? "animate-pulse" : ""}
        `}
      >
        <Heart
          aria-hidden="true"
          className={`w-4 h-4 ${interested ? "fill-current" : ""}`}
        />
        {getLabel(pending, interested)}
      </button>
      {failed && (
        <PortalAlert
          message={INTEREST_TEXT.saveError}
          type="error"
          onClose={dismissError}
        />
      )}
    </>
  );
}
