import { useId } from "react";

import EventListItem from "./EventListItem";

import { acceptsInterest } from "../../../utils/eventLists";

import type { CommunityEvent } from "../../../types/events.types";

interface EventsSectionProps {
  title: string;
  emptyMessage: string;
  headingBorderClassName: string;
  events: readonly CommunityEvent[];
  isPast?: boolean;
  highlightedId: string | null;
  className?: string;
}

export default function EventsSection({
  title,
  emptyMessage,
  headingBorderClassName,
  events,
  isPast = false,
  highlightedId,
  className,
}: EventsSectionProps) {
  const headingId = useId();

  return (
    <section aria-labelledby={headingId} className={className}>
      <h2
        id={headingId}
        className={`text-3xl font-semibold text-gray-700 mb-6 border-b-2 ${headingBorderClassName} pb-2`}
      >
        {title}
      </h2>
      {events.length > 0 ? (
        <ul className="grid auto-rows-[1fr_auto] grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {events.map((event) => (
            <EventListItem
              key={event.id}
              event={event}
              highlighted={event.id === highlightedId}
              acceptsInterest={acceptsInterest(event, isPast)}
            />
          ))}
        </ul>
      ) : (
        <p className="text-center text-gray-500 py-8">{emptyMessage}</p>
      )}
    </section>
  );
}
