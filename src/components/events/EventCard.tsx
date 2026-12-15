import { memo, useId } from "react";

import EventDetails from "./EventDetails";
import EventImage from "./EventImage";
import EventStatusBadge from "./EventStatusBadge";

import { EVENT_FALLBACKS } from "../../utils/eventFormat";

import type { CommunityEvent } from "../../types/events.types";

interface EventCardProps {
  event: CommunityEvent;
  stretch?: boolean;
}

function EventCard({ event, stretch = false }: EventCardProps) {
  const titleId = useId();

  return (
    <div className={`flex justify-center w-full h-full ${stretch ? "items-stretch" : "items-center"}`}>
      <article
        aria-labelledby={titleId}
        className="w-full lg:w-[450px] rounded-xl overflow-hidden shadow-lg transform transition-transform duration-200 bg-gradient-to-br from-white to-orange-50"
      >
        <div className="relative h-36 flex items-center justify-center bg-gray-100">
          <EventImage src={event.image} />
          {event.status && <EventStatusBadge status={event.status} />}
        </div>
        <div className="p-4 space-y-2">
          <h2 id={titleId} className="text-xl font-bold text-orange-800 mb-2">
            {event.name || EVENT_FALLBACKS.name}
          </h2>
          <p className="text-base text-orange-700 mb-3 truncate">
            {event.description || EVENT_FALLBACKS.description}
          </p>
          <EventDetails event={event} />
        </div>
      </article>
    </div>
  );
}

// Slider moves only change the slide wrapper, so the card itself can skip re-rendering.
export default memo(EventCard);
