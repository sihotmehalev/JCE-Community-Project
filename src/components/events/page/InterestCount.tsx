import { INTEREST_TEXT } from "../../../consts/eventsPageContent";

interface InterestCountProps {
  count: number;
}

export default function InterestCount({ count }: InterestCountProps) {
  return (
    <div className="flex-shrink-0 text-sm text-gray-600 whitespace-nowrap">
      <strong>{count}</strong> {count === 1 ? INTEREST_TEXT.countOne : INTEREST_TEXT.countMany}
    </div>
  );
}
