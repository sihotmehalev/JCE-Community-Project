import { Suspense } from "react";
import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

const reload = vi.fn();

beforeEach(() => {
  vi.resetModules();
  sessionStorage.clear();
  reload.mockClear();
  vi.stubGlobal("location", { ...window.location, reload });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

async function renderLazyPage(load: () => Promise<{ default: () => React.JSX.Element }>) {
  const { lazyPage } = await import("../utils/lazyPage");
  const Page = lazyPage(load);
  render(
    <Suspense fallback={<p>loading</p>}>
      <Page />
    </Suspense>,
  );
}

test("shows a page once its file has loaded", async () => {
  await renderLazyPage(() => Promise.resolve({ default: () => <p>page</p> }));

  expect(await screen.findByText("page")).toBeInTheDocument();
  expect(reload).not.toHaveBeenCalled();
});

test("reloads once when a page's file is gone, as after a new release", async () => {
  await renderLazyPage(() => Promise.reject(new TypeError("Failed to fetch dynamically imported module")));

  await waitFor(() => expect(reload).toHaveBeenCalledOnce());
  expect(screen.getByText("loading")).toBeInTheDocument();
});

test("does not reload when leaving the page cut the download off", async () => {
  await renderLazyPage(async () => {
    window.dispatchEvent(new Event("beforeunload"));
    throw new TypeError("error loading dynamically imported module");
  });

  await new Promise((resolve) => setTimeout(resolve, 50));
  expect(reload).not.toHaveBeenCalled();
  expect(screen.getByText("loading")).toBeInTheDocument();
});
