import { useEffect } from "react";
import { useLocation } from "react-router";

// Every page change, including Back/Forward and a reload, starts at the top.
// Query-only changes (such as /events?eventId=...) keep the current position.
export default function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.history.scrollRestoration = "manual";
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}
