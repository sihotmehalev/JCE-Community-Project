import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { useBreathingTimer } from "../hooks/useBreathingTimer";

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("useBreathingTimer", () => {
  test("cycles inhale, hold, exhale and clears its interval on unmount", () => {
    const { result, unmount } = renderHook(useBreathingTimer);

    expect(result.current).toEqual({ phase: "inhale", count: 4 });

    act(() => vi.advanceTimersByTime(4_000));
    expect(result.current).toEqual({ phase: "inhale", count: 0 });

    act(() => vi.advanceTimersByTime(1_000));
    expect(result.current).toEqual({ phase: "hold", count: 4 });

    act(() => vi.advanceTimersByTime(5_000));
    expect(result.current).toEqual({ phase: "exhale", count: 4 });

    act(() => vi.advanceTimersByTime(5_000));
    expect(result.current).toEqual({ phase: "inhale", count: 4 });

    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
