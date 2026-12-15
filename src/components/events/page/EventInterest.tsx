import { useId } from "react";

import InterestButton from "./InterestButton";
import InterestCount from "./InterestCount";
import SignInHint from "./SignInHint";

import { useAuth } from "../../../hooks/useAuth";

interface EventInterestProps {
  eventId: string;
  interestedUsers: readonly string[] | undefined;
  // Past and cancelled events only show how many people were interested.
  acceptsInterest: boolean;
}

export default function EventInterest({
  eventId,
  interestedUsers = [],
  acceptsInterest,
}: EventInterestProps) {
  const { status, user } = useAuth();
  const hintId = useId();
  const userId = user?.uid ?? null;
  const showSignInHint = acceptsInterest && !userId && status === "ready";

  return (
    <>
      <div className="p-3 flex items-center justify-between gap-4">
        {acceptsInterest && (
          <InterestButton
            eventId={eventId}
            userId={userId}
            interested={userId !== null && interestedUsers.includes(userId)}
            describedBy={showSignInHint ? hintId : undefined}
          />
        )}
        <InterestCount count={interestedUsers.length} />
      </div>
      {showSignInHint && <SignInHint id={hintId} />}
    </>
  );
}
