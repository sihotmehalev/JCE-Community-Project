import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { IDLE_TIMEOUT_MS, IDLE_WARNING_MS } from "../consts/idleTimeout";
import { useIdleLogout } from "../hooks/useIdleLogout";

const WARN_AFTER_MS = IDLE_TIMEOUT_MS - IDLE_WARNING_MS;

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

function renderIdleLogout() {
  const onTimeout = vi.fn();
  let renders = 0;
  const hook = renderHook(() => {
    renders++;
    return useIdleLogout(onTimeout);
  });
  return { ...hook, onTimeout, renderCount: () => renders };
}

function advance(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

function dispatchActivity(type: string) {
  act(() => {
    window.dispatchEvent(new Event(type));
  });
}

test("warns before the timeout and then calls onTimeout", () => {
  const { result, onTimeout } = renderIdleLogout();

  advance(WARN_AFTER_MS - 1);
  expect(result.current.showWarning).toBe(false);

  advance(1);
  expect(result.current.showWarning).toBe(true);
  expect(onTimeout).not.toHaveBeenCalled();

  advance(IDLE_WARNING_MS);
  expect(onTimeout).toHaveBeenCalledOnce();
});

test("activity postpones the warning without re-rendering", () => {
  const { result, renderCount } = renderIdleLogout();
  const rendersBefore = renderCount();

  advance(WARN_AFTER_MS - 1000);
  for (const type of ["mousemove", "keydown", "scroll", "click"]) {
    dispatchActivity(type);
  }
  expect(renderCount()).toBe(rendersBefore);

  advance(WARN_AFTER_MS - 1);
  expect(result.current.showWarning).toBe(false);
  advance(1);
  expect(result.current.showWarning).toBe(true);
});

test.each([
  ["a click", () => dispatchActivity("click")],
  ["stayActive", (stayActive: () => void) => act(stayActive)],
])("%s hides the warning and restarts the countdown", (_, keepActive) => {
  const { result, onTimeout } = renderIdleLogout();
  advance(WARN_AFTER_MS);
  expect(result.current.showWarning).toBe(true);

  keepActive(result.current.stayActive);
  expect(result.current.showWarning).toBe(false);

  advance(IDLE_WARNING_MS);
  expect(onTimeout).not.toHaveBeenCalled();
  advance(WARN_AFTER_MS - IDLE_WARNING_MS);
  expect(result.current.showWarning).toBe(true);
});

test("starts a new countdown if the user is still there after a timeout", () => {
  const { onTimeout } = renderIdleLogout();

  advance(IDLE_TIMEOUT_MS);
  advance(IDLE_TIMEOUT_MS);

  expect(onTimeout).toHaveBeenCalledTimes(2);
});

test("stops after unmounting", () => {
  const { onTimeout, unmount } = renderIdleLogout();

  unmount();
  advance(IDLE_TIMEOUT_MS);

  expect(onTimeout).not.toHaveBeenCalled();
});
