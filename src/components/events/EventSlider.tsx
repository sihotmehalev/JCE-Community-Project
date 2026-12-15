import LoadingSpinner from "../ui/LoadingSpinner";
import EventCard from "./EventCard";
import EventCarousel from "./EventCarousel";

import { NO_EVENTS_MESSAGE } from "../../utils/eventFormat";

import { useUpcomingEvents } from "../../hooks/useUpcomingEvents";

export default function EventSlider() {
  const { status, events } = useUpcomingEvents();

  if (status === "loading") return <LoadingSpinner />;

  if (events.length === 0) {
    return (
      <div className="p-4 text-center text-orange-800">{NO_EVENTS_MESSAGE}</div>
    );
  }

  return (
    <div className="p-4 max-w-7xl mx-auto overflow-hidden">
      <h2 className="text-3xl font-bold text-orange-800 mb-6 text-center">
        אירועים קרובים
      </h2>
      {events.length === 1 ? (
        <div className="flex justify-center">
          <div className="w-full max-w-sm sm:max-w-md md:max-w-lg lg:w-[600px]">
            <EventCard event={events[0]} />
          </div>
        </div>
      ) : (
        <EventCarousel events={events} />
      )}
    </div>
  );
}
