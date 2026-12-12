import EventsSection from "../components/events/page/EventsSection";
import { EVENT_SECTIONS, EVENTS_PAGE_TEXT } from "../components/events/page/eventsPageContent";
import { useEventHighlight } from "../components/events/page/useEventHighlight";
import { useEventsFeed } from "../components/events/page/useEventsFeed";
import LoadingSpinner from "../components/ui/LoadingSpinner";
import PortalAlert from "../components/ui/PortalAlert";

export default function EventsPage() {
  const feed = useEventsFeed();
  const { highlightedId, missingEvent, dismissMissingEvent } = useEventHighlight(
    feed.status === "ready" ? feed : null,
  );

  return (
    <div className="container mx-auto p-4 md:p-8">
      <h1 className="text-4xl font-bold text-orange-800 mb-8 text-center">
        {EVENTS_PAGE_TEXT.title}
      </h1>

      {feed.status === "loading" && <LoadingSpinner />}
      {feed.status === "error" && (
        <p role="alert" className="text-center text-red-500">
          {EVENTS_PAGE_TEXT.loadError}
        </p>
      )}
      {feed.status === "ready" && (
        <>
          <EventsSection
            {...EVENT_SECTIONS.upcoming}
            events={feed.upcoming}
            highlightedId={highlightedId}
          />
          <EventsSection
            {...EVENT_SECTIONS.past}
            events={feed.past}
            isPast
            highlightedId={highlightedId}
            className="mt-16"
          />
        </>
      )}

      {missingEvent && (
        <PortalAlert
          message={EVENTS_PAGE_TEXT.missingEvent}
          type="info"
          onClose={dismissMissingEvent}
        />
      )}
    </div>
  );
}
