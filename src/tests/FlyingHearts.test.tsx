import { act, render } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import FlyingHearts from "../components/ui/FlyingHearts";

afterEach(() => {
  vi.useRealTimers();
});

describe("FlyingHearts", () => {
  test("adds animated hearts and clears its timers when unmounted", () => {
    vi.useFakeTimers();
    const { container, unmount } = render(<FlyingHearts />);
    const heartsContainer = container.querySelector(".flying-hearts-container");

    expect(heartsContainer).toBeInTheDocument();
    expect(heartsContainer?.children).toHaveLength(0);

    act(() => vi.advanceTimersByTime(600));

    const heart = heartsContainer?.firstElementChild as HTMLSpanElement;
    expect(heart).toHaveTextContent("❤️");
    expect(heart.style.left).toMatch(/^\d+(\.\d+)?vw$/);
    expect(heart.style.animationName).toBe("fly");
    expect(Number.parseFloat(heart.style.animationDuration)).toBeGreaterThanOrEqual(10);
    expect(Number.parseFloat(heart.style.animationDuration)).toBeLessThanOrEqual(15);
    expect(heart.style.animationTimingFunction).toBe("linear");
    expect(heart.style.animationFillMode).toBe("forwards");
    expect(Number(heart.style.opacity)).toBeGreaterThanOrEqual(0.5);
    expect(Number(heart.style.opacity)).toBeLessThanOrEqual(1);
    expect(vi.getTimerCount()).toBe(2);

    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
