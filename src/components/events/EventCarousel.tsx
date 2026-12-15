import { useState } from "react";

import EventSlide from "./EventSlide";

import { getSlidePosition } from "../../utils/slidePosition";

import type { CommunityEvent } from "../../types/events.types";

interface EventCarouselProps {
  events: CommunityEvent[];
}

export default function EventCarousel({ events }: EventCarouselProps) {
  // setCurrentIndex is stable, so the memoized slides only re-render when their position changes.
  const [currentIndex, setCurrentIndex] = useState(0);

  return (
    <div className="relative flex items-center justify-center h-[500px] perspective-1000 z-0">
      <ul className="relative w-full min-h-44">
        {events.map((event, index) => (
          <EventSlide
            key={event.id}
            event={event}
            index={index}
            position={getSlidePosition(index, currentIndex, events.length)}
            onSelect={setCurrentIndex}
          />
        ))}
      </ul>
    </div>
  );
}
