import { getEventDetails } from "../../utils/eventFormat";

import type { CommunityEvent } from "../../types/events.types";

interface EventDetailsProps {
  event: CommunityEvent;
}

export default function EventDetails({ event }: EventDetailsProps) {
  return (
    <div className="space-y-2 text-orange-700 text-base">
      {getEventDetails(event).map(({ icon, text }) => (
        <p key={icon} className="flex items-center">
          <span className="mr-2" aria-hidden="true">
            {icon}
          </span>
          {text}
        </p>
      ))}
    </div>
  );
}
