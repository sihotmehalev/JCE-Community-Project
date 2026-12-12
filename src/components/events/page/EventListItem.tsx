import { memo, useEffect, useRef } from "react";
import EventCard from "../EventCard";
import type { CommunityEvent } from "../types";
import EventInterest from "./EventInterest";

interface EventListItemProps {
  event: CommunityEvent;
  highlighted: boolean;
  acceptsInterest: boolean;
}

const HIGHLIGHT_CLASSES = "ring-4 ring-orange-500 shadow-2xl scale-[1.02] bg-orange-50/20";

function scrollBehavior(): ScrollBehavior {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
}

function EventListItem({ event, highlighted, acceptsInterest }: EventListItemProps) {
  const itemRef = useRef<HTMLLIElement>(null);

  useEffect(() => {
    if (highlighted) {
      itemRef.current?.scrollIntoView({ behavior: scrollBehavior(), block: "center" });
    }
  }, [highlighted]);

  return (
    <li
      ref={itemRef}
      aria-current={highlighted || undefined}
      className={`flex flex-col h-full transition-all duration-500 ease-in-out transform
                  ${highlighted ? HIGHLIGHT_CLASSES : ""}`}
    >
      {/* EventCard fills and centres itself in its parent; an auto-height wrapper keeps the
          cards top-aligned while mt-auto lines the interest rows up at the bottom. */}
      <div>
        <EventCard event={event} />
      </div>
      <div className="mt-auto">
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
