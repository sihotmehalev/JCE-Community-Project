import { memo, type KeyboardEvent } from "react";

import EventCard from "./EventCard";

import { EVENT_FALLBACKS } from "../../utils/eventFormat";
import { getSlideClassName, type SlidePosition } from "../../utils/slidePosition";

import type { CommunityEvent } from "../../types/events.types";

interface EventSlideProps {
  event: CommunityEvent;
  index: number;
  position: SlidePosition;
  onSelect: (index: number) => void;
}

function EventSlide({ event, index, position, onSelect }: EventSlideProps) {
  const className = getSlideClassName(position);

  if (position === "current") {
    return (
      <li className={className}>
        <EventCard event={event} stretch />
      </li>
    );
  }

  if (position === "hidden") {
    return (
      <li className={className} aria-hidden="true" inert>
        <EventCard event={event} stretch />
      </li>
    );
  }

  const select = () => onSelect(index);
  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    select();
  };

  // The button sits inside the <li> so the carousel list keeps its list items.
  return (
    <li className={className}>
      <div
        className="h-full"
        role="button"
        tabIndex={0}
        aria-label={`הצג את האירוע ${event.name || EVENT_FALLBACKS.name}`}
        onClick={select}
        onKeyDown={handleKeyDown}
      >
        <EventCard event={event} stretch />
      </div>
    </li>
  );
}

// Only the slides whose position changed re-render when the carousel moves.
export default memo(EventSlide);
