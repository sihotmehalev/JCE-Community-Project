export type SlidePosition = "current" | "previous" | "next" | "hidden";

// With two events the other one is both previous and next; it is treated as previous.
export function getSlidePosition(index: number, current: number, count: number): SlidePosition {
  if (index === current) return "current";
  if (index === (current - 1 + count) % count) return "previous";
  if (index === (current + 1) % count) return "next";
  return "hidden";
}

const SLIDE_BASE_CLASSES =
  "absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-[300px] sm:max-w-[350px] md:max-w-[400px] lg:w-[450px] h-[400px] cursor-pointer backface-hidden transition-all duration-700 ease-in-out";

// rotate-y-*, backface-hidden and perspective-1000 are not Tailwind 3 utilities, so they have no effect yet.
const POSITION_CLASSES: Record<SlidePosition, string> = {
  current: "opacity-100 transform scale-100 lg:-translate-x-[200px] rotate-y-0 z-10",
  previous:
    "opacity-50 transform scale-90 -translate-x-[100%] sm:-translate-x-[120%] md:-translate-x-[140%] lg:-translate-x-[600px] rotate-y-[-40deg] sm:rotate-y-[-45deg] lg:rotate-y-[-55deg] z-0",
  next: "opacity-50 transform scale-90 translate-x-[100%] sm:translate-x-[120%] md:translate-x-[140%] lg:translate-x-[200px] rotate-y-[40deg] sm:rotate-y-[45deg] lg:rotate-y-[55deg] z-0",
  hidden: "opacity-0 transform scale-50 z-0",
};

export function getSlideClassName(position: SlidePosition): string {
  return `${SLIDE_BASE_CLASSES} ${POSITION_CLASSES[position]}`;
}
