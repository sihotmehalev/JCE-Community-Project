import { memo, useEffect, useRef } from "react";

import EventCard from "../EventCard";
import EventInterest from "./EventInterest";

import type { CommunityEvent } from "../../../types/events.types";

interface EventListItemProps {
  event: CommunityEvent;
  highlighted: boolean;
  acceptsInterest: boolean;
}

const HIGHLIGHT_CLASSES =
  "ring-4 ring-orange-500 shadow-2xl scale-[1.02] bg-orange-50/20";

function scrollBehavior(): ScrollBehavior {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ? "auto"
    : "smooth";
}

function EventListItem({
  event,
  highlighted,
  acceptsInterest,
}: EventListItemProps) {
  const itemRef = useRef<HTMLLIElement>(null);

  useEffect(() => {
    if (highlighted) {
      itemRef.current?.scrollIntoView({
        behavior: scrollBehavior(),
        block: "center",
      });
    }
  }, [highlighted]);

  return (
    <li
      ref={itemRef}
      aria-current={highlighted || undefined}
      className={`row-span-2 grid grid-cols-1 grid-rows-subgrid gap-y-0 transition-all duration-500 ease-in-out transform
                  ${highlighted ? HIGHLIGHT_CLASSES : ""}`}
    >
      {/* Share separate card and interest rows, so absent controls do not change card height. */}
      <div>
        <EventCard event={event} stretch />
      </div>
      <div>
        <EventInterest
          eventId={event.id}
          interestedUsers={event.interestedUsers}
          acceptsInterest={acceptsInterest}
        />
      </div>
    </li>
  );
}

// The live feed keeps unchanged events as the same objects, so only changed cards re-render.
export default memo(EventListItem);
