import { describe, expect, test } from "vitest";
import { getSlidePosition } from "../utils/slidePosition";

const positionsFor = (current: number, count: number) =>
  Array.from({ length: count }, (_, index) => getSlidePosition(index, current, count));

describe("getSlidePosition", () => {
  test("places the neighbours of the current slide and hides the rest", () => {
    expect(positionsFor(2, 5)).toEqual(["hidden", "previous", "current", "next", "hidden"]);
  });

  test("wraps around at both ends", () => {
    expect(positionsFor(0, 4)).toEqual(["current", "next", "hidden", "previous"]);
    expect(positionsFor(3, 4)).toEqual(["next", "hidden", "previous", "current"]);
  });

  test("treats the other slide as previous when there are only two", () => {
    expect(positionsFor(0, 2)).toEqual(["current", "previous"]);
    expect(positionsFor(1, 2)).toEqual(["previous", "current"]);
  });
});
