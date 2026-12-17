import { act, render } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import ScrollToTop from "../components/layout/ScrollToTop";

let scrollTo: ReturnType<typeof vi.fn>;

beforeEach(() => {
  scrollTo = vi.fn();
  vi.stubGlobal("scrollTo", scrollTo);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

test("scrolls to the top on every page change but not when only the query changes", async () => {
  const router = createMemoryRouter([{ path: "*", element: <ScrollToTop /> }], {
    initialEntries: ["/"],
  });
  render(<RouterProvider router={router} />);

  expect(scrollTo).toHaveBeenCalledTimes(1);
  expect(window.history.scrollRestoration).toBe("manual");

  await act(() => router.navigate("/events"));
  expect(scrollTo).toHaveBeenCalledTimes(2);
  expect(scrollTo).toHaveBeenLastCalledWith(0, 0);

  await act(() => router.navigate("/events?eventId=e1"));
  expect(scrollTo).toHaveBeenCalledTimes(2);

  await act(() => router.navigate(-1));
  await act(() => router.navigate(-1));
  expect(scrollTo).toHaveBeenCalledTimes(3);
});
