import { getEventStatusStyle } from "../../utils/eventFormat";

interface EventStatusBadgeProps {
  status: string;
}

export default function EventStatusBadge({ status }: EventStatusBadgeProps) {
  const { label, className, icon } = getEventStatusStyle(status);

  return (
    <div
      className={`absolute top-2 right-2 px-3 py-1 rounded-full text-sm font-semibold flex items-center gap-1 ${className}`}
    >
      {label}
      {icon && (
        <span className={icon.className} aria-hidden="true">
          {icon.symbol}
        </span>
      )}
    </div>
  );
}
