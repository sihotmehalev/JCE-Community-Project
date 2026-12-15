import { DEFAULT_EVENT_IMAGE } from "../../utils/eventFormat";

import type { SyntheticEvent } from "react";

function showDefaultImage(event: SyntheticEvent<HTMLImageElement>) {
  const image = event.currentTarget;
  // If the default image fails too, swapping again would loop forever.
  if (!image.src.endsWith(DEFAULT_EVENT_IMAGE)) image.src = DEFAULT_EVENT_IMAGE;
}

interface EventImageProps {
  src?: string;
}

// Decorative: the event name and description are right below it.
export default function EventImage({ src }: EventImageProps) {
  return (
    <img
      src={src || DEFAULT_EVENT_IMAGE}
      alt=""
      onError={showDefaultImage}
      className=" max-h-36 w-full h-full object-center mx-auto transition-all duration-200"
    />
  );
}
